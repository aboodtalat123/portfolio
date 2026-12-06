using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Portfolio.Web.Assistant;
using Portfolio.Web.Endpoints;

namespace Portfolio.Tests;

public sealed class AssistantStreamTests
{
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

    private static async Task<WebApplication> StartAppAsync(HttpMessageHandler provider, HttpMessageHandler? speech = null)
    {
        var builder = WebApplication.CreateSlimBuilder();
        builder.Logging.ClearProviders();
        builder.Services.AddHttpClient();
        if (speech is not null)
        {
            builder.Configuration["AZURE_SPEECH_KEY"] = "test-speech";
            builder.Configuration["AZURE_SPEECH_REGION"] = "eastus";
            builder.Configuration["AzureSpeech:DailyLimit"] = "1";
            builder.Configuration["AzureSpeech:Voice"] = "ar-LB-RamiNeural";
            builder.Services.AddHttpClient("azure-call-speech").ConfigurePrimaryHttpMessageHandler(() => speech);
        }
        builder.Services.AddSingleton<AzureCallSpeech>();
        builder.Services.AddSingleton<IPortfolioAssistantService>(_ => new GeminiPortfolioAssistant(
            new HttpClient(provider, disposeHandler: false) { BaseAddress = new Uri("https://fixture.invalid/") },
            new PortfolioKnowledgeService(), Options.Create(new PortfolioAssistantOptions { ApiKey = "fixture" }),
            new PortfolioAssistantBudget(), NullLogger<GeminiPortfolioAssistant>.Instance));
        var app = builder.Build();
        app.MapPortfolioAssistantEndpoints();
        app.Urls.Add("http://127.0.0.1:0");
        await app.StartAsync();
        return app;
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
