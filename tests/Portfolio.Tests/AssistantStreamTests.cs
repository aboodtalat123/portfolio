using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Portfolio.Web;
using Portfolio.Web.Assistant;
using Portfolio.Web.Endpoints;

namespace Portfolio.Tests;

public sealed class AssistantStreamTests
{
    [Fact]
    public async Task VersionedCaseQuestionsRecallReviewedNotesAndKeepProjectSourceIds()
    {
        using var provider = new FixtureProvider("unused", "unused");
        var release = CaseRelease();
        await using var app = await StartAppAsync(provider, release: release);
        using var client = LocalClient(app);

        var architecture = await PostCaseAsync(client, release, "ما البنية المعمارية لهذا المشروع؟", "ar");
        Assert.Contains("ملاحظة معمارية معتمدة", architecture.GetProperty("answer").GetString());
        Assert.Equal("siteaware-ai-engineering", architecture.GetProperty("sources")[0].GetProperty("id").GetString());
        Assert.Equal("/work/siteaware-ai?lang=ar#architecture", architecture.GetProperty("sources")[0].GetProperty("url").GetString());

        var contribution = await PostCaseAsync(client, release, "Did he build the entire project personally?", "en");
        var role = release.Payload.En.Single(project => project.Slug == "siteaware-ai").Role;
        Assert.Contains(role, contribution.GetProperty("answer").GetString());
        Assert.Contains("does not document who did each individual task", contribution.GetProperty("answer").GetString());
        Assert.Equal("siteaware-ai-overview", contribution.GetProperty("sources")[0].GetProperty("id").GetString());
        Assert.Equal("/work/siteaware-ai#contribution", contribution.GetProperty("sources")[0].GetProperty("url").GetString());
        Assert.Equal(0, provider.Calls);
    }

    [Fact]
    public async Task VersionedCaseNavigationAndEvidenceRespectPublishedSections()
    {
        using var provider = new FixtureProvider("unused", "unused");
        var release = CaseRelease();
        await using var app = await StartAppAsync(provider, release: release);
        using var client = LocalClient(app);

        var architecture = await PostCaseAsync(client, release, "Open the architecture", "en");
        Assert.Equal("/work/siteaware-ai#architecture", architecture.GetProperty("navigation").GetProperty("target").GetString());
        var contribution = await PostCaseAsync(client, release, "افتح قسم المساهمة", "ar");
        Assert.Equal("/work/siteaware-ai?lang=ar#contribution", contribution.GetProperty("navigation").GetProperty("target").GetString());
        var capabilities = await PostCaseAsync(client, release, "Open capabilities", "en");
        Assert.Equal("/work/siteaware-ai#capabilities", capabilities.GetProperty("navigation").GetProperty("target").GetString());

        var evidence = await PostCaseAsync(client, release, "What is the published evidence?", "en");
        Assert.Equal("/work/siteaware-ai#evidence-fixture", evidence.GetProperty("sources")[0].GetProperty("url").GetString());
        Assert.Contains("Fixture verification limit", evidence.GetProperty("answer").GetString());
        var absent = await PostCaseAsync(client, release, "Open evidence", "en", "/work/fairaid-gaza");
        Assert.False(absent.TryGetProperty("navigation", out var navigation) && navigation.ValueKind == JsonValueKind.Object);
        Assert.Equal(0, absent.GetProperty("sources").GetArrayLength());
        Assert.Equal(0, provider.Calls);
    }

    [Fact]
    public async Task VersionedCaseUsesTheSharedArchitectureLockAndKeepsPlansSeparate()
    {
        using var provider = new FixtureProvider("unused", "unused");
        var release = CaseRelease();
        await using var app = await StartAppAsync(provider, release: release);
        using var client = LocalClient(app);

        var architecture = await PostCaseAsync(client, release, "Open architecture", "en", "/work/tebiha");
        Assert.Equal("/work/tebiha#architecture", architecture.GetProperty("navigation").GetProperty("target").GetString());
        var fairAid = await PostCaseAsync(client, release, "Open architecture", "en", "/work/fairaid-gaza");
        Assert.Equal("/work/fairaid-gaza#engineering", fairAid.GetProperty("navigation").GetProperty("target").GetString());

        var roadmap = await PostCaseAsync(client, release, "What is the roadmap?", "en");
        Assert.Contains("Future fixture plan", roadmap.GetProperty("answer").GetString());
        Assert.Equal("/work/siteaware-ai#roadmap", roadmap.GetProperty("sources")[0].GetProperty("url").GetString());
        var capabilities = await PostCaseAsync(client, release, "What are the capabilities?", "en");
        Assert.DoesNotContain("Future fixture plan", capabilities.GetProperty("answer").GetString());
        var unavailable = await PostCaseAsync(client, release, "What is the roadmap?", "en", "/work/tebiha");
        Assert.Equal(0, unavailable.GetProperty("sources").GetArrayLength());
        Assert.Equal(0, provider.Calls);
    }

    private static KnowledgeRelease CaseRelease()
    {
        const string slug = "siteaware-ai";
        var en = PublicProjectCatalog.Projects("en").ToArray();
        var ar = PublicProjectCatalog.Projects("ar").ToArray();
        var projectId = en.Single(project => project.Slug == slug).Id;
        return new(Guid.NewGuid(), "fixture", new(1, en, ar,
            Evidence: [new(projectId, slug, "fixture", "evidence-fixture", "Fixture approved claim.", "دليل معتمد.",
                "Fixture verification limit.", "حد الدليل.", "https://example.org/proof", "fixture", new(2026, 11, 1))],
            Architecture: [new(slug, "layer", "Reviewed architecture note.", "ملاحظة معمارية معتمدة.")],
            Features: [new(slug, "feature", "Reviewed feature note.", "ملاحظة وظيفة معتمدة."),
                new(slug, "case-roadmap-fixture", "Future fixture plan.", "خطة اختبار مستقبلية.")]));
    }

    private static async Task<JsonElement> PostCaseAsync(HttpClient client, KnowledgeRelease release, string question,
        string language, string path = "/work/siteaware-ai")
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/assistant/chat")
        {
            Content = JsonContent.Create(new { question, language, path })
        };
        request.Headers.Add("X-Knowledge-Version", $"{release.ReleaseId}:{release.Digest}");
        request.Headers.Add("X-Assistant-Service", "case-test-secret");
        using var response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    [Fact]
    public async Task VersionedRequestCannotFallBackToUnpinnedKnowledge()
    {
        using var provider = new FixtureProvider("unused", "siteaware-ai-engineering");
        await using var app = await StartAppAsync(provider);
        using var client = LocalClient(app);
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/assistant/chat")
        {
            Content = JsonContent.Create(new { question = "How does SiteAware work?" })
        };
        request.Headers.Add("X-Knowledge-Version", "previous-release:previous-digest");
        using var response = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("knowledge_unavailable", body.GetProperty("error").GetString());
    }

    [Fact]
    public async Task GroundedFrames_ReassembleUnicodeAnswerAndPreserveJsonContract()
    {
        var answer = new string('a', 127) + "🎙️ مرحباً " + new string('b', 180);
        using var provider = new FixtureProvider(answer, "siteaware-ai-engineering");
        await using var app = await StartAppAsync(provider);
        using var client = LocalClient(app);

        using var streamed = await PostAsync(client, "How does SiteAware work?", true);
        Assert.Equal("application/x-ndjson", streamed.Content.Headers.ContentType!.MediaType);
        var frames = await ReadFramesAsync(streamed.Content);
        Assert.Equal("reading", frames[0].GetProperty("stage").GetString());
        var parts = frames[1..^1].Select(frame =>
        {
            Assert.Equal("delta", frame.GetProperty("stage").GetString());
            var text = frame.GetProperty("text").GetString()!;
            Assert.InRange(text.Length, 1, 128);
            Assert.False(char.IsHighSurrogate(text[^1]) || char.IsLowSurrogate(text[0]));
            return text;
        }).ToArray();
        Assert.True(parts.Length > 1);
        Assert.Equal(answer, string.Concat(parts));
        Assert.Equal("complete", frames[^1].GetProperty("stage").GetString());
        var streamedReply = frames[^1].GetProperty("reply");
        Assert.Equal(answer, streamedReply.GetProperty("answer").GetString());
        Assert.Equal("siteaware-ai-engineering", streamedReply.GetProperty("sources")[0].GetProperty("id").GetString());

        using var ordinary = await PostAsync(client, "How does SiteAware work?", false);
        Assert.Equal("application/json", ordinary.Content.Headers.ContentType!.MediaType);
        Assert.True(JsonElement.DeepEquals(streamedReply, await ordinary.Content.ReadFromJsonAsync<JsonElement>()));
    }

    [Theory]
    [InlineData("How does SiteAware work?", "reference", 1)]
    [InlineData("Open the technical CV", "navigation", 0)]
    public async Task RejectedSourcesAndNavigation_OnlyEmitFinalResult(string question, string confidence, int providerCalls)
    {
        const string unverifiedAnswer = "UNVERIFIED_PROVIDER_OUTPUT";
        using var provider = new FixtureProvider(unverifiedAnswer, "invented-source");
        await using var app = await StartAppAsync(provider);
        using var client = LocalClient(app);
        using var response = await PostAsync(client, question, true);
        var frames = await ReadFramesAsync(response.Content);

        Assert.Equal(["reading", "complete"], frames.Select(frame => frame.GetProperty("stage").GetString()!).ToArray());
        var reply = frames[1].GetProperty("reply");
        Assert.Equal(confidence, reply.GetProperty("confidence").GetString());
        Assert.DoesNotContain(unverifiedAnswer, reply.GetRawText());
        Assert.Equal(providerCalls, provider.Calls);
    }

    [Fact]
    public async Task ReadingFrame_ArrivesWhileProviderIsPending()
    {
        var release = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        using var provider = new FixtureProvider("Grounded answer.", "siteaware-ai-engineering", release.Task);
        await using var app = await StartAppAsync(provider);
        using var client = LocalClient(app);
        using var response = await PostAsync(client, "How does SiteAware work?", true);
        using var reader = new StreamReader(await response.Content.ReadAsStreamAsync());
        try
        {
            var reading = await reader.ReadLineAsync().WaitAsync(TimeSpan.FromSeconds(5));
            Assert.Equal("reading", JsonSerializer.Deserialize<JsonElement>(reading!).GetProperty("stage").GetString());
            var next = reader.ReadLineAsync();
            Assert.False(next.IsCompleted);
            release.SetResult();
            var delta = await next.WaitAsync(TimeSpan.FromSeconds(5));
            Assert.Equal("delta", JsonSerializer.Deserialize<JsonElement>(delta!).GetProperty("stage").GetString());
        }
        finally
        {
            release.TrySetResult();
        }
    }

    [Fact]
    public async Task SpeechRejectsCrossOriginAndOversizedTextAndEnforcesBudget()
    {
        using var model = new FixtureProvider("unused", "unused");
        using var speech = new FixtureSpeech();
        await using var app = await StartAppAsync(model, speech);
        using var client = LocalClient(app);
        using var foreign = new HttpRequestMessage(HttpMethod.Post, "/api/assistant/speech")
        {
            Content = JsonContent.Create(new { question = "مرحبا" })
        };
        foreign.Headers.Add("Origin", "https://foreign.invalid");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.SendAsync(foreign)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PostAsJsonAsync("/api/assistant/speech", new { question = new string('a', 701) })).StatusCode);
        using var reply = await client.PostAsJsonAsync("/api/assistant/speech", new { question = "مرحبا <voice/>" });
        Assert.Equal(HttpStatusCode.OK, reply.StatusCode);
        Assert.Equal("audio/mpeg", reply.Content.Headers.ContentType?.MediaType);
        Assert.Equal(HttpStatusCode.ServiceUnavailable,
            (await client.PostAsJsonAsync("/api/assistant/speech", new { question = "مرحبا" })).StatusCode);
        Assert.Equal(1, speech.Calls);
    }

    private static async Task<WebApplication> StartAppAsync(HttpMessageHandler provider, HttpMessageHandler? speech = null,
        KnowledgeRelease? release = null)
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.Logging.ClearProviders();
        builder.Services.AddHttpClient();
        builder.Services.AddHttpContextAccessor();
        if (release is not null)
        {
            builder.Configuration["Knowledge:AssistantServiceSecret"] = "case-test-secret";
            builder.Services.AddSingleton<IPublishedKnowledgeRepository>(new FixtureKnowledgeRepository(release));
        }
        if (speech is not null)
        {
            builder.Configuration["AZURE_SPEECH_KEY"] = "test-speech";
            builder.Configuration["AZURE_SPEECH_REGION"] = "eastus";
            builder.Configuration["AzureSpeech:DailyLimit"] = "1";
            builder.Configuration["AzureSpeech:Voice"] = "ar-LB-RamiNeural";
            builder.Services.AddHttpClient("azure-call-speech").ConfigurePrimaryHttpMessageHandler(() => speech);
        }
        builder.Services.AddSingleton<AzureCallSpeech>();
        builder.Services.AddSingleton<IPortfolioAssistantService>(services => new GeminiPortfolioAssistant(
            new HttpClient(provider, disposeHandler: false) { BaseAddress = new Uri("https://fixture.invalid/") },
            new PortfolioKnowledgeService(services.GetRequiredService<IHttpContextAccessor>()),
            Options.Create(new PortfolioAssistantOptions { ApiKey = release is null ? "fixture" : "" }),
            new PortfolioAssistantBudget(), NullLogger<GeminiPortfolioAssistant>.Instance));
        var app = builder.Build();
        app.MapPortfolioAssistantEndpoints();
        app.Urls.Add("http://127.0.0.1:0");
        await app.StartAsync();
        return app;
    }

    private sealed class FixtureKnowledgeRepository(KnowledgeRelease release) : IPublishedKnowledgeRepository
    {
        public Task<KnowledgeRelease?> ReadActiveAsync(CancellationToken cancellationToken) =>
            Task.FromResult<KnowledgeRelease?>(release);
    }

    private static HttpClient LocalClient(WebApplication app)
    {
        var client = new HttpClient { BaseAddress = new Uri(app.Urls.Single()) };
        client.DefaultRequestHeaders.Add("Origin", client.BaseAddress.GetLeftPart(UriPartial.Authority));
        return client;
    }

    private static async Task<HttpResponseMessage> PostAsync(HttpClient client, string question, bool stream)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/assistant/chat")
        {
            Content = JsonContent.Create(new { question })
        };
        request.Headers.Accept.ParseAdd(stream ? "application/x-ndjson" : "application/json");
        var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead);
        return response.EnsureSuccessStatusCode();
    }

    private static async Task<JsonElement[]> ReadFramesAsync(HttpContent content) =>
        (await content.ReadAsStringAsync()).Split('\n', StringSplitOptions.RemoveEmptyEntries)
            .Select(line => JsonSerializer.Deserialize<JsonElement>(line)).ToArray();

    private sealed class FixtureProvider(string answer, string sourceId, Task? release = null) : HttpMessageHandler
    {
        public int Calls { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Calls++;
            if (release is not null) await release.WaitAsync(cancellationToken);
            var text = JsonSerializer.Serialize(new { answer, sourceIds = new[] { sourceId } });
            var envelope = JsonSerializer.Serialize(new
            {
                candidates = new[] { new { finishReason = "STOP", content = new { parts = new[] { new { text } } } } }
            });
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent($"data: {envelope}\n\n", Encoding.UTF8, "text/event-stream")
            };
        }
    }

    private sealed class FixtureSpeech : HttpMessageHandler
    {
        public int Calls { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Calls++;
            Assert.Equal("eastus.tts.speech.microsoft.com", request.RequestUri!.Host);
            Assert.Contains("test-speech", request.Headers.GetValues("Ocp-Apim-Subscription-Key"));
            var ssml = await request.Content!.ReadAsStringAsync(cancellationToken);
            Assert.Contains("&lt;voice/&gt;", ssml);
            Assert.Contains("xml:lang=\"ar-LB\"", ssml);
            Assert.Contains("name=\"ar-LB-RamiNeural\"", ssml);
            return new HttpResponseMessage(HttpStatusCode.OK) { Content = new ByteArrayContent([1, 2, 3]) };
        }
    }
}
