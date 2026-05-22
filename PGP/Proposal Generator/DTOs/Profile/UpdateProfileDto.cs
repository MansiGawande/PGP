using System.ComponentModel.DataAnnotations;

namespace Proposal_Generator.DTOs.Profile
{
    public class UpdateProfileDto
    {
        [MaxLength(200, ErrorMessage = "Full name cannot exceed 200 characters.")]
        public string? FullName { get; set; }

        [Phone(ErrorMessage = "Invalid phone number format.")]
        [MaxLength(20, ErrorMessage = "Phone number cannot exceed 20 characters.")]
        public string? PhoneNumber { get; set; }
    }
}
