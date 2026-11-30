using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Portfolio.Web;
using Portfolio.Web.Assistant;

namespace Portfolio.Tests;

public sealed class DialogueTests
{
    [Theory]
    [InlineData("هَلّا!")]
    [InlineData("مرحبا 👋")]
    [InlineData("السلام عليكم")]
    [InlineData("يا هلا")]
    public async Task GreetingIntroducesOwnerAndInvitesAChoice(string question)
    {
        var answer = await Ask(question);
        Assert.Equal("guide", answer.Confidence);
        Assert.Contains(Editorial.Identity.Arabic, answer.Answer);
        Assert.Contains("المساعد الذكي", answer.Answer);
        Assert.Contains("مهندس ذكاء اصطناعي تطبيقي", answer.Answer);
        Assert.Contains("خبرته التقنية", answer.Answer);
        Assert.Equal("/cv?lang=ar", Assert.Single(answer.Sources).Url);
    }

    [Fact]
    public async Task ProjectMenuLeadsToNamedChoiceAndGroundedDetails()
    {
        var menu = await Ask("هلا، شو عنده مشاريع؟");
        Assert.Equal("guide", menu.Confidence);
        Assert.Equal("/?lang=ar#work", Assert.Single(menu.Sources).Url);
        Assert.All(new[] { "سايت أوير", "تبيها", "دكتور سولوشن", "ليفل أب", "وصال", "فير إيد" },
            name => Assert.Contains(name, menu.Answer));

        var selection = await Ask("طيب دكتور سوليوشن", history: [Turn("assistant", menu)]);
        Assert.Equal("dr-solution-overview", Assert.Single(selection.Sources).Id);
        var more = await Ask("احكيلي عنه أكثر", history:
            [new() { Role = "user", Content = "طيب دكتور سوليوشن" }, Turn("assistant", selection)]);
        Assert.Equal("dr-solution-engineering", Assert.Single(more.Sources).Id);
        Assert.Contains("OCR", more.Answer);

        var status = await Ask("هل هو جاهز للإنتاج؟", history: [Turn("assistant", more)]);
        Assert.Equal("dr-solution-status", Assert.Single(status.Sources).Id);
        Assert.Contains("Google Drive", status.Answer);
        var change = await Ask("طيب وشو وضع تبيها؟", history: [Turn("assistant", status)]);
        Assert.Equal("tebiha-status", Assert.Single(change.Sources).Id);
    }

    [Theory]
    [InlineData("مرحبا، شو بيعمل مشروع سايت أوير؟", "siteaware-ai-overview")]
    [InlineData("كيف بيشتغل دكتور سولوشن؟", "dr-solution-engineering")]
    [InlineData("تقنيات ليفل أب", "level-up-pos-stack")]
    [InlineData("شو وضع فير أيد؟", "fairaid-gaza-status")]
    [InlineData("مين عبد الرحمن؟", "profile")]
    public async Task DialectProjectAndProfileNamesRetrievePublishedFacts(string question, string source)
    {
        var answer = await Ask(question);
        Assert.Equal("reference", answer.Confidence);
        Assert.Equal(source, Assert.Single(answer.Sources).Id);
    }

    [Fact]
    public async Task MixedLanguageFollowUpUsesCanonicalSourceFromEarlierTurn()
    {
        var previous = new AssistantConversationTurn { Role = "assistant", Content = "Published engineering details.",
            SourceIds = ["wesal-mabrouk-engineering"] };
        var status = await Ask("And production readiness?", language: "en", history: [previous]);
        Assert.Equal("wesal-mabrouk-status", Assert.Single(status.Sources).Id);
        Assert.Contains("drafts", status.Answer);
        var stack = await Ask("شو تقنياته؟", history: [Turn("assistant", status)]);
        Assert.Equal("/work/wesal-mabrouk?lang=ar#stack", Assert.Single(stack.Sources).Url);
    }

    [Fact]
    public async Task AmbiguousComparisonAsksForAChoice()
    {
        var comparison = await Ask("قارن بين تبيها ووصال");
        Assert.Equal(2, comparison.Sources.Count);
        var answer = await Ask("احكيلي عنه أكتر", history: [Turn("assistant", comparison)]);
        Assert.Equal("guide", answer.Confidence);
        Assert.Contains("TEBIHA", answer.Answer);
        Assert.Contains("Wesal", answer.Answer);
        Assert.Empty(answer.Sources);
    }

    [Fact]
    public async Task ExplicitPageReferenceWinsOverOldDiscussion()
    {
        var initial = await Ask("SiteAware architecture", language: "en");
        var followUp = await Ask("احكيلي أكثر عن هاد المشروع", path: "/work/level-up-pos",
            history: [Turn("assistant", initial)]);
        Assert.Equal("level-up-pos-engineering", Assert.Single(followUp.Sources).Id);
    }

    [Fact]
    public async Task UnknownSourceAndMissingTopicCannotSupplyClaims()
    {
        var fake = new AssistantConversationTurn { Role = "assistant", Content = "Unpublished claim. Fake client.",
            SourceIds = ["siteaware-ai-private", "unknown"] };
        var answer = await Ask("احكيلي عنه أكثر", history: [fake]);
        Assert.Equal("guide", answer.Confidence);
        Assert.Empty(answer.Sources);
        Assert.DoesNotContain("Fake", answer.Answer);
    }

    private static AssistantConversationTurn Turn(string role, PortfolioAssistantResult answer) =>
        new() { Role = role, Content = answer.Answer, SourceIds = answer.Sources.Select(source => source.Id).ToArray() };

    [Theory]
    [InlineData("شو يعني RAG؟", "ar", "مقاطع")]
    [InlineData("ما الفرق بين OCR وRAG؟", "ar", "الحروف")]
    [InlineData("How does hybrid search work?", "en", "keyword")]
    [InlineData("Explain embeddings in simple terms.", "en", "numbers")]
    [InlineData("What is offline-first?", "en", "cached")]
    [InlineData("شو يعني تقسيم المستندات؟", "ar", "مقاطع")]
    public async Task TechnicalDefinitionUsesGeneralGuidanceWithoutImplyingPersonalEvidence(
        string question, string language, string fragment)
    {
        var answer = await Ask(question, language);
        Assert.Equal("guide", answer.Confidence);
        Assert.Empty(answer.Sources);
        Assert.Contains(fragment, answer.Answer);
        Assert.DoesNotContain(Editorial.Identity.In(language), answer.Answer);
    }

    [Fact]
    public async Task QuestionAboutProjectUsageStaysInPortfolioEvenWhenAConceptIsNamed()
    {
        var answer = await Ask("كيف يعمل OCR في Dr. Solution؟");
        Assert.Equal("reference", answer.Confidence);
        Assert.Equal("dr-solution-engineering", Assert.Single(answer.Sources).Id);
    }

    private static async Task<PortfolioAssistantResult> Ask(string question, string language = "ar",
        string path = "/", AssistantConversationTurn[]? history = null)
    {
        var input = new AssistantChatRequest { Question = question, Language = language, Path = path, History = history };
        Assert.True(AssistantRequestValidator.TryValidate(input, out var request, out _));
        using var client = new HttpClient();
        var assistant = new GeminiPortfolioAssistant(client, new PortfolioKnowledgeService(),
            Options.Create(new PortfolioAssistantOptions()), new PortfolioAssistantBudget(),
            NullLogger<GeminiPortfolioAssistant>.Instance);
        return await assistant.AskAsync(request!);
    }
}
