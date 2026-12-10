import type { Bilingual, CaseDiagram } from "./case-study";
import locks from "./case-architecture-locks.json" with { type: "json" };

function bi(en: string, ar: string): Bilingual { return { en, ar }; }

type Projection = { diagram: CaseDiagram };
const projections: Readonly<Record<keyof typeof locks, Projection>> = {
  "siteaware-ai": {
    diagram: {
      kind: "retrieval",
      title: bi("From application context to guided navigation", "من سياق التطبيق إلى إرشاد التنقّل"),
      sequence: true,
      caption: bi("Conceptual flow from the published engineering approach.",
        "تدفق مفاهيمي مستمد من الشرح الهندسي المنشور."),
      nodes: [
        { id: "observe", label: bi("Authorized discovery", "الاكتشاف المصرّح به"),
          detail: bi("Observe the DOM and accessibility structure.", "رصد بنية الواجهة وشجرة إمكانية الوصول.") },
        { id: "map", label: bi("Application map", "خريطة التطبيق"),
          detail: bi("Semantic learning organizes pages, goals and routes.", "ينظّم التعلم الدلالي الصفحات والأهداف والمسارات.") },
        { id: "ground", label: bi("Hybrid retrieval", "الاسترجاع الهجين"),
          detail: bi("Connect approved documents with current-page context.", "ربط المستندات المعتمدة بسياق الصفحة الحالية.") },
        { id: "guide", label: bi("Contextual guidance", "الإرشاد السياقي"),
          detail: bi("Check route evidence and present guidance in the widget.", "التحقق من أدلة المسار وعرض الإرشاد في المساعد المدمج.") },
      ],
    },
  },
  tebiha: {
    diagram: {
      kind: "pipeline",
      title: bi("From buyer requirements to sourced candidates", "من متطلبات المشتري إلى المنتجات والموردين المقترحين"),
      sequence: true,
      caption: bi("Conceptual workflow from the published engineering approach.",
        "مسار عمل مفاهيمي مستمد من الشرح الهندسي المنشور."),
      nodes: [
        { id: "intent", label: bi("Structured intent", "متطلبات منظّمة"),
          detail: bi("Normalize requirements from text, images and links.", "تنظيم المتطلبات الواردة من النصوص والصور والروابط.") },
        { id: "discover", label: bi("Multi-provider discovery", "البحث متعدد المصادر"),
          detail: bi("Normalize candidates and remove duplicates.", "توحيد النتائج المرشّحة وإزالة التكرار.") },
        { id: "rank", label: bi("Evidence-linked ranking", "ترتيب مرتبط بالأدلة"),
          detail: bi("Rank comparable candidates with linked evidence.", "ترتيب النتائج القابلة للمقارنة مع ربط أدلتها.") },
      ],
    },
  },
  "dr-solution": {
    diagram: {
      kind: "components",
      title: bi("Document preparation and study", "تحضير المستندات والمراجعة"),
      caption: bi("Conceptual component map of the published document workflow.", "خريطة مفاهيمية لمكوّنات معالجة المستندات المنشورة."),
      nodes: [
        { id: "layout", label: bi("OCR and layout", "التعرّف الضوئي والتخطيط"),
          detail: bi("Identify text regions in the source page.", "تحديد مناطق النص في الصفحة الأصلية.") },
        { id: "translation", label: bi("Translation overlays", "طبقات الترجمة"),
          detail: bi("Preserve figures and tables where feasible, with the original available for comparison.", "الحفاظ على الرسوم والجداول حيثما أمكن، مع إتاحة الأصل للمقارنة.") },
        { id: "checkpoint", label: bi("Incremental preparation", "التحضير التدريجي"),
          detail: bi("Checkpoint completed work for resumption.", "حفظ العمل المنجز عند نقاط الاستئناف.") },
        { id: "review", label: bi("Study and export", "المراجعة والتصدير"),
          detail: bi("Review with a source-grounded tutor, assessments, spaced repetition or HTML exports.", "المراجعة بمساعد مرتبط بالمصادر وأسئلة تقييم وتكرار متباعد أو تصدير HTML.") },
      ],
      links: [{ from: "layout", to: "translation", label: bi("Pass the identified text regions", "تمرير مناطق النص المحددة") }],
    },
  },
  "level-up-pos": {
    diagram: {
      kind: "data-flow",
      title: bi("From operations to ledger projections", "من العمليات إلى إسقاطات دفتر الحسابات"),
      caption: bi("Conceptual accounting flow from the published implementation. The case readiness statement defines the validation scope.", "تدفق محاسبي مفاهيمي من التنفيذ المنشور. يحدد قسم الجاهزية نطاق التحقق."),
      nodes: [
        { id: "operations", label: bi("Immutable operations", "عمليات ثابتة"),
          detail: bi("Record sales, payments and other operational changes.", "تسجيل المبيعات والدفعات والتغييرات التشغيلية الأخرى.") },
        { id: "ledger", label: bi("Double-entry projections", "إسقاطات القيد المزدوج"),
          detail: bi("Project the ledger deterministically from operations.", "إسقاط دفتر الحسابات بشكل حتمي من العمليات.") },
        { id: "sync", label: bi("Synchronization and corrections", "المزامنة والتصحيحات"),
          detail: bi("Preserve history across devices with auditable corrections.", "حفظ السجل عبر الأجهزة مع تصحيحات قابلة للتدقيق.") },
        { id: "assistant", label: bi("Assistant confirmation", "تأكيد إجراءات المساعد"),
          detail: bi("Require user confirmation for ledger actions.", "اشتراط تأكيد المستخدم لإجراءات دفتر الحسابات.") },
      ],
      links: [{ from: "operations", to: "ledger", label: bi("Feed the deterministic projection", "تغذية الإسقاط الحتمي") }],
    },
  },
  "wesal-mabrouk": {
    diagram: {
      kind: "context",
      title: bi("Recommendations within booking constraints", "التوصيات ضمن قيود الحجز"),
      caption: bi("Conceptual map of the published contribution and team workflow.", "خريطة مفاهيمية للمساهمة المنشورة وتدفق عمل الفريق."),
      nodes: [
        { id: "knowledge", label: bi("Reviewed knowledge", "معرفة خاضعة للمراجعة"),
          detail: bi("Knowledge Studio supports knowledge review and unanswered questions.", "يدعم استوديو المعرفة مراجعة المعلومات ومعالجة الأسئلة التي لم تُجب.") },
        { id: "recommend", label: bi("Recommendations and navigation", "التوصيات والتنقل"),
          detail: bi("Preserve constraints, use trusted retrieval and keep navigation registered.", "حفظ القيود واستخدام الاسترجاع الموثوق والتنقل المسجل.") },
        { id: "draft", label: bi("Booking draft", "مسودة الحجز"),
          detail: bi("Prepare the draft for review without submitting it.", "تحضير المسودة للمراجعة دون إرسالها.") },
      ],
    },
  },
  "reusable-site-ai": {
    diagram: {
      kind: "integrations",
      title: bi("Current-page context and isolated retrieval", "سياق الصفحة الحالية والاسترجاع المعزول"),
      caption: bi("Conceptual integration map. The diagram contains no portal capture or institutional adoption claim.", "خريطة مفاهيمية للتكامل. لا تحتوي على لقطة لبوابة أو ادعاء اعتماد مؤسسي."),
      nodes: [
        { id: "browser", label: bi("Chrome Manifest V3 extension", "إضافة Chrome Manifest V3"),
          detail: bi("Read the visible page at question time.", "قراءة الصفحة الظاهرة وقت السؤال.") },
        { id: "service", label: bi("FastAPI service", "خدمة FastAPI"),
          detail: bi("Prioritize current context and return a grounded answer with exact-page navigation.", "إعطاء الأولوية للسياق الحالي وإعادة إجابة مدعومة مع تنقّل للصفحة الدقيقة.") },
        { id: "workspace", label: bi("SQLite and ChromaDB", "SQLite وChromaDB"),
          detail: bi("Isolate each website and user workspace for sanitized site knowledge.", "عزل كل موقع ومساحة مستخدم لمعرفة الموقع المنظفة.") },
      ],
      links: [{ from: "browser", to: "service", label: bi("Provide current page context", "تمرير سياق الصفحة الحالية") },
        { from: "workspace", to: "service", label: bi("Provide supporting site knowledge", "توفير معرفة داعمة من الموقع") }],
    },
  },
  "video-goals-extractor": {
    diagram: {
      kind: "pipeline",
      title: bi("From permitted video to reviewable learning goals", "من الفيديو المسموح إلى أهداف تعليمية قابلة للمراجعة"),
      caption: bi("Conceptual processing sequence from the published automation workflow.", "تسلسل معالجة مفاهيمي من سير الأتمتة المنشور."),
      sequence: true,
      nodes: [
        { id: "input", label: bi("Permitted input", "مدخل مسموح"), detail: bi("Download the media and sample frames.", "جلب الوسائط وأخذ عينات من الإطارات.") },
        { id: "slides", label: bi("Useful slides", "الشرائح المفيدة"), detail: bi("Detect slides and apply OCR or visual analysis.", "كشف الشرائح وتطبيق التعرّف الضوئي أو التحليل البصري.") },
        { id: "report", label: bi("Reviewable report", "تقرير قابل للمراجعة"), detail: bi("Deduplicate the results and export them for review.", "إزالة النتائج المكررة وتصديرها للمراجعة.") },
      ],
    },
  },
};

export function pilotDiagram(slug: string, solutions: string[]): CaseDiagram | undefined {
  if (!Object.hasOwn(locks, slug)) return;
  const project = slug as keyof typeof locks;
  return locks[project].every((digest, index) => solutions[index] === digest) ? projections[project].diagram : undefined;
}
