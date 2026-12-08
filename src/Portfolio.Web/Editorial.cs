namespace Portfolio.Web;

public sealed record LocalText(string English, string Arabic)
{
    public string In(string culture) => culture == "ar" ? Arabic : English;
}

public static class Editorial
{
    public const string PublicOrigin = "https://abd-alrahman-talat-abusalem-portfolio.onrender.com";

    public static readonly LocalText Identity = new("Abd Alrahman Talat Abu Salem", "عبد الرحمن طلعت أبو سالم");
    public static readonly LocalText Profession = new("Applied AI Engineer · Full-Stack Software Developer", "مهندس ذكاء اصطناعي تطبيقي · مطور برمجيات متكاملة");
    public static readonly LocalText Founder = new("Founder of TalatAI", "مؤسس TalatAI");

    public static IReadOnlyDictionary<string, object> PublicProfiles() =>
        new[] { "en", "ar" }.ToDictionary(language => language, language => (object)new
        {
            Identity = Identity.In(language),
            Profession = Profession.In(language),
            Bio = Bio.In(language),
            Founder = Founder.In(language),
            Experience = Experience.In(language),
            Education = Education.In(language)
        });

    public static IReadOnlyList<PublishedSkill> PublicSkills() =>
        [new(AppliedSkills.English, AppliedSkills.Arabic), new(ApplicationSkills, ApplicationSkills),
         new(DataSkills, DataSkills)];

    public static readonly LocalText Bio = new(
        "I build software that understands the systems people work in. My work connects grounded AI, reliable data workflows and full-stack product engineering.",
        "أبني برمجيات تفهم الأنظمة التي يعمل فيها الناس، وأجمع بين الذكاء الاصطناعي المدعوم بالأدلة وتدفقات البيانات الموثوقة وهندسة المنتجات المتكاملة.");
    public static readonly LocalText Experience = new(
        "Independent software development and applied AI engineering across product architecture, APIs, contextual interfaces and automated verification.",
        "تطوير برمجيات مستقل وهندسة ذكاء اصطناعي تطبيقي تشمل معمارية المنتجات وواجهات البرمجة والتجارب السياقية والتحقق الآلي.");
    public static readonly LocalText Education = new(
        "Bachelor of Information Technology, Mobile Computing & Smart Device Applications, Islamic University of Gaza (in progress). Arabic native, English intermediate.",
        "بكالوريوس تكنولوجيا المعلومات، الحوسبة المتنقلة وتطبيقات الأجهزة الذكية، الجامعة الإسلامية بغزة (قيد الدراسة). العربية اللغة الأم والإنجليزية مستوى متوسط.");
    public static readonly LocalText AppliedSkills = new(
        "LLM integration, hybrid retrieval, multimodal document processing, OCR and grounding evaluation.",
        "تكامل النماذج اللغوية والاسترجاع الهجين ومعالجة الوثائق متعددة الوسائط والتعرف الضوئي وتقييم الاستناد إلى الأدلة.");
    public const string ApplicationSkills = "Python · FastAPI · C# · ASP.NET Core · React · TypeScript · Blazor · PWA";
    public const string DataSkills = "PostgreSQL · pgvector · EF Core · SQLite · IndexedDB · Playwright · Docker";

    public static readonly LocalText PitchAudience = new(
        "Enterprise software, SaaS, education and public-service application teams.",
        "فرق برمجيات المؤسسات والمنصات السحابية والتعليم والخدمات العامة.");
    public static readonly LocalText PitchBusiness = new(
        "Business subscriptions and integration services.",
        "اشتراكات للشركات وخدمات تكامل.");
    public static readonly LocalText PitchRoadmap = new(
        "Complete integrated validation, improve document answer quality, validate controlled pilots and evaluate governed execution.",
        "إكمال التحقق المتكامل وتحسين جودة الإجابات المستندية والتحقق من تجارب مضبوطة وتقييم التنفيذ المحكوم.");

    public static IReadOnlyList<WorkStudy> Work => PortfolioKnowledgeCatalog.FeaturedStudies;

    public static IReadOnlyList<(string Title, LocalText Description, string? Url)> Lab { get; } =
    [
        ("University AI Assistant", new("Authorized browser discovery and source-linked retrieval.", "اكتشاف مصرح به عبر المتصفح واسترجاع مرتبط بالمصادر."), null),
        ("Taqat AI Assistant", new("Course knowledge and account-scoped dashboard context.", "معرفة الدورات وسياق لوحة المستخدم ضمن حدود الحساب."), null),
        ("Video Goals Extractor", new("Timestamped frame capture, bilingual OCR and structured exports.", "التقاط الإطارات مع التوقيت والتعرف ثنائي اللغة وتصدير منظم."), "/work/video-goals-extractor"),
        ("Hesab AI Service", new("Authenticated FastAPI integration for an accounting application.", "تكامل FastAPI مصادق عليه لتطبيق محاسبي."), null)
    ];
}
