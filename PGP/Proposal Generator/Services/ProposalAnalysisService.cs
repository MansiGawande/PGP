using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using System.Text.Json;

namespace Proposal_Generator.Services
{
    public class ProposalAnalysisResult
    {
        public List<string> KeyRequirements { get; set; } = [];
        public List<string> TechnicalRequirements { get; set; } = [];
        public string ProjectScope { get; set; } = string.Empty;
        public List<string> PotentialRisks { get; set; } = [];
        public List<string> RecommendedTechnologies { get; set; } = [];
        public string ComplexityLevel { get; set; } = string.Empty;
        public string EstimatedTimeline { get; set; } = string.Empty;
        public string Summary { get; set; } = string.Empty;
    }

    public class ProposalAnalysisService
    {
        private readonly Kernel _kernel;
        private readonly ILogger<ProposalAnalysisService> _logger;

        public ProposalAnalysisService(Kernel kernel, ILogger<ProposalAnalysisService> logger)
        {
            _kernel = kernel;
            _logger = logger;
        }

        public async Task<string> AnalyzeAsync(string extractedText, string projectTitle)
        {
            if (string.IsNullOrWhiteSpace(extractedText))
                return JsonSerializer.Serialize(new ProposalAnalysisResult
                {
                    Summary = "No document content available for analysis."
                });

            var chatService = _kernel.GetRequiredService<IChatCompletionService>();
            var chat = new ChatHistory();

            chat.AddSystemMessage(
                "You are an expert business and technical analyst specializing in software proposal evaluation. " +
                "Always respond ONLY with a valid JSON object matching the schema provided. Do not include markdown, comments, or extra text.");

            var jsonSchema = """
                {
                  "KeyRequirements": ["..."],
                  "TechnicalRequirements": ["..."],
                  "ProjectScope": "...",
                  "PotentialRisks": ["..."],
                  "RecommendedTechnologies": ["..."],
                  "ComplexityLevel": "Low | Medium | High",
                  "EstimatedTimeline": "...",
                  "Summary": "..."
                }
                """;

            chat.AddUserMessage(
                $"Analyze the following proposal document for the project titled \"{projectTitle}\".\n\n" +
                $"Document Content:\n---\n{TruncateText(extractedText, 12000)}\n---\n\n" +
                $"Respond ONLY with a JSON object in this exact structure:\n{jsonSchema}");

            try
            {
                var response = await chatService.GetChatMessageContentAsync(chat);
                var rawJson = response.Content ?? "{}";

                JsonSerializer.Deserialize<ProposalAnalysisResult>(rawJson);
                return rawJson;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Semantic Kernel analysis failed for project: {ProjectTitle}", projectTitle);

                return JsonSerializer.Serialize(new ProposalAnalysisResult
                {
                    Summary = $"AI analysis failed: {ex.Message}"
                });
            }
        }

        private static string TruncateText(string text, int maxLength) =>
            text.Length <= maxLength ? text : text[..maxLength] + "\n[Content truncated...]";
    }
}
