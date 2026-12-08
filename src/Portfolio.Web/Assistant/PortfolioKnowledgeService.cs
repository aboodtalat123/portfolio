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
    private static readonly string[] CaseNotePrefixes =
        ["case-audience-", "case-team-", "case-decision-", "case-test-", "case-limit-", "case-roadmap-"];

    internal static bool IsCapability(PublishedProjectNote note) =>
        !CaseNotePrefixes.Any(prefix => note.Id.StartsWith(prefix, StringComparison.Ordinal));

    public Task<AssistantKnowledgeContext> GetContextAsync(string question, string language, string path,
        string section, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var culture = language == "ar" ? "ar" : "en";
        var words = Tokens(question);
        if (words.Overlaps(["passport", "password", "credentials", "secrets", "الجواز", "الاسرار"]))
            return Task.FromResult(new AssistantKnowledgeContext(culture, []));

        var detail = UsesVersionedDestinations
            ? words.Overlaps(["architecture", "معماريه", "المعماريه", "البنيه"]) || section == "architecture"
                ? "architecture"
                : words.Overlaps(["capabilities", "features", "الميزات", "المزايا", "الوظائف"]) || section == "capabilities"
                    ? "capabilities"
                    : ""
            : "";
        var catalog = BuildCatalog(culture, detail);
        var suffix = culture == "ar" ? "?lang=ar" : "";
        var explicitMatches = PortfolioDialogue.MentionedProjects(Normalize(question))
            .Select(work => work.Path + suffix).ToHashSet(StringComparer.Ordinal);
        var namedQuestion = $" {Normalize(question)} ";
        foreach (var project in RequestRelease?.Payload.Projects(culture) ?? PublicProjectCatalog.Projects(culture))
        {
            if (namedQuestion.Contains($" {Normalize(project.Title)} ", StringComparison.Ordinal))
                explicitMatches.Add("/work/" + project.Slug + suffix);
        }
        if (words.Overlaps(["pitch", "investor", "عرض", "مستثمر"]))
            explicitMatches.Add(culture == "ar" ? "/pitch?lang=ar" : "/pitch");
        var page = path + suffix;
        var sections = IntentSections(words, namedQuestion);
        if (sections.Length == 0)
            sections = section switch
            {
                "engineering" or "status" or "challenge" or "stack" or "overview" => ["-" + section],
                "architecture" or "capabilities" or "story-title" => ["-engineering"],
                "stack-title" => ["-stack"],
                _ => []
            };
        var selectedProject = explicitMatches.Any(match => match.StartsWith("/work/", StringComparison.Ordinal)) ||
            explicitMatches.Count == 0 && path.StartsWith("/work/", StringComparison.Ordinal);
        var evidenceRequested = UsesVersionedDestinations && selectedProject &&
            words.Overlaps(["evidence", "verification", "proof", "الادله", "مصادر", "التحقق", "دليل"]);
        var ranked = catalog
            .Select(item =>
            {
                var itemPage = item.Url.Split('#')[0];
                var topic = explicitMatches.Contains(itemPage);
                var contextual = explicitMatches.Count == 0 && path != "/" && itemPage == page;
                if (selectedProject && !topic && !contextual ||
                    evidenceRequested && !item.Url.Contains("#evidence-", StringComparison.Ordinal))
                    return (Item: item, Score: 0);
                var termScore = Tokens(item.Content + " " + string.Join(' ', item.Keywords)).Count(words.Contains);
                var titleScore = item.Url.StartsWith("/work/", StringComparison.Ordinal)
                    ? 0 : 2 * Tokens(item.Title).Count(words.Contains);
                if (item.SourceId == "profile" && words.Overlaps(["cv", "resume", "السيره"])) titleScore += 6;
                var sectionScore = (topic || contextual) && sections.Any(s => item.SourceId.EndsWith(s, StringComparison.Ordinal)) ? 10 : 0;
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

    private static string[] IntentSections(HashSet<string> words, string question)
    {
        if (words.Overlaps(["status", "roadmap", "production", "limitations", "live", "readiness", "الحاله", "حاله", "انتاج", "الانتاج", "الجاهزيه", "المستقبل", "ينفذ", "وضع", "وضعه", "وضعها", "جاهز", "جاهزيته", "جاهزيتها", "حدوده"]))
            return ["-status"];
        if (words.Overlaps(["architecture", "design", "work", "works", "built", "engineering", "retrieval", "capabilities", "features", "معماريه", "المعماريه", "البنيه", "هندسه", "يعمل", "تعمل", "استرجاع", "بيشتغل", "بتشتغل", "بنيته", "المزايا", "الميزات", "الوظائف"]) ||
            question.Contains(" كيف انبني ", StringComparison.Ordinal) || question.Contains(" put together ", StringComparison.Ordinal))
            return ["-engineering"];
        if (words.Overlaps(["stack", "technology", "technologies", "التقنيات", "تقنيات", "تقنياته", "تقنياتها"]))
            return ["-stack"];
        if (words.Overlaps(["problem", "challenge", "المشكله", "مشكله", "التحدي", "تحدي", "مشكلته", "تحدياته"]))
            return ["-challenge"];
        return [];
    }

    internal KnowledgeRelease? RequestRelease =>
        httpContextAccessor?.HttpContext?.Items[ActiveKnowledge.RequestKey] as KnowledgeRelease;

    private bool UsesVersionedDestinations => httpContextAccessor?.HttpContext?.Request.Path == "/api/v1/assistant/chat";

    internal PortfolioAssistantResult? AnswerContribution(string question, string language, string path)
    {
        var normalized = Normalize(question);
        if (!ContributionQuestion().IsMatch(normalized)) return null;

        var projects = RequestRelease?.Payload.Projects(language) ?? PublicProjectCatalog.Projects(language);
        var named = PortfolioDialogue.MentionedProjects(normalized).Select(work => work.Slug).ToHashSet(StringComparer.Ordinal);
        var padded = $" {normalized} ";
        var mentioned = projects.Where(project => named.Contains(project.Slug) ||
            padded.Contains($" {Normalize(project.Title)} ", StringComparison.Ordinal)).ToArray();
        var project = mentioned.Length == 1 ? mentioned[0] : mentioned.Length == 0
            ? projects.FirstOrDefault(item => path == "/work/" + item.Slug) : null;
        var ar = language == "ar";
        if (project is null || string.IsNullOrWhiteSpace(project.Role))
            return new(ar ? "اذكر اسم المشروع لأحدد ما توثّقه دراسة الحالة عن دور عبد الرحمن."
                          : "Name the project so I can check what its case study records about Abd Alrahman’s role.", [], "reference");

        var team = (RequestRelease?.Payload.Features ?? []).Where(note =>
            note.ProjectSlug == project.Slug && note.Id.StartsWith("case-team-", StringComparison.Ordinal))
            .Select(note => ar ? note.Ar : note.En).ToArray();
        var role = ar ? $"دور عبد الرحمن كما هو منشور في دراسة الحالة: {project.Role}" : $"Abd Alrahman’s published role: {project.Role}";
        var attribution = team.Length > 0
            ? (ar ? "مساهمات الفريق المنشورة: " : "Published team contributions: ") + string.Join(" ", team)
            : ar ? "المواد المنشورة لا توثّق تقسيم كل مهمة بينه وبين أعضاء الفريق."
                 : "The public case study does not document who did each individual task on the team.";
        var answer = role + "\n\n" + attribution;
        var target = "/work/" + project.Slug + (ar ? "?lang=ar" : "") + (UsesVersionedDestinations ? "#contribution" : "");
        return new(answer, [new(project.Slug + "-overview", project.Title, target)], "reference");
    }

    private AssistantKnowledgeDocument[] BuildCatalog(string culture, string detail)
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
                documents.Add(new(project.Slug + "-overview", project.Title, path + (UsesVersionedDestinations ? "#overview" : ""), $"{project.Summary} {project.Role}", []));
                var engineering = project.Solution;
                var engineeringAnchor = featured ? "#engineering" : "#story-title";
                var architecture = (release.Payload.Architecture ?? []).Where(item => item.ProjectSlug == project.Slug);
                var capabilities = (release.Payload.Features ?? []).Where(item => item.ProjectSlug == project.Slug && IsCapability(item));
                var notes = detail switch
                {
                    "architecture" => architecture.ToArray(),
                    "capabilities" => capabilities.ToArray(),
                    _ => []
                };
                if (notes.Length > 0)
                {
                    engineering = string.Join(" ", notes.Select(note => ar ? note.Ar : note.En));
                    engineeringAnchor = "#" + detail;
                }
                documents.Add(new(project.Slug + "-engineering", project.Title,
                    path + engineeringAnchor, engineering, []));
                documents.Add(new(project.Slug + "-stack", project.Title,
                    path + (featured ? "#stack" : "#stack-title"), string.Join(" · ", project.Technologies), []));
                if (featured || UsesVersionedDestinations)
                {
                    documents.Add(new(project.Slug + "-challenge", project.Title, path + "#challenge", project.Challenge, []));
                    documents.Add(new(project.Slug + "-status", project.Title, path + "#status", project.Outcome, []));
                }
                if (UsesVersionedDestinations)
                {
                    foreach (var evidence in release.Payload.DisplayEvidence().Where(item => item.ProjectSlug == project.Slug))
                        documents.Add(new(evidence.SourceId, project.Title, path + "#" + evidence.Anchor,
                            ar ? $"{evidence.ClaimAr} {evidence.LimitAr}" : $"{evidence.ClaimEn} {evidence.LimitEn}", []));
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

    [GeneratedRegex(@"\b(?:contributions?|contributed|ownership|personally|team s (?:role|work)|his (?:role|part)|(?:what|did) (?:did )?(?:he|abd alrahman|the team) (?:build|implement|design|write|do|own)|what (?:was|is) (?:abd alrahman s|the team s) role|دوره|دور عبد الرحمن|المساهمه|مساهمته|ساهم|عمل الفريق|دور الفريق|بمفرده|لحاله|بنفسه|شو عمل|شو اشتغل)\b")]
    private static partial Regex ContributionQuestion();
}
