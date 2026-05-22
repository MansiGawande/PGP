using DocumentFormat.OpenXml.Packaging;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Content;
using System.Text;

namespace Proposal_Generator.Services
{
    public class DocumentTextExtractorService
    {
        private readonly ILogger<DocumentTextExtractorService> _logger;

        public DocumentTextExtractorService(ILogger<DocumentTextExtractorService> logger)
        {
            _logger = logger;
        }

        public async Task<string> ExtractTextAsync(string filePath, string extension)
        {
            try
            {
                return extension.ToLowerInvariant() switch
                {
                    "pdf"  => await ExtractFromPdfAsync(filePath),
                    "docx" => await ExtractFromDocxAsync(filePath),
                    "txt"  => await ExtractFromTxtAsync(filePath),
                    _ => throw new NotSupportedException($"File type '.{extension}' is not supported for text extraction.")
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Text extraction failed for file: {FilePath}", filePath);
                throw;
            }
        }

        private static Task<string> ExtractFromPdfAsync(string filePath)
        {
            var sb = new StringBuilder();

            using var pdf = PdfDocument.Open(filePath);
            foreach (Page page in pdf.GetPages())
            {
                foreach (var word in page.GetWords())
                    sb.Append(word.Text).Append(' ');

                sb.AppendLine();
            }

            return Task.FromResult(sb.ToString().Trim());
        }

        private static Task<string> ExtractFromDocxAsync(string filePath)
        {
            var sb = new StringBuilder();

            using var doc = WordprocessingDocument.Open(filePath, isEditable: false);
            var body = doc.MainDocumentPart?.Document?.Body;

            if (body is null)
                return Task.FromResult(string.Empty);

            foreach (var para in body.Descendants<DocumentFormat.OpenXml.Wordprocessing.Paragraph>())
            {
                var text = para.InnerText;
                if (!string.IsNullOrWhiteSpace(text))
                    sb.AppendLine(text);
            }

            return Task.FromResult(sb.ToString().Trim());
        }

        private static async Task<string> ExtractFromTxtAsync(string filePath)
        {
            return await File.ReadAllTextAsync(filePath);
        }
    }
}
