using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Proposal_Generator.Models
{
    public class ProposalDocument
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }

        [Required(ErrorMessage = "Proposal request reference is required.")]
        public long ProposalRequestId { get; set; }

        [Required(ErrorMessage = "File name is required.")]
        [MaxLength(255, ErrorMessage = "File name cannot exceed 255 characters.")]
        public string FileName { get; set; } = string.Empty;

        [Required(ErrorMessage = "File type is required.")]
        [MaxLength(50, ErrorMessage = "File type cannot exceed 50 characters.")]
        public string FileType { get; set; } = string.Empty;

        [Required(ErrorMessage = "File URL is required.")]
        [MaxLength(500, ErrorMessage = "File URL cannot exceed 500 characters.")]
        public string FileUrl { get; set; } = string.Empty;

        public string? ExtractedText { get; set; }

        [MaxLength(50)]
        public string AnalysisStatus { get; set; } = "NotStarted";

        public string? AiAnalysisResult { get; set; }

        [Required(ErrorMessage = "Uploaded by user reference is required.")]
        public string UploadedById { get; set; } = string.Empty;

        public DateTime UploadedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey(nameof(ProposalRequestId))]
        public ProposalRequest? ProposalRequest { get; set; }

        [ForeignKey(nameof(UploadedById))]
        public ApplicationUser? UploadedBy { get; set; }
    }
}
