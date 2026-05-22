using Microsoft.AspNetCore.Identity;
using System.ComponentModel.DataAnnotations;

namespace Proposal_Generator.Models
{
    public class ApplicationUser : IdentityUser
    {
        [Required]
        [MaxLength(200)]
        public string FullName { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? ProfilePictureUrl { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ICollection<ProposalRequest> ProposalRequests { get; set; } = new List<ProposalRequest>();
        public ICollection<ProposalDocument> UploadedDocuments { get; set; } = new List<ProposalDocument>();
    }
}
