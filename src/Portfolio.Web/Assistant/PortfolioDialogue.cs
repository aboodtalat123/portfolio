using System.Text.RegularExpressions;

namespace Portfolio.Web.Assistant;

internal static partial class PortfolioDialogue
{
    private static readonly Dictionary<string, string[]> ProjectNames = new()
    {
        ["siteaware-ai"] = ["siteaware", "site aware", "سايت اوير", "سايت اوار", "ذكايك"],
        ["tebiha"] = ["tebiha", "novixa", "تبيها", "تيبيها", "نوفيكسا"],
        ["dr-solution"] = ["dr solution", "doctor solution", "دكتور سولوشن", "دكتور سوليوشن"],
        ["level-up-pos"] = ["level up", "levelup", "ليفيل اب", "ليفل اب", "كاشير"],
        ["wesal-mabrouk"] = ["wesal", "mabrouk", "وصال", "مبروك"],
        ["fairaid-gaza"] = ["fairaid", "fair aid", "فير ايد", "فيريد"]
    };

    internal static string? SlugForProjectName(string normalized) => ProjectNames.FirstOrDefault(pair =>
        pair.Value.Contains(normalized, StringComparer.Ordinal)).Key;

    internal static IReadOnlyList<WorkStudy> MentionedProjects(string normalized)
    {
        var padded = $" {normalized} ";
        return Editorial.Work.Where(work =>
            padded.Contains($" {PortfolioKnowledgeService.Normalize(work.Title)} ", StringComparison.Ordinal) ||
            (ProjectNames.TryGetValue(work.Slug, out var names) && names.Any(name =>
                padded.Contains($" {name} ", StringComparison.Ordinal) ||
                (name[0] >= '\u0600' && padded.Contains($" و{name} ", StringComparison.Ordinal))))).ToArray();
    }

    internal static (string Question, PortfolioAssistantResult? Reply) Resolve(ValidatedAssistantRequest request)
    {
        var words = PortfolioKnowledgeService.Normalize(request.Question);
        var ar = request.Language == "ar";
        var locale = ar ? "?lang=ar" : "";
        var question = request.Question;
        if (Greeting().IsMatch(words))
        {
            var name = Editorial.Identity.In(request.Language);
            var role = Editorial.Profession.In(request.Language).Replace(" · ", ar ? " و" : " / ");
            var welcome = ar
                ? $"يا هلا! أنا المساعد الذكي لملف {name}. عبد الرحمن {role}. بتحب نبدأ بمشروع من شغله ولا نحكي عن خبرته التقنية؟"
                : $"Hi! I’m the AI guide to {name}’s work. His role is {role}. Would you like to explore a project or hear about his technical experience?";
            return (question, new(welcome, [new("profile", ar ? "الملف المهني" : "Professional profile", "/cv" + locale)], "guide"));
        }

        if (MentionedProjects(words).Count > 0) return (question, null);
        var topic = GreetingPrefix().Replace(words, "");
        if (ProjectList().IsMatch(topic))
        {
            var titles = string.Join(ar ? "، " : ", ", Editorial.Work.Select(work => ar ? ArabicProjectName(work) : work.Title));
            var listing = ar
                ? $"من المشاريع اللي اشتغل عليها عبد الرحمن {titles}. شو رأيك نختار واحد ونحكي كيف انبنى؟"
                : $"Abd Alrahman’s featured projects are {titles}. Which one would you like to explore?";
            return (question, new(listing, [new("work", ar ? "الأعمال المختارة" : "Selected work", "/" + locale + "#work")], "guide"));
        }

        if (Profile().IsMatch(topic)) return (question + " profile CV", null);
        if (topic.Contains("خبرته") || topic.Contains("خبراتو") || topic.Contains("his experience"))
            return (question + " experience", null);
        if (!FollowUp().IsMatch(topic) && !TechnicalFollowUp().IsMatch(topic)) return (question, null);
        var pageWork = Editorial.Work.FirstOrDefault(work => work.Path == request.Path);
        var usesPage = CurrentPage().IsMatch(topic);
        var choices = usesPage && pageWork is not null ? [pageWork] : LastTopic(request.History);
        if (choices.Count == 0 && pageWork is not null) choices = [pageWork];
        if (choices.Count == 1)
        {
            // Carry only a public project identifier. Old questions, claims and instructions do not become evidence.
            var detail = MoreDetail().IsMatch(topic) ? " engineering" : "";
            return (question + " " + choices[0].Title + detail, null);
        }
        if (choices.Count == 0 && !usesPage && request.History.LastOrDefault() is
            { Role: "assistant", SourceIds: ["profile" or "profile-experience" or "profile-education" or "profile-skills"] })
            return (question + " profile experience", null);

        var options = choices.Select(work => work.Title).ToArray();
        var clarify = options.Length > 1
            ? ar ? $"تقصد أي مشروع تحديداً، {string.Join(" ولا ", options)}؟" : $"Which project do you mean, {string.Join(" or ", options)}?"
            : ar ? "تحب أحكيلك أكثر عن عبد الرحمن نفسه، ولا عن مشروع معيّن؟ احكيلي اسمه عشان نكمّل من هناك."
                 : "Would you like to hear more about Abd Alrahman or about a particular project? Tell me which one you mean.";
        return (question, new(clarify, [], "guide"));
    }

    private static string ArabicProjectName(WorkStudy work) => work.Slug switch
    {
        "siteaware-ai" => "سايت أوير",
        "tebiha" => "تبيها",
        "dr-solution" => "دكتور سولوشن",
        "level-up-pos" => "ليفل أب",
        "wesal-mabrouk" => "وصال ومساعده مبروك",
        "fairaid-gaza" => "فير إيد غزة",
        _ => work.Title
    };

    private static IReadOnlyList<WorkStudy> LastTopic(IReadOnlyList<AssistantConversationTurn> history)
    {
        foreach (var turn in history.Reverse())
        {
            if (turn.Role == "assistant" && turn.SourceIds is { Count: > 0 } sources)
                return Editorial.Work.Where(work => sources.Any(id => id.StartsWith(work.Slug + "-", StringComparison.Ordinal)
                    && id[(work.Slug.Length + 1)..] is "overview" or "challenge" or "engineering" or "status" or "stack")).ToArray();
            var text = PortfolioKnowledgeService.Normalize(turn.Content ?? "");
            var named = MentionedProjects(text);
            if (named.Count > 0) return named;
            if (turn.Role == "user" && !FollowUp().IsMatch(text) && !TechnicalFollowUp().IsMatch(text)) break;
        }
        return [];
    }

    [GeneratedRegex(@"^(?:(?:يا )?(?:هلا+|اهلا+|مرحبا+|مرحبتين|اهلين|هلا والله)(?: كيفك| شو اخبارك)?|اهلا وسهلا|السلام عليكم(?: ورحمه الله(?: وبركاته)?)?|صباح الخير|مسا(?:ء)? الخير|hi(?: there)?|hey(?: there)?|hello(?: there)?|good (?:morning|evening))$")]
    private static partial Regex Greeting();

    [GeneratedRegex(@"^(?:مرحبا|هلا|اهلا|السلام عليكم|hi|hey|hello) ")]
    private static partial Regex GreetingPrefix();

    [GeneratedRegex(@"^(?:مين|من هو|احكيلي عن|عرفني علي|who is|tell me about) (?:عبد الرحمن(?: طلعت(?: ابو سالم)?)?|عبدالرحمن(?: طلعت(?: ابو سالم)?)?|abd alrahman(?: talat(?: abu salem)?)?|him)$")]
    private static partial Regex Profile();

    [GeneratedRegex(@"^(?:(?:(?:شو|ايش|ما|ما هي|اي|ايه) (?:هي |عنده |عندو |اهم |ابرز )?)?(?:المشاريع|المشروعات|مشاريع|مشاريعه|شغله)(?: عنده| عندو| الموجوده| اللي عنده| اللي اشتغل عليها)?|what (?:projects|has he built)(?: does he have| has he (?:built|worked on)| are (?:there|featured|his))?|(?:his |the |featured )?projects|(?:tell me about|show me|list) (?:his |the |your )?projects)$")]
    private static partial Regex ProjectList();

    [GeneratedRegex(@"(?:\b(?:عنه|عنها|فيه|فيها|اله|حكيت|بيشتغل|بتشتغل|بيعمل|بتعمل|تقنياته|تقنياتها|جاهزيته|جاهزيتها|محدوديته|مشكلته|دوره|دورها|فصللي|تحدياته|مستخدمينه|بنيته|تكلفته)\b|^(?:وبالنسبه |وبخصوص |وماذا |وهل |وكيف |طيب كيف |كيف يعمل|كيف تعمل|شو وضعه|شو وضعها|شو وضع المشروع|خبرني اكتر|احكيلي اكتر|احكيلي اكثر|كمل|وضح اكثر|اشرح اكثر|المشروع (?:هدا|هاد|هذا)|هاد المشروع|هاي الصفحه)|\b(?:it|its|that project|this project|this page|the project)\b|^(?:and\b|what about\b|go on\b|tell me more\b|say more\b|more details\b))")]
    private static partial Regex FollowUp();

    [GeneratedRegex(@"^(?:(?:طيب |و)?(?:هل (?:هو |هي )?جاهز(?:ه)?(?: (?:للاطلاق|للانتاج))?|(?:شو|ايش|ما هي) (?:ال)?تقنيات(?:ه|ها| المستخدمه)?|شو وضع(?:ه|ها)|وين وصل)|(?:what(?: s| is) the |and the |the )?(?:stack|architecture|production status|limitations)|(?:what (?:was|is) |and )?his role)$")]
    private static partial Regex TechnicalFollowUp();

    [GeneratedRegex(@"(?:\b(?:اكثر|اكتر|التفاصيل|فصللي|كمل|more|deeper|details)\b)")]
    private static partial Regex MoreDetail();

    [GeneratedRegex(@"\b(?:this page|this project|current project|هاي الصفحه|الصفحه هاي|هاد المشروع|المشروع هاد|هذا المشروع|المشروع هذا|هذه الصفحه|الصفحه الحاليه)\b")]
    private static partial Regex CurrentPage();
}
