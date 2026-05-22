using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Proposal_Generator.DTOs.Profile;
using Proposal_Generator.DTOs.UserManagement;
using Proposal_Generator.Models;
using Proposal_Generator.Services;
using System.Security.Claims;

namespace Proposal_Generator.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = $"{AppRoles.SalesRepresentative},{AppRoles.SolutionArchitect}")]
    public class ProfileController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly FileStorageService _fileStorage;

        public ProfileController(
            UserManager<ApplicationUser> userManager,
            FileStorageService fileStorage)
        {
            _userManager = userManager;
            _fileStorage = fileStorage;
        }

        /// <summary>Get the current user's profile.</summary>
        [HttpGet]
        public async Task<IActionResult> GetProfile()
        {
            var user = await GetCurrentUserAsync();
            if (user is null) return Unauthorized();

            var roles = await _userManager.GetRolesAsync(user);

            return Ok(new UserResponseDto
            {
                Id               = user.Id,
                FullName         = user.FullName,
                Email            = user.Email!,
                PhoneNumber      = user.PhoneNumber,
                ProfilePictureUrl = user.ProfilePictureUrl,
                Role             = roles.FirstOrDefault() ?? string.Empty,
                CreatedAt        = user.CreatedAt
            });
        }

        /// <summary>Update full name and/or phone number.</summary>
        [HttpPut]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var user = await GetCurrentUserAsync();
            if (user is null) return Unauthorized();

            if (!string.IsNullOrWhiteSpace(dto.FullName))
                user.FullName = dto.FullName;

            if (dto.PhoneNumber is not null)
                user.PhoneNumber = dto.PhoneNumber;

            var result = await _userManager.UpdateAsync(user);
            if (!result.Succeeded)
                return BadRequest(new { errors = result.Errors.Select(e => e.Description) });

            return Ok(new { message = "Profile updated successfully." });
        }

        /// <summary>Upload or replace the profile picture (JPG, PNG, WebP — max 5 MB).</summary>
        [HttpPut("picture")]
        [RequestSizeLimit(5 * 1024 * 1024)]
        public async Task<IActionResult> UploadProfilePicture(IFormFile file)
        {
            if (file is null || file.Length == 0)
                return BadRequest(new { message = "No file provided." });

            var user = await GetCurrentUserAsync();
            if (user is null) return Unauthorized();

            // Delete old picture if present
            if (!string.IsNullOrWhiteSpace(user.ProfilePictureUrl))
                _fileStorage.DeleteFile(user.ProfilePictureUrl);

            string pictureUrl;
            try
            {
                pictureUrl = await _fileStorage.SaveProfilePictureAsync(file, user.Id);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }

            user.ProfilePictureUrl = pictureUrl;
            await _userManager.UpdateAsync(user);

            return Ok(new { profilePictureUrl = pictureUrl });
        }

        private async Task<ApplicationUser?> GetCurrentUserAsync()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return userId is null ? null : await _userManager.FindByIdAsync(userId);
        }
    }
}
