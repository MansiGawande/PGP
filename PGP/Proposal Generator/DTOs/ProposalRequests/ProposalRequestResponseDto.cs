namespace Proposal_Generator.DTOs.ProposalRequests
{
    public class ProposalRequestResponseDto
    {
        public long Id { get; set; }
        public string ClientCompanyName { get; set; } = string.Empty;
        public string ClientContactName { get; set; } = string.Empty;
        public string ClientEmail { get; set; } = string.Empty;
        public string ProjectTitle { get; set; } = string.Empty;
        public string? ProjectType { get; set; }
        public string? Industry { get; set; }
        public decimal? BudgetRange { get; set; }
        public string? TimelineExpectation { get; set; }
        public string? KeyDeliverables { get; set; }
        public string? TechPreferences { get; set; }
        public string? ProjectDescription { get; set; }
        public string? AdditionalNotes { get; set; }
        public string? IndustryVertical { get; set; }
        public string? ServiceLine { get; set; }
        public string? Geography { get; set; }
        public string Status { get; set; } = string.Empty;
        public bool IsDraft => Status == "Draft";
        public DateTime CreatedAt { get; set; }
        public string CreatedByFullName { get; set; } = string.Empty;
        public string CreatedByUserId { get; set; } = string.Empty;
        public int DocumentCount { get; set; }
    }
}
