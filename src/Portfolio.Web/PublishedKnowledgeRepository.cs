using System.Text.Json;
using Npgsql;
using Portfolio.Core.Models;

namespace Portfolio.Web;

public sealed record PublishedProfile(string Identity, string Profession, string Bio);
public sealed record PublishedSkill(string En, string Ar);
public sealed record PublishedEvidence(Guid ProjectId, string ProjectSlug, string SourceId, string Anchor,
    string ClaimEn, string ClaimAr, string LimitEn, string LimitAr, string SourceUrl, string SourceVersion, DateOnly VerifiedOn);
public sealed record PublishedProjectNote(string ProjectSlug, string Id, string En, string Ar);
public sealed record KnowledgePayload(int SchemaVersion, ProjectDetail[] En, ProjectDetail[] Ar,
    Dictionary<string, PublishedProfile>? Profile = null, PublishedSkill[]? Skills = null,
    PublishedEvidence[]? Evidence = null, Dictionary<string, string>? Aliases = null,
    PublishedProjectNote[]? Features = null, PublishedProjectNote[]? Architecture = null)
{
    // Older local snapshots can predate the display contract. They must not emit evidence links.
    public IEnumerable<PublishedEvidence> DisplayEvidence() => (Evidence ?? []).Where(item =>
        item.ProjectId != Guid.Empty && item.SourceId is not null &&
        item.Anchor == "evidence-" + item.SourceId &&
        item.SourceId.All(value => char.IsAsciiLetterOrDigit(value) || value == '-') &&
        En.Any(project => project.Id == item.ProjectId && project.Slug == item.ProjectSlug) &&
        Uri.TryCreate(item.SourceUrl, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps &&
        uri.UserInfo.Length == 0 && uri.Query.Length == 0 &&
        !string.IsNullOrWhiteSpace(item.SourceVersion) && item.VerifiedOn != default);

    public IReadOnlyList<ProjectDetail> Projects(string language) => language == "ar" ? Ar : En;
}
public sealed record KnowledgeRelease(Guid ReleaseId, string Digest, KnowledgePayload Payload);

public interface IPublishedKnowledgeRepository
{
    Task<KnowledgeRelease?> ReadActiveAsync(CancellationToken cancellationToken);
}

public sealed class PostgreSqlKnowledgeRepository(NpgsqlDataSource dataSource) : IPublishedKnowledgeRepository
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public async Task<KnowledgeRelease?> ReadActiveAsync(CancellationToken cancellationToken)
    {
        await using var query = dataSource.CreateCommand("""
            SELECT s.release_id, s.digest, s.payload::text
            FROM knowledge_delivery.active_release a
            JOIN knowledge_delivery.snapshot s ON s.release_id = a.release_id
            WHERE a.singleton
            """);
        query.CommandTimeout = 3;
        await using var results = await query.ExecuteReaderAsync(cancellationToken);
        if (!await results.ReadAsync(cancellationToken)) return null;

        var payload = JsonSerializer.Deserialize<KnowledgePayload>(results.GetString(2), Json);
        if (payload is null || payload.SchemaVersion != 1)
            throw new InvalidDataException("Unsupported knowledge snapshot.");
        return new KnowledgeRelease(results.GetGuid(0), results.GetString(1), payload);
    }
}

internal static class ActiveKnowledge
{
    internal static readonly object RequestKey = new();

    internal static async Task<KnowledgeRelease?> ReadAsync(IPublishedKnowledgeRepository repository,
        CancellationToken cancellationToken)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(TimeSpan.FromSeconds(3));
        try { return await repository.ReadActiveAsync(deadline.Token); }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested) { return null; }
        catch (NpgsqlException) { return null; }
        catch (JsonException) { return null; }
        catch (InvalidDataException) { return null; }
    }

    internal static IResult Unavailable() => Results.Json(new { error = "knowledge_unavailable" }, statusCode: 503);
}
