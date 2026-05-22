using Proposal_Generator.Services;

namespace Proposal_Generator.DTOs.ProposalDocuments
{
    public class UploadDocumentResponseDto
    {
        public long Id { get; set; }
        public long ProposalRequestId { get; set; }
        public string FileName { get; set; } = string.Empty;
        public string FileType { get; set; } = string.Empty;
        public string FileUrl { get; set; } = string.Empty;
        public string? ExtractedText { get; set; }
        public string AnalysisStatus { get; set; } = string.Empty;
        public ProposalAnalysisResult? AiAnalysis { get; set; }
        public string UploadedById { get; set; } = string.Empty;
        public DateTime UploadedAt { get; set; }
    }
}
