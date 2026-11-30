using System.Text.RegularExpressions;

namespace Portfolio.Web.Assistant;

internal static partial class TechnicalConcepts
{
    private sealed record Concept(string Id, string[] Names, string Reference, LocalText Explanation);

    private static readonly Concept[] Concepts =
    [
        new("rag", ["rag", "retrieval augmented generation", "التوليد المعزز بالاسترجاع"],
            "https://arxiv.org/abs/2005.11401",
            new("RAG retrieves passages relevant to a question and gives them to a model as context for its answer. If retrieval misses the relevant passage, the answer can still be wrong.",
                "في RAG، يبحث النظام أولاً عن مقاطع تخدم سؤالك، ثم يمرّرها للنموذج ليستعين بها في الإجابة. إذا استرجع مقطعاً غير مناسب، ممكن تظل الإجابة غلط.")),
        new("ocr", ["ocr", "optical character recognition", "التعرف الضويي", "التعرف الضويي علي الحروف"],
            "https://learn.microsoft.com/en-us/azure/ai-services/computer-vision/overview-ocr",
            new("OCR reads characters from an image and turns them into text you can search or copy. A scan can contain recognition errors, especially when the lettering is unclear.",
                "تقنية OCR تقرأ الحروف من صورة وتحولها إلى نص تقدر تبحث فيه أو تنسخه. إذا كانت الحروف مش واضحة، ممكن تحتاج تراجع النص المستخرج.")),
        new("vectors", ["embeddings", "embedding", "vector search", "البحث المتجهي", "التضمينات", "التمثيلات المتجهيه"],
            "https://learn.microsoft.com/en-us/azure/search/vector-search-overview",
            new("An embedding represents content as a list of numbers. Vector search can compare the question’s embedding with document embeddings to find similar meanings even when the exact wording differs.",
                "التمثيل المتجهي يحوّل المحتوى إلى مجموعة أرقام. يقدر البحث المتجهي يقارن تمثيل السؤال بتمثيل المستندات فيلاقي نصوصاً قريبة بالمعنى حتى لو الكلمات مختلفة.")),
        new("hybrid", ["hybrid search", "hybrid retrieval", "البحث الهجين", "الاسترجاع الهجين"],
            "https://learn.microsoft.com/en-us/azure/search/hybrid-search-overview",
            new("Hybrid search combines keyword matches with vector similarity and merges their rankings. Exact terms help with a product code, while vectors can match a paraphrased question.",
                "البحث الهجين يجمع نتائج البحث بالكلمات مع النتائج القريبة بالمعنى، ثم يدمج ترتيبها. الكلمات تفيد مع رمز منتج محدد، والتشابه بالمعنى يفيد إذا تغيّرت صياغة السؤال.")),
        new("chunks", ["chunking", "document chunking", "تقطيع المستندات", "تقسيم المستندات", "تجزئه النص"],
            "https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents",
            new("Chunking splits a document into passages that can be indexed and retrieved separately. Keeping related sentences together helps a retrieved passage retain the context needed to interpret it.",
                "تقطيع المستند يحوّله إلى مقاطع تقدر تفهرسها وتسترجعها منفصلة. لما تترك الجمل المرتبطة مع بعض، يكون المقطع المسترجع أسهل للفهم.")),
        new("offline", ["offline first", "offline first design", "service worker", "service workers", "العمل دون اتصال"],
            "https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers",
            new("A service worker can intercept a web request and return a cached response while offline. To support offline edits as well, the app needs a way to store changes locally and reconcile them when connectivity returns.",
                "يقدر عامل الخدمة في المتصفح يرجع نسخة محفوظة من الصفحة أو الملف لما ينقطع النت. وإذا بدك المستخدم يعدّل وهو غير متصل، لازم التطبيق يحفظ التغييرات محلياً ويوفّق بينها وبين الخادم بعد رجوع الاتصال."))
    ];

    internal static AssistantKnowledgeContext? Match(string question, string language)
    {
        var normalized = PortfolioKnowledgeService.Normalize(question);
        var expression = QuestionOpening().Replace(normalized, "");
        expression = QuestionEnding().Replace(expression, "");
        var concepts = new List<AssistantKnowledgeDocument>();
        foreach (var part in Comparison().Split(expression))
        {
            var term = part.Trim();
            var concept = Concepts.FirstOrDefault(item => item.Names.Contains(term, StringComparer.Ordinal)
                || (term.StartsWith("ال", StringComparison.Ordinal) && item.Names.Contains(term[2..], StringComparer.Ordinal)));
            // Require the full question to resolve; a named owner, project or unrecognized qualifier stays in portfolio mode.
            if (concept is null || concepts.Count >= 2) return null;
            concepts.Add(new("concept-" + concept.Id, concept.Names[0], concept.Reference, concept.Explanation.In(language), []));
        }
        return new(language, concepts, IsGeneral: true);
    }

    [GeneratedRegex(@"^(?:what(?: s| is) the difference between|what(?: s| is| are)|how (?:do|does)|what does|explain(?: to me)?|compare|عرفني علي|شو الفرق بين|ايش الفرق بين|ما الفرق بين|ما (?:هو|هي|معني)|شو (?:يعني|معني|هو|هي)|ايش يعني|يعني ايه|كيف (?:يعمل|تعمل|بيشتغل|بتشتغل)|اشرح(?:لي| لي)?|قارن بين) (?:the )?")]
    private static partial Regex QuestionOpening();

    [GeneratedRegex(@" (?:work|works|mean|means|ببساطه|بشكل مبسط|simply|in simple terms)$")]
    private static partial Regex QuestionEnding();

    [GeneratedRegex(@" (?:and |versus |vs |و\s*|مع )")]
    private static partial Regex Comparison();
}
