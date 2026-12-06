using Portfolio.Web;

namespace Portfolio.Tests;

public sealed class PublicProjectCatalogTests
{
    private static readonly string[] ExistingSlugs =
    [
        "dr-solution", "fairaid-gaza", "level-up-pos", "reusable-site-ai",
        "siteaware-ai", "tebiha", "video-goals-extractor", "wesal-mabrouk"
    ];

    [Theory]
    [InlineData("en")]
    [InlineData("ar")]
    public void ProjectCardsDetailsAndEditorialFactsAgree(string culture)
    {
        var cards = PublicProjectCatalog.Cards(culture);
        Assert.Equal(ExistingSlugs, cards.Select(card => card.Slug).Order(StringComparer.Ordinal));
        foreach (var card in cards)
        {
            var detail = Assert.IsType<Portfolio.Core.Models.ProjectDetail>(PublicProjectCatalog.Find(card.Slug, culture));
            Assert.Equal(card.Id, detail.Id);
            Assert.Equal(card.Title, detail.Title);
            Assert.Equal(card.Summary, detail.Summary);
        }

        foreach (var study in Editorial.Work)
        {
            var detail = PublicProjectCatalog.Find(study.Slug, culture)!;
            Assert.Equal(study.Summary.In(culture), detail.Summary);
            Assert.Equal(study.Engineering.In(culture), detail.Solution);
            Assert.Equal(study.Status.In(culture), detail.Outcome);
        }

        Assert.Null(PublicProjectCatalog.Find("unapproved-project", culture));
        Assert.Empty(PublicProjectCatalog.PublishedEvidence("fairaid-gaza"));
    }

    [Fact]
    public void EvidenceRequiresApprovalVerificationAndAPublicSource()
    {
        var text = new LocalText("Verified statement", "معلومة متحققة");
        var evidence = new ProjectEvidence("sample", "siteaware-ai", text, new Uri("https://example.org/evidence"),
            "v1", new DateOnly(2026, 12, 6), EvidenceVerification.Verified, EvidencePublication.Approved, text);

        Assert.True(evidence.CanPublish);
        Assert.False((evidence with { Publication = EvidencePublication.Private }).CanPublish);
        Assert.False((evidence with { Publication = EvidencePublication.Pending }).CanPublish);
        Assert.False((evidence with { Verification = EvidenceVerification.Unverified }).CanPublish);
        Assert.False((evidence with { Source = new Uri("https://example.org/?token=synthetic") }).CanPublish);
        Assert.False((evidence with { VerifiedOn = null }).CanPublish);
    }
}
