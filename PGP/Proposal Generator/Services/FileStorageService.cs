namespace Proposal_Generator.Services
{
    public class FileStorageService
    {
        private readonly IWebHostEnvironment _env;
        private readonly IHttpContextAccessor _httpContextAccessor;

        private static readonly HashSet<string> AllowedDocumentExtensions =
            [".pdf", ".docx", ".txt"];

        private static readonly HashSet<string> AllowedImageExtensions =
            [".jpg", ".jpeg", ".png", ".gif", ".webp"];

        private const long MaxDocumentSizeBytes = 20 * 1024 * 1024;  // 20 MB
        private const long MaxImageSizeBytes    = 5  * 1024 * 1024;  //  5 MB

        public FileStorageService(IWebHostEnvironment env, IHttpContextAccessor httpContextAccessor)
        {
            _env = env;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<(string relativePath, string fileName, string extension)> SaveDocumentAsync(
            IFormFile file, long proposalRequestId)
        {
            ValidateFile(file, AllowedDocumentExtensions, MaxDocumentSizeBytes,
                "Only PDF, DOCX, and TXT files are allowed.");

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            var uniqueName = $"{Guid.NewGuid()}{ext}";
            var folder = Path.Combine(_env.WebRootPath, "uploads", "documents", proposalRequestId.ToString());

            Directory.CreateDirectory(folder);

            var fullPath = Path.Combine(folder, uniqueName);
            await using var stream = new FileStream(fullPath, FileMode.Create);
            await file.CopyToAsync(stream);

            var relativePath = $"/uploads/documents/{proposalRequestId}/{uniqueName}";
            return (relativePath, file.FileName, ext.TrimStart('.'));
        }

        public async Task<string> SaveProfilePictureAsync(IFormFile file, string userId)
        {
            ValidateFile(file, AllowedImageExtensions, MaxImageSizeBytes,
                "Only JPG, PNG, GIF, or WebP images are allowed.");

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            var uniqueName = $"{Guid.NewGuid()}{ext}";
            var folder = Path.Combine(_env.WebRootPath, "uploads", "profiles", userId);

            Directory.CreateDirectory(folder);

            var fullPath = Path.Combine(folder, uniqueName);
            await using var stream = new FileStream(fullPath, FileMode.Create);
            await file.CopyToAsync(stream);

            return $"/uploads/profiles/{userId}/{uniqueName}";
        }

        public void DeleteFile(string relativePath)
        {
            if (string.IsNullOrWhiteSpace(relativePath)) return;

            var fullPath = Path.Combine(_env.WebRootPath, relativePath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar));
            if (File.Exists(fullPath))
                File.Delete(fullPath);
        }

        private static void ValidateFile(IFormFile file, HashSet<string> allowedExts,
            long maxBytes, string extError)
        {
            if (file is null || file.Length == 0)
                throw new ArgumentException("No file provided.");

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!allowedExts.Contains(ext))
                throw new ArgumentException(extError);

            if (file.Length > maxBytes)
                throw new ArgumentException($"File size exceeds the {maxBytes / 1024 / 1024} MB limit.");
        }
    }
}
