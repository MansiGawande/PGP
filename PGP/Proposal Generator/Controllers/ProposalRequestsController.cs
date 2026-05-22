using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Proposal_Generator.Data;
using Proposal_Generator.DTOs.ProposalRequests;
using Proposal_Generator.Models;
using System.Security.Claims;

namespace Proposal_Generator.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ProposalRequestsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProposalRequestsController(AppDbContext context)
        {
            _context = context;
        }

        /// <summary>Sales Representative: Submit or save-as-draft a proposal intake form.</summary>
        [HttpPost]
        [Authorize(Roles = AppRoles.SalesRepresentative)]
        public async Task<IActionResult> Create([FromBody] CreateProposalRequestDto dto)
        {
            // ProjectTitle is always required (even drafts).
            if (!ModelState.IsValid && !dto.IsDraft)
                return BadRequest(ModelState);

            if (string.IsNullOrWhiteSpace(dto.ProjectTitle))
                return BadRequest(new { message = "Project title is required." });

            // For full submission, enforce mandatory fields.
            if (!dto.IsDraft)
            {
                var errors = new List<string>();
                if (string.IsNullOrWhiteSpace(dto.ClientCompanyName))   errors.Add("Client company name is required.");
                if (string.IsNullOrWhiteSpace(dto.ClientContactName))   errors.Add("Client contact name is required.");
                if (string.IsNullOrWhiteSpace(dto.ClientEmail))         errors.Add("Client email is required.");
                if (string.IsNullOrWhiteSpace(dto.ProjectType))         errors.Add("Project type is required.");
                if (string.IsNullOrWhiteSpace(dto.Industry))            errors.Add("Industry is required.");
                if (dto.BudgetRange is null or <= 0)                    errors.Add("A valid budget range is required.");
                if (string.IsNullOrWhiteSpace(dto.KeyDeliverables))     errors.Add("Key deliverables are required.");
                if (string.IsNullOrWhiteSpace(dto.ProjectDescription))  errors.Add("Project description is required.");
                if ((dto.ProjectDescription?.Length ?? 0) < 100)        errors.Add("Project description must be at least 100 characters.");

                if (errors.Any())
                    return BadRequest(new { errors });
            }

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;

            var proposal = new ProposalRequest
            {
                CreatedByUserId    = userId,
                ProjectTitle       = dto.ProjectTitle,
                ClientCompanyName  = dto.ClientCompanyName  ?? string.Empty,
                ClientContactName  = dto.ClientContactName  ?? string.Empty,
                ClientEmail        = dto.ClientEmail        ?? string.Empty,
                ProjectType        = dto.ProjectType        ?? string.Empty,
                Industry           = dto.Industry           ?? string.Empty,
                BudgetRange        = dto.BudgetRange        ?? 0,
                TimelineExpectation = dto.TimelineExpectation,
                KeyDeliverables    = dto.KeyDeliverables    ?? string.Empty,
                TechPreferences    = dto.TechPreferences,
                ProjectDescription = dto.ProjectDescription ?? string.Empty,
                AdditionalNotes    = dto.AdditionalNotes,
                IndustryVertical   = dto.IndustryVertical,
                ServiceLine        = dto.ServiceLine,
                Geography          = dto.Geography,
                Status             = dto.IsDraft ? "Draft" : "Pending",
                CreatedAt          = DateTime.UtcNow
            };

            _context.ProposalRequests.Add(proposal);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = proposal.Id },
                MapToResponse(proposal, User.FindFirstValue(ClaimTypes.Name) ?? string.Empty));
        }

        /// <summary>Sales Representative: Update an existing draft.</summary>
        [HttpPatch("{id:long}")]
        [Authorize(Roles = AppRoles.SalesRepresentative)]
        public async Task<IActionResult> UpdateDraft(long id, [FromBody] CreateProposalRequestDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var proposal = await _context.ProposalRequests.FindAsync(id);

            if (proposal is null)
                return NotFound(new { message = "Proposal not found." });

            if (proposal.CreatedByUserId != userId)
                return Forbid();

            if (proposal.Status != "Draft" && dto.IsDraft)
                return BadRequest(new { message = "Only draft proposals can be re-saved as draft." });

            // Re-validate for full submission
            if (!dto.IsDraft)
            {
                var errors = new List<string>();
                if (string.IsNullOrWhiteSpace(dto.ClientCompanyName))   errors.Add("Client company name is required.");
                if (string.IsNullOrWhiteSpace(dto.ClientContactName))   errors.Add("Client contact name is required.");
                if (string.IsNullOrWhiteSpace(dto.ClientEmail))         errors.Add("Client email is required.");
                if (string.IsNullOrWhiteSpace(dto.ProjectType))         errors.Add("Project type is required.");
                if (string.IsNullOrWhiteSpace(dto.Industry))            errors.Add("Industry is required.");
                if (dto.BudgetRange is null or <= 0)                    errors.Add("A valid budget range is required.");
                if (string.IsNullOrWhiteSpace(dto.KeyDeliverables))     errors.Add("Key deliverables are required.");
                if (string.IsNullOrWhiteSpace(dto.ProjectDescription))  errors.Add("Project description is required.");
                if ((dto.ProjectDescription?.Length ?? 0) < 100)        errors.Add("Project description must be at least 100 characters.");

                if (errors.Any())
                    return BadRequest(new { errors });
            }

            proposal.ProjectTitle       = dto.ProjectTitle ?? proposal.ProjectTitle;
            proposal.ClientCompanyName  = dto.ClientCompanyName  ?? proposal.ClientCompanyName;
            proposal.ClientContactName  = dto.ClientContactName  ?? proposal.ClientContactName;
            proposal.ClientEmail        = dto.ClientEmail        ?? proposal.ClientEmail;
            proposal.ProjectType        = dto.ProjectType        ?? proposal.ProjectType;
            proposal.Industry           = dto.Industry           ?? proposal.Industry;
            proposal.BudgetRange        = dto.BudgetRange        ?? proposal.BudgetRange;
            proposal.TimelineExpectation = dto.TimelineExpectation ?? proposal.TimelineExpectation;
            proposal.KeyDeliverables    = dto.KeyDeliverables    ?? proposal.KeyDeliverables;
            proposal.TechPreferences    = dto.TechPreferences    ?? proposal.TechPreferences;
            proposal.ProjectDescription = dto.ProjectDescription ?? proposal.ProjectDescription;
            proposal.AdditionalNotes    = dto.AdditionalNotes    ?? proposal.AdditionalNotes;
            proposal.IndustryVertical   = dto.IndustryVertical   ?? proposal.IndustryVertical;
            proposal.ServiceLine        = dto.ServiceLine        ?? proposal.ServiceLine;
            proposal.Geography          = dto.Geography          ?? proposal.Geography;
            proposal.Status             = dto.IsDraft ? "Draft" : "Pending";

            await _context.SaveChangesAsync();

            var createdBy = await _context.Users.FindAsync(proposal.CreatedByUserId);
            return Ok(MapToResponse(proposal, createdBy?.FullName ?? string.Empty));
        }

        /// <summary>Sales Representative: Get their own proposal requests.</summary>
        [HttpGet("my")]
        [Authorize(Roles = AppRoles.SalesRepresentative)]
        public async Task<IActionResult> GetMyRequests()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            var proposals = await _context.ProposalRequests
                .Include(p => p.CreatedBy)
                .Include(p => p.ProposalDocuments)
                .Where(p => p.CreatedByUserId == userId)
                .OrderByDescending(p => p.CreatedAt)
                .ToListAsync();

            return Ok(proposals.Select(p =>
            {
                var dto = MapToResponse(p, p.CreatedBy?.FullName ?? string.Empty);
                dto.DocumentCount = p.ProposalDocuments.Count;
                return dto;
            }));
        }

        /// <summary>Admin / Solution Architect: Get all proposal requests.</summary>
        [HttpGet]
        [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.SolutionArchitect}")]
        public async Task<IActionResult> GetAll()
        {
            var proposals = await _context.ProposalRequests
                .Include(p => p.CreatedBy)
                .Include(p => p.ProposalDocuments)
                .OrderByDescending(p => p.CreatedAt)
                .ToListAsync();

            return Ok(proposals.Select(p =>
            {
                var dto = MapToResponse(p, p.CreatedBy?.FullName ?? string.Empty);
                dto.DocumentCount = p.ProposalDocuments.Count;
                return dto;
            }));
        }

        /// <summary>Get a single proposal request by ID.</summary>
        [HttpGet("{id:long}")]
        public async Task<IActionResult> GetById(long id)
        {
            var proposal = await _context.ProposalRequests
                .Include(p => p.CreatedBy)
                .Include(p => p.ProposalDocuments)
                .FirstOrDefaultAsync(p => p.Id == id);

            if (proposal is null)
                return NotFound(new { message = "Proposal request not found." });

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var role   = User.FindFirstValue(ClaimTypes.Role);

            if (role == AppRoles.SalesRepresentative && proposal.CreatedByUserId != userId)
                return Forbid();

            var dto = MapToResponse(proposal, proposal.CreatedBy?.FullName ?? string.Empty);
            dto.DocumentCount = proposal.ProposalDocuments.Count;
            return Ok(dto);
        }

        private static ProposalRequestResponseDto MapToResponse(ProposalRequest p, string createdByFullName) => new()
        {
            Id                = p.Id,
            ClientCompanyName = p.ClientCompanyName,
            ClientContactName = p.ClientContactName,
            ClientEmail       = p.ClientEmail,
            ProjectTitle      = p.ProjectTitle,
            ProjectType       = p.ProjectType,
            Industry          = p.Industry,
            BudgetRange       = p.BudgetRange == 0 ? null : p.BudgetRange,
            TimelineExpectation = p.TimelineExpectation,
            KeyDeliverables   = p.KeyDeliverables,
            TechPreferences   = p.TechPreferences,
            ProjectDescription = p.ProjectDescription,
            AdditionalNotes   = p.AdditionalNotes,
            IndustryVertical  = p.IndustryVertical,
            ServiceLine       = p.ServiceLine,
            Geography         = p.Geography,
            Status            = p.Status,
            CreatedAt         = p.CreatedAt,
            CreatedByFullName = createdByFullName,
            CreatedByUserId   = p.CreatedByUserId
        };
    }
}
