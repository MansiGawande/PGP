using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Proposal_Generator.Data;
using Proposal_Generator.DTOs.ProposalDocuments;
using Proposal_Generator.Models;
using Proposal_Generator.Services;
using System.Security.Claims;
using System.Text.Json;

namespace Proposal_Generator.Controllers
{
    [ApiController]
    [Route("api/proposal-requests/{requestId:long}/documents")]
    [Authorize]
    public class ProposalDocumentsController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly FileStorageService _fileStorage;
        private readonly DocumentTextExtractorService _textExtractor;
        private readonly ProposalAnalysisService _analysisService;
        private readonly IWebHostEnvironment _env;
        private readonly ILogger<ProposalDocumentsController> _logger;

        public ProposalDocumentsController(
            AppDbContext context,
            FileStorageService fileStorage,
            DocumentTextExtractorService textExtractor,
            ProposalAnalysisService analysisService,
            IWebHostEnvironment env,
            ILogger<ProposalDocumentsController> logger)
        {
            _context = context;
            _fileStorage = fileStorage;
            _textExtractor = textExtractor;
            _analysisService = analysisService;
            _env = env;
            _logger = logger;
        }

        /// <summary>
        /// Upload a reference document (PDF / DOCX / TXT), extract its text, and run AI analysis.
        /// Allowed: Sales Representative (own requests), Admin.
        /// </summary>
        [HttpPost]
        [Authorize(Roles = $"{AppRoles.SalesRepresentative},{AppRoles.Admin}")]
        [RequestSizeLimit(20 * 1024 * 1024)]
        public async Task<IActionResult> Upload(long requestId, IFormFile file)
        {
            if (file is null || file.Length == 0)
                return BadRequest(new { message = "No file provided." });

            var proposal = await _context.ProposalRequests.FindAsync(requestId);
            if (proposal is null)
                return NotFound(new { message = "Proposal request not found." });

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var role   = User.FindFirstValue(ClaimTypes.Role);

            if (role == AppRoles.SalesRepresentative && proposal.CreatedByUserId != userId)
                return Forbid();

            // ── 1. Save file ──────────────────────────────────────────────────
            string relativePath, originalFileName, extension;
            try
            {
                (relativePath, originalFileName, extension) =
                    await _fileStorage.SaveDocumentAsync(file, requestId);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }

            var document = new ProposalDocument
            {
                ProposalRequestId = requestId,
                FileName          = originalFileName,
                FileType          = extension.ToUpperInvariant(),
                FileUrl           = relativePath,
                UploadedById      = userId,
                UploadedAt        = DateTime.UtcNow,
                AnalysisStatus    = "Processing"
            };

            _context.ProposalDocuments.Add(document);
            await _context.SaveChangesAsync();

            // ── 2. Extract text ───────────────────────────────────────────────
            var fullPath = Path.Combine(_env.WebRootPath,
                relativePath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));

            string extractedText;
            try
            {
                extractedText = await _textExtractor.ExtractTextAsync(fullPath, extension);
                document.ExtractedText = extractedText;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Text extraction failed for document {DocId}", document.Id);
                document.AnalysisStatus = "Failed";
                await _context.SaveChangesAsync();
                return StatusCode(500, new { message = "File saved but text extraction failed.", error = ex.Message });
            }

            // ── 3. AI Requirement Analysis via Semantic Kernel ────────────────
            try
            {
                document.AiAnalysisResult = await _analysisService.AnalyzeAsync(
                    extractedText, proposal.ProjectTitle);
                document.AnalysisStatus = "Completed";
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "AI analysis failed for document {DocId}", document.Id);
                document.AnalysisStatus = "Failed";
            }

            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetDocument),
                new { requestId, docId = document.Id },
                BuildResponse(document));
        }

        /// <summary>List all documents for a proposal request.</summary>
        [HttpGet]
        public async Task<IActionResult> GetDocuments(long requestId)
        {
            var proposal = await _context.ProposalRequests.FindAsync(requestId);
            if (proposal is null)
                return NotFound(new { message = "Proposal request not found." });

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var role   = User.FindFirstValue(ClaimTypes.Role);

            if (role == AppRoles.SalesRepresentative && proposal.CreatedByUserId != userId)
                return Forbid();

            var docs = await _context.ProposalDocuments
                .Where(d => d.ProposalRequestId == requestId)
                .OrderByDescending(d => d.UploadedAt)
                .ToListAsync();

            return Ok(docs.Select(BuildResponse));
        }

        /// <summary>Get a single document with its extracted text and AI analysis.</summary>
        [HttpGet("{docId:long}")]
        public async Task<IActionResult> GetDocument(long requestId, long docId)
        {
            var doc = await _context.ProposalDocuments
                .FirstOrDefaultAsync(d => d.Id == docId && d.ProposalRequestId == requestId);

            if (doc is null)
                return NotFound(new { message = "Document not found." });

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var role   = User.FindFirstValue(ClaimTypes.Role);

            if (role == AppRoles.SalesRepresentative)
            {
                var proposal = await _context.ProposalRequests.FindAsync(requestId);
                if (proposal?.CreatedByUserId != userId)
                    return Forbid();
            }

            return Ok(BuildResponse(doc));
        }

        /// <summary>Delete a document.</summary>
        [HttpDelete("{docId:long}")]
        [Authorize(Roles = $"{AppRoles.SalesRepresentative},{AppRoles.Admin}")]
        public async Task<IActionResult> DeleteDocument(long requestId, long docId)
        {
            var doc = await _context.ProposalDocuments
                .FirstOrDefaultAsync(d => d.Id == docId && d.ProposalRequestId == requestId);

            if (doc is null)
                return NotFound(new { message = "Document not found." });

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var role   = User.FindFirstValue(ClaimTypes.Role);

            if (role == AppRoles.SalesRepresentative)
            {
                var proposal = await _context.ProposalRequests.FindAsync(requestId);
                if (proposal?.CreatedByUserId != userId)
                    return Forbid();
            }

            _fileStorage.DeleteFile(doc.FileUrl);
            _context.ProposalDocuments.Remove(doc);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private static UploadDocumentResponseDto BuildResponse(ProposalDocument doc)
        {
            ProposalAnalysisResult? parsed = null;
            if (!string.IsNullOrWhiteSpace(doc.AiAnalysisResult))
            {
                try { parsed = JsonSerializer.Deserialize<ProposalAnalysisResult>(doc.AiAnalysisResult); }
                catch { /* leave null if JSON is malformed */ }
            }

            return new UploadDocumentResponseDto
            {
                Id                = doc.Id,
                ProposalRequestId = doc.ProposalRequestId,
                FileName          = doc.FileName,
                FileType          = doc.FileType,
                FileUrl           = doc.FileUrl,
                ExtractedText     = doc.ExtractedText,
                AnalysisStatus    = doc.AnalysisStatus,
                AiAnalysis        = parsed,
                UploadedById      = doc.UploadedById,
                UploadedAt        = doc.UploadedAt
            };
        }
    }
}
