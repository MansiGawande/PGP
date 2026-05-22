using System.ComponentModel.DataAnnotations;

namespace Proposal_Generator.DTOs.ProposalRequests
{
    public class CreateProposalRequestDto
    {
        /// <summary>When true, skips required-field validation so partial data can be saved.</summary>
        public bool IsDraft { get; set; } = false;

        [Required(ErrorMessage = "Project title is required.")]
        [MaxLength(300, ErrorMessage = "Project title cannot exceed 300 characters.")]
        public string ProjectTitle { get; set; } = string.Empty;

        [MaxLength(200, ErrorMessage = "Client company name cannot exceed 200 characters.")]
        public string? ClientCompanyName { get; set; }

        [MaxLength(200, ErrorMessage = "Client contact name cannot exceed 200 characters.")]
        public string? ClientContactName { get; set; }

        [EmailAddress(ErrorMessage = "Client email must be a valid email address.")]
        [MaxLength(256, ErrorMessage = "Client email cannot exceed 256 characters.")]
        public string? ClientEmail { get; set; }

        [MaxLength(100, ErrorMessage = "Project type cannot exceed 100 characters.")]
        public string? ProjectType { get; set; }

        [MaxLength(100, ErrorMessage = "Industry cannot exceed 100 characters.")]
        public string? Industry { get; set; }

        [Range(0.01, double.MaxValue, ErrorMessage = "Budget range must be a positive value.")]
        public decimal? BudgetRange { get; set; }

        [MaxLength(200, ErrorMessage = "Timeline expectation cannot exceed 200 characters.")]
        public string? TimelineExpectation { get; set; }

        public string? KeyDeliverables { get; set; }

        [MaxLength(300, ErrorMessage = "Tech preferences cannot exceed 300 characters.")]
        public string? TechPreferences { get; set; }

        [MinLength(100, ErrorMessage = "Project description must be at least 100 characters.")]
        public string? ProjectDescription { get; set; }

        public string? AdditionalNotes { get; set; }

        [MaxLength(100)]
        public string? IndustryVertical { get; set; }

        [MaxLength(100)]
        public string? ServiceLine { get; set; }

        [MaxLength(100)]
        public string? Geography { get; set; }
    }
}
