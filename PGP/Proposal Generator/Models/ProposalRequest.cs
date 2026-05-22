using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Proposal_Generator.Models
{
    public class ProposalRequest
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }

        [Required]
        public string CreatedByUserId { get; set; } = string.Empty;

        [Required(ErrorMessage = "Client company name is required.")]
        [MaxLength(200, ErrorMessage = "Client company name cannot exceed 200 characters.")]
        public string ClientCompanyName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Client contact name is required.")]
        [MaxLength(200, ErrorMessage = "Client contact name cannot exceed 200 characters.")]
        public string ClientContactName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Client email is required.")]
        [EmailAddress(ErrorMessage = "Client email must be a valid email address.")]
        [MaxLength(256, ErrorMessage = "Client email cannot exceed 256 characters.")]
        public string ClientEmail { get; set; } = string.Empty;

        [Required(ErrorMessage = "Project title is required.")]
        [MaxLength(300, ErrorMessage = "Project title cannot exceed 300 characters.")]
        public string ProjectTitle { get; set; } = string.Empty;

        [Required(ErrorMessage = "Project type is required.")]
        [MaxLength(100, ErrorMessage = "Project type cannot exceed 100 characters.")]
        public string ProjectType { get; set; } = string.Empty;

        [Required(ErrorMessage = "Industry is required.")]
        [MaxLength(100, ErrorMessage = "Industry cannot exceed 100 characters.")]
        public string Industry { get; set; } = string.Empty;

        [Required(ErrorMessage = "Budget range is required.")]
        [Range(0.01, double.MaxValue, ErrorMessage = "Budget range must be a positive value.")]
        [Column(TypeName = "decimal(18,2)")]
        public decimal BudgetRange { get; set; }

        [MaxLength(200, ErrorMessage = "Timeline expectation cannot exceed 200 characters.")]
        public string? TimelineExpectation { get; set; }

        [Required(ErrorMessage = "Key deliverables are required.")]
        public string KeyDeliverables { get; set; } = string.Empty;

        [MaxLength(300, ErrorMessage = "Tech preferences cannot exceed 300 characters.")]
        public string? TechPreferences { get; set; }

        [Required(ErrorMessage = "Project description is required.")]
        public string ProjectDescription { get; set; } = string.Empty;

        public string? AdditionalNotes { get; set; }

        [MaxLength(100)]
        public string? IndustryVertical { get; set; }

        [MaxLength(100)]
        public string? ServiceLine { get; set; }

        [MaxLength(100)]
        public string? Geography { get; set; }

        [Required(ErrorMessage = "Status is required.")]
        [MaxLength(50, ErrorMessage = "Status cannot exceed 50 characters.")]
        public string Status { get; set; } = "Pending";

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey(nameof(CreatedByUserId))]
        public ApplicationUser? CreatedBy { get; set; }

        public ICollection<ProposalDocument> ProposalDocuments { get; set; } = new List<ProposalDocument>();
    }
}
