using System.Text.RegularExpressions;

namespace Portfolio.Web.Assistant;

public sealed record AssistantNavigation(string Kind, string Target, string Label);

public static partial class AssistantNavigationPolicy
{
    private static readonly (string Target, LocalText Label, string[] Aliases)[] Sections =
    [
        ("work", new("Selected work", "الأعمال المختارة"), ["work", "projects", "المشاريع", "الأعمال"]),
        ("contact", new("Contact", "التواصل"), ["contact", "التواصل"]),
        ("lab", new("Engineering lab", "المختبر الهندسي"), ["lab", "engineering lab", "المختبر"]),
        ("about", new("Engineering practice", "الممارسة الهندسية"), ["about", "profile", "الملف المهني"])
    ];

    private static readonly (string Anchor, LocalText Label, string[] Aliases)[] CaseSections =
    [
        ("overview", new("Overview", "نظرة عامة"), ["overview", "نظره عامه", "الملخص"]),
        ("challenge", new("Challenge", "التحدي"), ["challenge", "audience", "intended users", "التحدي", "الجمهور", "المستخدمون المستهدفون"]),
        ("contribution", new("Contribution", "المساهمة"), ["contribution", "team contribution", "his role", "المساهمه", "مساهمات الفريق", "دوره", "دور عبد الرحمن"]),
        ("engineering", new("Engineering approach", "الحل الهندسي"), ["engineering", "engineering approach", "solution", "الحل الهندسي"]),
        ("architecture", new("Architecture", "البنية المعمارية"), ["architecture", "architecture diagram", "diagram", "البنيه المعماريه", "المعماريه", "معماريه", "المخطط", "مخطط المعماريه"]),
        ("capabilities", new("Capabilities", "الوظائف"), ["capabilities", "features", "الميزات", "المزايا", "الوظايف", "الوظائف"]),
        ("stack", new("Technology stack", "التقنيات المستخدمة"), ["stack", "technology stack", "التقنيات", "التقنيات المستخدمه"]),
        ("status", new("Project status", "حالة المشروع"), ["status", "project status", "الحاله", "حاله المشروع"]),
        ("limitations", new("Limitations", "القيود"), ["limitations", "known limitations", "القيود", "القيود المعروفه", "الحدود"]),
        ("decisions", new("Engineering decisions", "القرارات الهندسية"), ["decisions", "engineering decisions", "القرارات", "القرارات الهندسيه"]),
        ("verification", new("Testing and evaluation", "الاختبار والتقييم"), ["testing", "verification", "evaluation", "الاختبار", "الاختبارات", "التحقق", "الاختبار والتقييم"]),
        ("roadmap", new("Roadmap", "خريطة الطريق"), ["roadmap", "future plans", "خارطه الطريق", "خريطه الطريق", "الخطط المستقبليه"]),
        ("evidence", new("Published evidence", "الأدلة المنشورة"), ["evidence", "published evidence", "الادله", "الادله المنشوره"]),
        ("assistant", new("Ask about this project", "اسأل عن هذا المشروع"), ["assistant", "project assistant", "المساعد", "مساعد المشروع"])
    ];

    public static AssistantNavigation? FromQuestion(ValidatedAssistantRequest request,
        KnowledgePayload? payload = null, bool versioned = false)
    {
        var command = NavigationCommand().Match(ArabicDiacritics().Replace(request.Question.Trim(), ""));
        if (!command.Success) return null;
        var value = command.Groups["target"].Value.Trim().TrimEnd('.', '!', '؟', '?').ToLowerInvariant();
        value = ProjectPrefix().Replace(value, "");
        var query = request.Language == "ar" ? "?lang=ar" : "";

        if (versioned && ProjectSection(request, value, query, payload) is { } projectSection)
            return projectSection;

        if (value is "cv" or "the cv" or "the technical cv" or "my cv" or "resume" or "résumé" or "السيرة" or "السيرة الذاتية")
            return new("openCv", "/cv" + query, new LocalText("Open CV", "افتح السيرة").In(request.Language));

        if (value is "pitch" or "the pitch" or "siteaware pitch" or "العرض" or "عرض siteaware")
            return new("openPitch", "/pitch" + query, new LocalText("Open pitch", "افتح العرض").In(request.Language));

        var section = Sections.FirstOrDefault(item => item.Aliases.Contains(value, StringComparer.Ordinal));
        if (section.Target is not null)
            return new("scrollToSection", "/" + query + "#" + section.Target, section.Label.In(request.Language));

        var project = Editorial.Work.FirstOrDefault(item =>
            value == item.Title.ToLowerInvariant() || value == item.Slug);
        project ??= value switch
        {
            "siteaware" or "ذكائك" or "سايت أوير" or "سايت اوير" => Editorial.Work[0],
            "tebiha" or "تبيها" or "novixa" => Editorial.Work[1],
            "dr solution" or "دكتور سولوشن" or "دكتور سوليوشن" => Editorial.Work[2],
            "level up" or "ليفيل اب" or "ليفل أب" or "ليفل اب" => Editorial.Work[3],
            "wesal" or "mabrouk" or "وصال" or "مبروك" => Editorial.Work[4],
            "fairaid" or "فير إيد" or "فير ايد" => Editorial.Work[5],
            _ => null
        };
        if (project is not null) return new("openProject", project.Path + query, project.Title);

        var catalogProject = (payload?.Projects(request.Language) ?? PublicProjectCatalog.Projects(request.Language)).FirstOrDefault(item =>
            value == item.Slug || value == item.Title.ToLowerInvariant());
        return catalogProject is null ? null :
            new("openProject", "/work/" + catalogProject.Slug + query, catalogProject.Title);
    }

    private static AssistantNavigation? ProjectSection(ValidatedAssistantRequest request, string value, string query,
        KnowledgePayload? payload)
    {
        var normalized = PortfolioKnowledgeService.Normalize(value);
        if (normalized.StartsWith("the ", StringComparison.Ordinal)) normalized = normalized[4..];
        var projects = payload?.Projects(request.Language) ?? PublicProjectCatalog.Projects(request.Language);
        var command = CaseSections.SelectMany(section => section.Aliases.Select(alias =>
            (Section: section, Alias: alias, ProjectName: ProjectNameForSection(normalized, alias))))
            .Where(match => match.ProjectName is not null)
            .OrderByDescending(match => match.Alias.Length)
            .FirstOrDefault(match => match.ProjectName is not null);
        if (command.ProjectName is null) return null;

        var projectName = command.ProjectName;
        var aliasSlug = PortfolioDialogue.SlugForProjectName(projectName);
        var project = projectName is "" or "this project" or "هذا المشروع"
            ? projects.FirstOrDefault(item => request.Path == "/work/" + item.Slug)
            : projects.FirstOrDefault(item => item.Slug == aliasSlug ||
                PortfolioKnowledgeService.Normalize(item.Slug) == projectName ||
                PortfolioKnowledgeService.Normalize(item.Title) == projectName);
        if (project is null) return null;

        var section = command.Section;
        if (section.Anchor == "architecture" && !PublishedCaseSections.HasArchitecture(payload, project.Slug))
            section = CaseSections.First(item => item.Anchor == "engineering");
        if (section.Anchor == "limitations" && !PublishedCaseSections.Notes(payload, project.Slug, "limit").Any())
            section = CaseSections.First(item => item.Anchor == "status");
        var noteKind = section.Anchor switch
        {
            "decisions" => "decision",
            "verification" => "test",
            "roadmap" => "roadmap",
            _ => null
        };
        if (noteKind is not null && !PublishedCaseSections.Notes(payload, project.Slug, noteKind).Any())
            return null;
        if (section.Anchor == "capabilities" && payload?.Features?.Any(item =>
                item.ProjectSlug == project.Slug && PortfolioKnowledgeService.IsCapability(item)) != true ||
            section.Anchor == "evidence" && payload?.DisplayEvidence().Any(item => item.ProjectSlug == project.Slug) != true)
            return null;

        return new("scrollToSection", "/work/" + project.Slug + query + "#" + section.Anchor,
            section.Label.In(request.Language));
    }

    private static string? ProjectNameForSection(string command, string alias)
    {
        if (command == alias) return "";
        foreach (var separator in new[] { " of ", " in ", " في " })
        {
            var prefix = alias + separator;
            if (command.StartsWith(prefix, StringComparison.Ordinal)) return command[prefix.Length..];
        }
        return command.EndsWith(" " + alias, StringComparison.Ordinal) ? command[..^(alias.Length + 1)] : null;
    }

    [GeneratedRegex(@"^(?:(?:لو سمحت|ممكن)\s+)?(?:open|show(?: me)?|go to|take me to|(?:افتح|تفتح)(?:\s?لي)?|أرني|وريني|فرجيني|وديني (?:على|إلى|الى|ع)|خذني (?:إلى|الى|على)|انزل (?:على|لقسم|عند)|اذهب إلى)\s+(?<target>.+)$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex NavigationCommand();

    [GeneratedRegex(@"^(?:مشروع|صفحة|قسم|the project|the section|project|section)\s+", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex ProjectPrefix();

    [GeneratedRegex(@"[\u064B-\u0652\u0670\u0640]")]
    private static partial Regex ArabicDiacritics();
}
