using Microsoft.AspNetCore.RateLimiting;
using Portfolio.Web.Assistant;
using System.Text.Json;

namespace Portfolio.Web.Endpoints;

public static class AssistantEndpoints
{
    private const long MaximumRequestBytes = 12 * 1024;
    private const int MaximumDeltaLength = 128;
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static IEndpointRouteBuilder MapPortfolioAssistantEndpoints(
        this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/api/assistant/speech", (AzureCallSpeech speech) => Results.Ok(new { enabled = speech.Enabled }));
        endpoints.MapPost("/api/assistant/speech", HandleSpeechAsync)
            .DisableAntiforgery().RequireRateLimiting("portfolio-speech");
        endpoints.MapPost(
                "/api/assistant/chat",
                HandleChatAsync)
            .DisableAntiforgery()
            .RequireRateLimiting("portfolio-assistant")
            .WithName("PortfolioAssistantChat");

        endpoints.MapPost("/api/v1/assistant/chat", HandleChatAsync)
            .DisableAntiforgery().RequireRateLimiting("portfolio-assistant");

        return endpoints;
    }

    private static async Task<IResult> HandleSpeechAsync(HttpContext context, AzureCallSpeech speech, CancellationToken cancellationToken)
    {
        if (!IsSameOriginRequest(context.Request)) return Results.StatusCode(403);
        if (!speech.Enabled) return Results.StatusCode(503);
        if (!context.Request.HasJsonContentType()) return Results.StatusCode(415);
        var (request, error) = await ReadRequestAsync(context.Request, cancellationToken);
        if (error == "request_too_large") return Results.StatusCode(413);
        if (request?.Question?.Trim() is not { Length: > 0 and <= 700 } text || text.Any(char.IsControl))
            return Results.BadRequest();

        context.Response.Headers.CacheControl = "no-store";
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(TimeSpan.FromSeconds(6));
        try
        {
            var audio = await speech.SpeakAsync(text, deadline.Token);
            return audio is { Length: > 0 } ? Results.File(audio, "audio/mpeg") : Results.StatusCode(503);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested) { return Results.StatusCode(503); }
        catch (HttpRequestException) { return Results.StatusCode(503); }
    }

    private static async Task<IResult> HandleChatAsync(
        HttpContext httpContext,
        IPortfolioAssistantService assistant,
        CancellationToken cancellationToken)
    {
        if (httpContext.Request.ContentLength is > MaximumRequestBytes)
        {
            return TypedResults.Json<object>(
                new { error = "request_too_large" },
                statusCode: StatusCodes.Status413PayloadTooLarge);
        }

        if (!httpContext.Request.HasJsonContentType())
        {
            return TypedResults.Json<object>(
                new { error = "json_required" },
                statusCode: StatusCodes.Status415UnsupportedMediaType);
        }

        if (!IsSameOriginRequest(httpContext.Request))
        {
            return TypedResults.Json<object>(new { error = "origin_rejected" },
                statusCode: StatusCodes.Status403Forbidden);
        }

        var (request, readError) = await ReadRequestAsync(
            httpContext.Request,
            cancellationToken);
        if (request is null)
        {
            return TypedResults.Json<object>(
                new { error = readError },
                statusCode: readError == "request_too_large"
                    ? StatusCodes.Status413PayloadTooLarge
                    : StatusCodes.Status400BadRequest);
        }

        if (!AssistantRequestValidator.TryValidate(request, out var validated, out var validationError)
            || validated is null)
        {
            return TypedResults.BadRequest<object>(new { error = validationError });
        }

        var repository = httpContext.RequestServices.GetService<IPublishedKnowledgeRepository>();
        var versioned = httpContext.Request.Path == "/api/v1/assistant/chat";
        var requestedVersion = httpContext.Request.Headers["X-Knowledge-Version"].ToString();
        if (versioned && repository is null && requestedVersion.Length != 0)
            return ActiveKnowledge.Unavailable();
        var serviceSecret = httpContext.RequestServices.GetService<IConfiguration>()?["Knowledge:AssistantServiceSecret"];
        if (versioned && (repository is not null || !string.IsNullOrEmpty(serviceSecret)) &&
            !MatchesServiceSecret(serviceSecret, httpContext.Request.Headers["X-Assistant-Service"].ToString()))
            return Results.Json(new { error = "service_auth_required" }, statusCode: 403);

        var release = repository is null ? null : await ActiveKnowledge.ReadAsync(repository, cancellationToken);
        if (repository is not null && release is null) return ActiveKnowledge.Unavailable();
        if (release is not null)
        {
            var version = $"{release.ReleaseId}:{release.Digest}";
            if (versioned && requestedVersion != version)
                return Results.Json(new { error = "knowledge_version_mismatch" }, statusCode: 409);
            httpContext.Items[ActiveKnowledge.RequestKey] = release;
        }

        async Task<AssistantChatResponse> ReplyAsync()
        {
            var reply = await RespondAsync(assistant, validated, cancellationToken, release, versioned);
            if (repository is not null)
            {
                var current = await ActiveKnowledge.ReadAsync(repository, cancellationToken);
                if (current?.ReleaseId != release?.ReleaseId || current?.Digest != release?.Digest)
                    throw new PortfolioAssistantUnavailableException("Knowledge release changed during response.");
            }
            return reply;
        }

        httpContext.Response.Headers.CacheControl = "no-store";
        if (httpContext.Request.Headers.Accept.ToString() == "application/x-ndjson")
        {
            return Results.Stream(async stream =>
            {
                await WriteEventAsync(stream, new { stage = "reading" }, cancellationToken);
                try
                {
                    var reply = await ReplyAsync();
                    if (reply.Sources.Count > 0 && reply.Confidence is "medium" or "high")
                    {
                        for (var offset = 0; offset < reply.Answer.Length;)
                        {
                            var length = Math.Min(MaximumDeltaLength, reply.Answer.Length - offset);
                            if (offset + length < reply.Answer.Length && char.IsHighSurrogate(reply.Answer[offset + length - 1]))
                                length--;
                            await WriteEventAsync(stream, new { stage = "delta", text = reply.Answer.Substring(offset, length) }, cancellationToken);
                            offset += length;
                        }
                    }
                    await WriteEventAsync(stream, new { stage = "complete", reply }, cancellationToken);
                }
                catch (PortfolioAssistantUnavailableException)
                {
                    await WriteEventAsync(stream, new { stage = "unavailable" }, cancellationToken);
                }
            }, "application/x-ndjson");
        }

        try
        {
            return TypedResults.Ok(await ReplyAsync());
        }
        catch (PortfolioAssistantUnavailableException)
        {
            return TypedResults.Json<object>(
                new { error = "assistant_unavailable" },
                statusCode: StatusCodes.Status503ServiceUnavailable);
        }
    }

    private static async Task<AssistantChatResponse> RespondAsync(IPortfolioAssistantService assistant,
        ValidatedAssistantRequest request, CancellationToken cancellationToken, KnowledgeRelease? release, bool versioned)
    {
        var navigation = AssistantNavigationPolicy.FromQuestion(request, release?.Payload, versioned);
        if (navigation is { Kind: "openProject" } && release is not null &&
            !release.Payload.Projects(request.Language).Any(project =>
                navigation.Target.Split('?')[0] == "/work/" + project.Slug))
            navigation = null;
        if (navigation is not null)
        {
            return new AssistantChatResponse(
                request.VoiceCall
                    ? (request.Language == "ar" ? $"تفضّل، هاي وجهتك. {navigation.Label}." : $"Here it is. {navigation.Label}.")
                    : (request.Language == "ar" ? "جاهز أفرجيك. اضغط على الرابط نمشي سوا." : "Select the link and I’ll take you there."),
                [], "navigation", navigation);
        }

        var answer = await assistant.AskAsync(request, cancellationToken);
        return new AssistantChatResponse(answer.Answer, answer.Sources, answer.Confidence);
    }

    private static bool MatchesServiceSecret(string? expected, string received)
    {
        if (string.IsNullOrWhiteSpace(expected) || string.IsNullOrWhiteSpace(received)) return false;
        return System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(
            System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(expected)),
            System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(received)));
    }

    private static async Task WriteEventAsync<T>(Stream stream, T data, CancellationToken cancellationToken)
    {
        await JsonSerializer.SerializeAsync(stream, data, JsonOptions, cancellationToken);
        await stream.WriteAsync("\n"u8.ToArray(), cancellationToken);
        await stream.FlushAsync(cancellationToken);
    }

    private static async Task<(AssistantChatRequest? Request, string Error)> ReadRequestAsync(
        HttpRequest request,
        CancellationToken cancellationToken)
    {
        var buffer = new byte[MaximumRequestBytes + 1];
        var totalBytes = 0;

        while (totalBytes < buffer.Length)
        {
            var bytesRead = await request.Body.ReadAsync(
                buffer.AsMemory(totalBytes, buffer.Length - totalBytes),
                cancellationToken);
            if (bytesRead == 0)
            {
                break;
            }

            totalBytes += bytesRead;
        }

        if (totalBytes > MaximumRequestBytes)
        {
            return (null, "request_too_large");
        }

        if (totalBytes == 0)
        {
            return (null, "invalid_request");
        }

        try
        {
            return (
                JsonSerializer.Deserialize<AssistantChatRequest>(
                    buffer.AsSpan(0, totalBytes),
                    JsonOptions),
                "invalid_request");
        }
        catch (JsonException)
        {
            return (null, "invalid_request");
        }
    }

    private static bool IsSameOriginRequest(HttpRequest request)
    {
        var fetchSite = request.Headers["Sec-Fetch-Site"].ToString();
        if (!string.IsNullOrWhiteSpace(fetchSite)
            && !string.Equals(fetchSite, "same-origin", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        var originHeader = request.Headers.Origin.ToString();
        if (!string.IsNullOrWhiteSpace(originHeader))
        {
            return IsExpectedOrigin(originHeader, request);
        }

        var refererHeader = request.Headers.Referer.ToString();
        if (!string.IsNullOrWhiteSpace(refererHeader))
        {
            return IsExpectedOrigin(refererHeader, request);
        }

        return string.Equals(fetchSite, "same-origin", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsExpectedOrigin(string value, HttpRequest request) =>
        Uri.TryCreate(value, UriKind.Absolute, out var origin)
            && string.Equals(origin.Host, request.Host.Host, StringComparison.OrdinalIgnoreCase)
            && NormalizePort(origin) == NormalizePort(request);

    private static int NormalizePort(Uri origin) =>
        origin.IsDefaultPort
            ? origin.Scheme.Equals("https", StringComparison.OrdinalIgnoreCase) ? 443 : 80
            : origin.Port;

    private static int NormalizePort(HttpRequest request)
    {
        if (request.Host.Port.HasValue)
        {
            return request.Host.Port.Value;
        }

        var forwardedScheme = request.Headers["X-Forwarded-Proto"]
            .ToString()
            .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .FirstOrDefault();
        var scheme = string.IsNullOrWhiteSpace(forwardedScheme)
            ? request.Scheme
            : forwardedScheme;

        return scheme.Equals("https", StringComparison.OrdinalIgnoreCase) ? 443 : 80;
    }
}
