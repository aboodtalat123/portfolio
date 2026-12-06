using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace Portfolio.Web.Assistant;

public sealed partial class PortfolioKnowledgeService(IHttpContextAccessor? httpContextAccessor = null) : IPortfolioKnowledgeService
{
    private static readonly HashSet<string> Common = new(StringComparer.Ordinal)
    {
        "ai", "is", "his", "its", "it", "my", "you", "your", "all", "are", "of", "to", "in", "what", "which", "does", "the", "and", "can", "how", "about", "tell", "for", "this", "with",
        "من", "ما", "هل", "كيف", "عن", "هذا", "هذه", "على", "في", "هو", "هي",
        "اشرح", "المشروع", "الموجود", "الصفحه"
    };

    public Task<AssistantKnowledgeContext> GetContextAsync(string question, string language, string path,
        string section, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var culture = language == "ar" ? "ar" : "en";
        var words = Tokens(question);
        if (words.Overlaps(["passport", "password", "credentials", "secrets", "الجواز", "الاسرار"]))
            return Task.FromResult(new AssistantKnowledgeContext(culture, []));

        var catalog = BuildCatalog(culture);
        var suffix = culture == "ar" ? "?lang=ar" : "";
        var explicitMatches = PortfolioDialogue.MentionedProjects(Normalize(question))
            .Select(work => work.Path + suffix).ToHashSet(StringComparer.Ordinal);
        if (words.Overlaps(["pitch", "investor", "عرض", "مستثمر"]))
            explicitMatches.Add(culture == "ar" ? "/pitch?lang=ar" : "/pitch");
        var page = path + suffix;
        var sections = IntentSections(words);
        if (sections.Length == 0 && section is "engineering" or "status" or "challenge" or "stack")
            sections = ["-" + section];
        var ranked = catalog
            .Select(item =>
            {
                var itemPage = item.Url.Split('#')[0];
                var topic = explicitMatches.Contains(itemPage);
                var contextual = explicitMatches.Count == 0 && path != "/" && itemPage == page;
                var termScore = Tokens(item.Content + " " + string.Join(' ', item.Keywords)).Count(words.Contains);
                var titleScore = item.Url.StartsWith("/work/", StringComparison.Ordinal)
                    ? 0 : 2 * Tokens(item.Title).Count(words.Contains);
                if (item.SourceId == "profile" && words.Overlaps(["cv", "resume", "السيره"])) titleScore += 6;
                var sectionScore = (topic || contextual) && sections.Any(s => item.SourceId.EndsWith(s, StringComparison.Ordinal)) ? 5 : 0;
                return (Item: item, Score: (topic ? 10 : contextual ? 5 : 0) + termScore + sectionScore + titleScore);
            })
            .Where(item => item.Score > 0)
            .OrderByDescending(item => item.Score)
            .Select(item => item.Item)
            .ToArray();
        var topical = ranked.Where(item => explicitMatches.Contains(item.Url.Split('#')[0]))
            .DistinctBy(item => item.Url.Split('#')[0]);
        var chosen = explicitMatches.Count > 1
            ? topical.Concat(ranked).DistinctBy(item => item.SourceId).Take(5).ToArray()
            : ranked.Take(5).ToArray();
        return Task.FromResult(new AssistantKnowledgeContext(culture, chosen));
    }

    private static string[] IntentSections(HashSet<string> words)
    {
        if (words.Overlaps(["status", "roadmap", "production", "limitations", "live", "readiness", "الحاله", "حاله", "انتاج", "الانتاج", "الجاهزيه", "المستقبل", "ينفذ", "وضع", "وضعه", "وضعها", "جاهز", "جاهزيته", "جاهزيتها", "حدوده"]))
            return ["-status"];
        if (words.Overlaps(["architecture", "design", "work", "works", "built", "engineering", "retrieval", "معماريه", "هندسه", "يعمل", "تعمل", "استرجاع", "بيشتغل", "بتشتغل", "بنيته"]))
            return ["-engineering"];
        if (words.Overlaps(["stack", "technology", "technologies", "التقنيات", "تقنيات", "تقنياته", "تقنياتها"]))
            return ["-stack"];
        if (words.Overlaps(["problem", "challenge", "المشكله", "مشكله", "التحدي", "تحدي", "مشكلته", "تحدياته"]))
            return ["-challenge"];
        return [];
    }

    internal KnowledgeRelease? RequestRelease =>
        httpContextAccessor?.HttpContext?.Items[ActiveKnowledge.RequestKey] as KnowledgeRelease;

    private AssistantKnowledgeDocument[] BuildCatalog(string culture)
    {
        var ar = culture == "ar";
        var query = ar ? "?lang=ar" : "";
        var documents = new List<AssistantKnowledgeDocument>
        {
            new("profile", ar ? "الملف المهني" : "Professional profile", "/cv" + query,
                $"{Editorial.Identity.In(culture)} — {Editorial.Profession.In(culture)}. {Editorial.Founder.In(culture)}. {Editorial.Bio.In(culture)}",
                ["profile", "resume", "CV", "السيرة"]),
            new("profile-experience", ar ? "الخبرة المهنية" : "Professional experience", "/cv" + query + "#experience",
                Editorial.Experience.In(culture), ["experience", "independent", "freelance", "الخبره", "خبره"]),
            new("profile-skills", ar ? "المهارات التقنية" : "Technical skills", "/cv" + query + "#skills",
                $"{Editorial.AppliedSkills.In(culture)} {Editorial.ApplicationSkills}. {Editorial.DataSkills}.",
                ["skills", "recruiter", "job", "role", "المهارات", "مهارات", "وظيفه"]),
            new("profile-education", ar ? "التعليم واللغات" : "Education and languages", "/cv" + query + "#education",
                Editorial.Education.In(culture), ["education", "degree", "graduated", "languages", "التعليم", "تخرج", "اللغات"]),
            new("pitch", ar ? "عرض SiteAware" : "SiteAware pitch", "/pitch" + query,
                ar ? $"المستخدمون المقترحون: {Editorial.PitchAudience.In(culture)} نموذج العمل المقترح: {Editorial.PitchBusiness.In(culture)} خارطة الطريق: {Editorial.PitchRoadmap.In(culture)}" :
                    $"Proposed audiences: {Editorial.PitchAudience.In(culture)} Proposed business model: {Editorial.PitchBusiness.In(culture)} Roadmap: {Editorial.PitchRoadmap.In(culture)}",
                ["pitch", "investor", "market", "عرض", "مستثمر"]),
            new("contact", ar ? "التواصل" : "Contact", "/" + query + "#contact",
                ar ? "تتوفر روابط البريد ولينكدإن لمناقشة فرص التعاون." : "Use the public email and LinkedIn links to discuss collaboration.",
                ["contact", "email", "client", "collaboration", "تواصل", "اتواصل", "بريد", "تعاون"]),
            new("lab", ar ? "المختبر الهندسي" : "Engineering lab", "/" + query + "#lab",
                string.Join(" ", Editorial.Lab.Select(item => $"{item.Title}: {item.Description.In(culture)}")),
                ["lab", "experiments", "مختبر", "تجارب"])
        };

        if (RequestRelease is { } release)
        {
            if (release.Payload.Profile?.TryGetValue(culture, out var profile) == true)
                documents[0] = documents[0] with { Content = $"{profile.Identity} — {profile.Profession}. {Editorial.Founder.In(culture)}. {profile.Bio}" };
            if (release.Payload.Skills is { Length: > 0 } skills)
                documents[2] = documents[2] with { Content = string.Join(" · ", skills.Select(item => ar ? item.Ar : item.En)) };
            foreach (var project in release.Payload.Projects(culture))
            {
                var path = "/work/" + project.Slug + query;
                var featured = Editorial.Work.Any(work => work.Slug == project.Slug);
                documents.Add(new(project.Slug + "-overview", project.Title, path, $"{project.Summary} {project.Role}", []));
                documents.Add(new(project.Slug + "-engineering", project.Title,
                    path + (featured ? "#engineering" : "#story-title"), project.Solution, []));
                documents.Add(new(project.Slug + "-stack", project.Title,
                    path + (featured ? "#stack" : "#stack-title"), string.Join(" · ", project.Technologies), []));
                if (featured)
                {
                    documents.Add(new(project.Slug + "-challenge", project.Title, path + "#challenge", project.Challenge, []));
                    documents.Add(new(project.Slug + "-status", project.Title, path + "#status", project.Outcome, []));
                }
                if (httpContextAccessor?.HttpContext?.Request.Path == "/api/v1/assistant/chat")
                {
                    foreach (var evidence in release.Payload.DisplayEvidence().Where(item => item.ProjectSlug == project.Slug))
                        documents.Add(new(evidence.SourceId, project.Title, path + "#" + evidence.Anchor,
                            ar ? $"{evidence.ClaimAr} {evidence.LimitAr}" : $"{evidence.ClaimEn} {evidence.LimitEn}", []));
                }
                foreach (var note in (release.Payload.Features ?? []).Concat(release.Payload.Architecture ?? [])
                    .Where(item => item.ProjectSlug == project.Slug))
                {
                    var index = documents.FindLastIndex(item => item.SourceId == project.Slug + "-engineering");
                    var engineering = documents[index];
                    documents[index] = engineering with { Content = engineering.Content + " " + (ar ? note.Ar : note.En) };
                }
            }
            return documents.ToArray();
        }

        foreach (var work in Editorial.Work)
        {
            var path = work.Path + query;
            documents.Add(new(work.Slug + "-overview", work.Title, path,
                $"{work.Summary.In(culture)} {work.Role.In(culture)}", []));
            documents.Add(new(work.Slug + "-challenge", work.Title, path + "#challenge", work.Challenge.In(culture), []));
            documents.Add(new(work.Slug + "-engineering", work.Title, path + "#engineering", work.Engineering.In(culture), []));
            documents.Add(new(work.Slug + "-status", work.Title, path + "#status", work.Status.In(culture), []));
            documents.Add(new(work.Slug + "-stack", work.Title, path + "#stack", work.Stack, []));
        }

        foreach (var project in PublicProjectCatalog.Projects(culture)
                     .Where(project => !Editorial.Work.Any(work => work.Slug == project.Slug)))
        {
            var path = "/work/" + project.Slug + query;
            documents.Add(new(project.Slug + "-overview", project.Title, path,
                $"{project.Summary} {project.Role}", []));
            documents.Add(new(project.Slug + "-engineering", project.Title, path + "#story-title",
                project.Solution, []));
            documents.Add(new(project.Slug + "-stack", project.Title, path + "#stack-title",
                string.Join(" · ", project.Technologies), []));
        }

        return documents.ToArray();
    }

    internal static string Normalize(string text)
    {
        var normalized = new StringBuilder();
        foreach (var character in text.Normalize(NormalizationForm.FormD).ToLowerInvariant())
        {
            if (character == 'ـ' || CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark) continue;
            normalized.Append(character switch { 'ة' => 'ه', 'ى' => 'ي', _ => character });
        }
        return string.Join(' ', Words().Matches(normalized.ToString()).Select(match => match.Value));
    }

    private static HashSet<string> Tokens(string text) => Normalize(text).Split(' ')
        .Where(word => word.Length > 1 && !Common.Contains(word)).ToHashSet(StringComparer.Ordinal);

    [GeneratedRegex(@"[\p{L}\p{N}]+")]
    private static partial Regex Words();
}
