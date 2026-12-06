using Portfolio.Infrastructure.Persistence;
using Portfolio.Core.Models;

namespace Portfolio.Web;

public static class PublicProjectCatalog
{
    private static readonly IReadOnlyDictionary<string, Guid> ProjectIds =
        new Dictionary<string, Guid>(StringComparer.Ordinal)
        {
            ["fairaid-gaza"] = new("b4d652a0-25df-49d1-b148-677d060754b2"),
            ["dr-solution"] = new("71f0db44-f94b-4e76-bbd8-f482833bc4ef"),
            ["siteaware-ai"] = new("524702e9-acf0-473f-ab21-e26952bc2957"),
            ["tebiha"] = new("f0591ba3-da9d-4594-b903-ab6129ccbde7"),
            ["level-up-pos"] = new("2e762d16-5efe-45ec-80f5-d6b746b1dff2"),
            ["wesal-mabrouk"] = new("2dc966f2-6a75-4e7e-a780-a82e04980487")
        };

    private static readonly IReadOnlyList<ProjectDetail> English = Build("en");
    private static readonly IReadOnlyList<ProjectDetail> Arabic = Build("ar");

    // Evidence records enter this list only after source and publication review.
    private static readonly IReadOnlyList<ProjectEvidence> Evidence = [];

    static PublicProjectCatalog()
    {
        if (!English.Select(project => (project.Slug, project.Id))
                .SequenceEqual(Arabic.Select(project => (project.Slug, project.Id))) ||
            English.Select(project => project.Id).Distinct().Count() != English.Count ||
            English.Select(project => project.Slug).Distinct(StringComparer.Ordinal).Count() != English.Count ||
            English.Concat(Arabic).Any(project => string.IsNullOrWhiteSpace(project.Title) ||
                string.IsNullOrWhiteSpace(project.Summary) || string.IsNullOrWhiteSpace(project.Role)))
            throw new InvalidOperationException("Public project catalog has incomplete or inconsistent localized records.");

        if (Evidence.Select(item => item.Id).Distinct(StringComparer.Ordinal).Count() != Evidence.Count ||
            Evidence.Any(item => !English.Any(project => project.Slug == item.ProjectSlug)))
            throw new InvalidOperationException("Project evidence has a duplicate ID or unknown project.");
    }

    public static IReadOnlyList<ProjectEvidence> PublishedEvidence(string slug) =>
        Evidence.Where(item => item.ProjectSlug == slug && item.CanPublish).ToArray();

    public static IReadOnlyList<ProjectDetail> Projects(string culture) => culture == "ar" ? Arabic : English;

    public static ProjectDetail? Find(string slug, string culture) =>
        Projects(culture).FirstOrDefault(item => string.Equals(item.Slug, slug.Trim(), StringComparison.OrdinalIgnoreCase));

    public static IReadOnlyList<ProjectCard> Cards(string culture) => Projects(culture).Select(Card).ToArray();

    internal static ProjectCard Card(ProjectDetail detail)
    {
        var thumbnail = detail.Media.FirstOrDefault();
        return new ProjectCard(detail.Id, detail.Slug, detail.Title, detail.Category, detail.Summary,
            detail.CompletedYear, detail.IsFeatured, detail.PreviewUrl, detail.RepositoryUrl,
            thumbnail?.Path, thumbnail?.AltText, detail.Technologies);
    }

    private static IReadOnlyList<ProjectDetail> Build(string culture)
    {
        var seeds = PortfolioDatabase.ReadPublishedSeeds(culture);
        var studies = PortfolioKnowledgeCatalog.FeaturedStudies.ToDictionary(item => item.Slug, StringComparer.Ordinal);
        var projects = seeds.Select(seed => studies.TryGetValue(seed.Slug, out var study)
            ? Project(study, seed, culture) : seed).ToList();
        var existing = projects.Select(project => project.Slug).ToHashSet(StringComparer.Ordinal);
        projects.AddRange(studies.Values.Where(study => !existing.Contains(study.Slug))
            .Select(study => Project(study, null, culture)));
        return projects.AsReadOnly();
    }

    private static ProjectDetail Project(WorkStudy study, ProjectDetail? existing, string culture)
    {
        var category = new LocalText("Engineering project", "مشروع هندسي").In(culture);
        return new ProjectDetail(existing?.Id ?? ProjectIds[study.Slug], study.Slug, study.Title,
            existing?.Category ?? category, study.Summary.In(culture), study.Challenge.In(culture),
            study.Engineering.In(culture), study.Role.In(culture), study.Status.In(culture),
            existing?.CompletedYear ?? 0, existing?.IsFeatured ?? (study.Slug == "siteaware-ai"),
            existing?.PreviewUrl, existing?.RepositoryUrl ?? study.Link, existing?.Media ?? [], GetTechnologies(study));
    }

    private static string[] GetTechnologies(WorkStudy study) =>
        study.Stack.Split('·', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
}
