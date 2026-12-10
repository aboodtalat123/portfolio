using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace Portfolio.Web.Assistant;

internal static class PublishedCaseSections
{
    private static readonly Dictionary<string, string[]> DiagramLocks = ReadDiagramLocks();

    internal static bool HasArchitecture(KnowledgePayload? payload, string slug)
    {
        if (slug == "fairaid-gaza") return false;
        if (payload?.Architecture?.Any(note => note.ProjectSlug == slug) == true) return true;
        if (!DiagramLocks.TryGetValue(slug, out var digests) || digests.Length != 2) return false;
        return MatchesDigest("en", digests[0]) && MatchesDigest("ar", digests[1]);

        bool MatchesDigest(string language, string digest)
        {
            var projects = payload?.Projects(language) ?? PublicProjectCatalog.Projects(language);
            var solution = projects.FirstOrDefault(project => project.Slug == slug)?.Solution;
            return solution is not null && Convert.ToHexStringLower(
                SHA256.HashData(Encoding.UTF8.GetBytes(solution))) == digest;
        }
    }

    internal static IEnumerable<PublishedProjectNote> Notes(KnowledgePayload? payload, string slug, string kind) =>
        (payload?.Features ?? []).Where(note => note.ProjectSlug == slug &&
            note.Id.StartsWith("case-" + kind + "-", StringComparison.Ordinal));

    private static Dictionary<string, string[]> ReadDiagramLocks()
    {
        using var resource = typeof(PublishedCaseSections).Assembly.GetManifestResourceStream(
            "Portfolio.Web.CaseArchitectureLocks.json");
        return resource is null ? [] : JsonSerializer.Deserialize<Dictionary<string, string[]>>(resource) ?? [];
    }
}
