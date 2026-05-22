using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Proposal_Generator.DTOs.UserManagement;
using Proposal_Generator.Models;
using Proposal_Generator.Services;

namespace Proposal_Generator.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = AppRoles.Admin)]
    public class UserManagementController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly FileStorageService _fileStorage;

        public UserManagementController(
            UserManager<ApplicationUser> userManager,
            FileStorageService fileStorage)
        {
            _userManager = userManager;
            _fileStorage = fileStorage;
        }

        /// <summary>Admin: Create a Sales Representative or Solution Architect.</summary>
        [HttpPost]
        public async Task<IActionResult> CreateUser([FromBody] CreateUserDto dto)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            if (!dto.IsValidRole())
                return BadRequest(new
                {
                    message = $"Invalid role. Allowed roles: {string.Join(", ", AppRoles.AssignableByAdmin)}"
                });

            if (await _userManager.FindByEmailAsync(dto.Email) is not null)
                return Conflict(new { message = "A user with this email already exists." });

            var user = new ApplicationUser
            {
                UserName = dto.Email,
                Email = dto.Email,
                FullName = dto.FullName,
                PhoneNumber = dto.PhoneNumber,
                EmailConfirmed = true,
                CreatedAt = DateTime.UtcNow
            };

            var result = await _userManager.CreateAsync(user, dto.Password);
            if (!result.Succeeded)
                return BadRequest(new { errors = result.Errors.Select(e => e.Description) });

            await _userManager.AddToRoleAsync(user, dto.Role);

            return CreatedAtAction(nameof(GetUserById), new { id = user.Id }, new UserResponseDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email!,
                Role = dto.Role,
                PhoneNumber = user.PhoneNumber,
                ProfilePictureUrl = user.ProfilePictureUrl,
                CreatedAt = user.CreatedAt
            });
        }

        /// <summary>Admin: Upload or replace the profile picture of any user.</summary>
        [HttpPut("{id}/picture")]
        [RequestSizeLimit(5 * 1024 * 1024)]
        public async Task<IActionResult> UploadUserPicture(string id, IFormFile file)
        {
            if (file is null || file.Length == 0)
                return BadRequest(new { message = "No file provided." });

            var user = await _userManager.FindByIdAsync(id);
            if (user is null)
                return NotFound(new { message = "User not found." });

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

        /// <summary>Admin: Get all users with their roles (excluding admins).</summary>
        [HttpGet]
        public async Task<IActionResult> GetAllUsers()
        {
            var users = _userManager.Users.ToList();
            var result = new List<UserResponseDto>();

            foreach (var user in users)
            {
                var roles = await _userManager.GetRolesAsync(user);
                var role = roles.FirstOrDefault() ?? string.Empty;

                if (role == AppRoles.Admin)
                    continue;

                result.Add(new UserResponseDto
                {
                    Id = user.Id,
                    FullName = user.FullName,
                    Email = user.Email!,
                    Role = role,
                    PhoneNumber = user.PhoneNumber,
                    ProfilePictureUrl = user.ProfilePictureUrl,
                    CreatedAt = user.CreatedAt
                });
            }

            return Ok(result);
        }

        /// <summary>Admin: Get a user by ID.</summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetUserById(string id)
        {
            var user = await _userManager.FindByIdAsync(id);
            if (user is null)
                return NotFound(new { message = "User not found." });

            var roles = await _userManager.GetRolesAsync(user);

            return Ok(new UserResponseDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email!,
                Role = roles.FirstOrDefault() ?? string.Empty,
                PhoneNumber = user.PhoneNumber,
                ProfilePictureUrl = user.ProfilePictureUrl,
                CreatedAt = user.CreatedAt
            });
        }

        /// <summary>Admin: Delete a user by ID.</summary>
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteUser(string id)
        {
            var user = await _userManager.FindByIdAsync(id);
            if (user is null)
                return NotFound(new { message = "User not found." });

            var roles = await _userManager.GetRolesAsync(user);
            if (roles.Contains(AppRoles.Admin))
                return Forbid();

            var result = await _userManager.DeleteAsync(user);
            if (!result.Succeeded)
                return BadRequest(new { errors = result.Errors.Select(e => e.Description) });

            return NoContent();
        }
    }
}
