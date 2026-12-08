import type { Bilingual, CaseDiagram } from "./case-study";

function bi(en: string, ar: string): Bilingual { return { en, ar }; }

type Pilot = { solutionDigests: [string, string]; diagram: CaseDiagram };
const pilots: Readonly<Record<string, Pilot>> = {
  "siteaware-ai": {
    solutionDigests: [
      "6613b1191f4c1082b8a3bb5b5a18c9111980e2a646633d338fee253319650b2d",
      "62bebda651a323d864e6901e00b9a179a212209fe23ba4023231fff058f418db",
    ],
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
    solutionDigests: [
      "69a2c1ad7a329b9a75a3390b05ff6cc6e4364a7ad93d5f2d23424b663b8ab455",
      "54ddb1baf92d1ad9d8409dc6a5f62bd81265e56435ecbb0b031dba2de143cc9e",
    ],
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
};

export function pilotDiagram(slug: string, solutions: string[]): CaseDiagram | undefined {
  const pilot = Object.hasOwn(pilots, slug) ? pilots[slug] : undefined;
  return pilot?.solutionDigests.every((digest, index) => solutions[index] === digest) ? pilot.diagram : undefined;
}
