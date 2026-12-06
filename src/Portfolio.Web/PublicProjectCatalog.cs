using Portfolio.Core.Abstractions;
using Portfolio.Core.Models;

namespace Portfolio.Web;

public sealed class PublicProjectCatalog(IProjectRepository repository)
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

    public async Task<ProjectDetail?> FindAsync(string slug, string culture, CancellationToken cancellationToken = default)
    {
        slug = slug.Trim().ToLowerInvariant();
        var study = PortfolioKnowledgeCatalog.FeaturedStudies.FirstOrDefault(item => item.Slug == slug);
        var existing = await repository.GetBySlugAsync(slug, culture, cancellationToken);
        return study is null ? existing : Project(study, existing, culture);
    }

    public async Task<IReadOnlyList<ProjectCard>> ListAsync(string culture, CancellationToken cancellationToken = default)
    {
        var existing = await repository.GetPublishedAsync(culture, cancellationToken);
        var studies = PortfolioKnowledgeCatalog.FeaturedStudies.ToDictionary(item => item.Slug, StringComparer.Ordinal);
        var cards = existing.Select(card => studies.TryGetValue(card.Slug, out var study) ? card with
        {
            Title = study.Title,
            Summary = study.Summary.In(culture),
            Technologies = GetTechnologies(study)
        } : card).ToList();
        var existingSlugs = existing.Select(card => card.Slug).ToHashSet(StringComparer.Ordinal);
        cards.AddRange(studies.Values.Where(study => !existingSlugs.Contains(study.Slug)).Select(study =>
        {
            var detail = Project(study, null, culture);
            return new ProjectCard(detail.Id, detail.Slug, detail.Title, detail.Category, detail.Summary,
                detail.CompletedYear, detail.IsFeatured, detail.PreviewUrl, detail.RepositoryUrl, null, null, detail.Technologies);
        }));
        return cards;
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
