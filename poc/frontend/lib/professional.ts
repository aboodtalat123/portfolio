import type { Locale } from "./knowledge";

export const contact = {
  email: "mailto:aboodtalat123@gmail.com",
  linkedin: "https://www.linkedin.com/in/abd-alrahman-talat-abusalem-1115a23a7/",
};

export const featuredSlugs = ["tebiha", "dr-solution", "level-up-pos", "wesal-mabrouk", "fairaid-gaza"];
export const labSlugs = ["reusable-site-ai", "video-goals-extractor"];

const copy = {
  en: {
    founder: "Founder of TalatAI",
    work: "Projects", about: "About", cv: "Technical CV", contact: "Contact",
    skip: "Skip to content", language: "العربية", ask: "Ask the portfolio assistant",
    aboutTitle: "Engineering across the whole product",
    experience: "I work across product architecture, APIs, contextual interfaces and automated verification.",
    featured: "Featured engineering projects", flagship: "Flagship project", caseStudy: "Read case study",
    expertise: "Technical expertise", lab: "Engineering lab", philosophy: "Engineering philosophy",
    principle: "Give AI enough context to be useful, give people enough evidence to verify the answer, and keep actions within explicit limits.",
    representative: "AI representative",
    assistantIntro: "Ask about the projects, my role, or an engineering decision. The assistant can cite portfolio sources and point you to a project.",
    collaborate: "Work with me",
    collaboration: "I’m open to discussing applied AI, contextual assistants and full-stack software projects.",
    email: "Email", download: "Download the technical CV",
    education: "Education and languages",
    educationText: "Bachelor of Information Technology, Mobile Computing & Smart Device Applications, Islamic University of Gaza (in progress). Arabic native, English intermediate.",
    expertiseItems: [
      ["Applied AI", "Grounded retrieval and document understanding with prompts and answers tied to source material."],
      ["Backend engineering", "APIs and domain logic that preserve context and enforce authorization boundaries."],
      ["Frontend engineering", "Responsive bilingual interfaces, accessibility and offline-capable workflows."],
      ["Data and knowledge", "Relational storage, retrieval indexes and publication controls for shared knowledge."],
      ["Cloud and delivery", "Repeatable builds and deployment paths with a clear separation between preview and production."],
      ["Testing and reliability", "Regression tests for application behavior and failure paths, with evidence scoped to the test environment."],
      ["Technical leadership", "Define product scope and engineering constraints, then test the architecture against concrete workflows."]
    ],
    contribution: "Selected contributions",
  },
  ar: {
    founder: "مؤسس TalatAI",
    work: "المشاريع", about: "نبذة", cv: "السيرة التقنية", contact: "تواصل",
    skip: "انتقل إلى المحتوى", language: "English", ask: "اسأل مساعد البورتفوليو",
    aboutTitle: "هندسة تمتد عبر المنتج كله",
    experience: "أعمل على معمارية المنتج وواجهات البرمجة والتجارب السياقية والتحقق الآلي.",
    featured: "مشاريع هندسية مختارة", flagship: "المشروع الرئيسي", caseStudy: "اقرأ دراسة الحالة",
    expertise: "الخبرة التقنية", lab: "المختبر الهندسي", philosophy: "فلسفتي الهندسية",
    principle: "أمنح الذكاء الاصطناعي السياق اللي يحتاجه، وأربط كل إجابة بدليل يمكن التحقق منه، وأحصر الإجراءات ضمن حدود واضحة.",
    representative: "الممثل الذكي",
    assistantIntro: "اسأل عن المشاريع أو دوري فيها أو قرار هندسي. المساعد يربط الإجابة بمصادر البورتفوليو وبقدر يوجّهك للمشروع.",
    collaborate: "خلّينا نتعاون",
    collaboration: "يسعدني نحكي عن مشاريع الذكاء الاصطناعي التطبيقي والمساعدين السياقيين وتطوير البرمجيات المتكاملة.",
    email: "البريد الإلكتروني", download: "نزّل السيرة التقنية",
    education: "التعليم واللغات",
    educationText: "بكالوريوس تكنولوجيا المعلومات، الحوسبة المتنقلة وتطبيقات الأجهزة الذكية، الجامعة الإسلامية بغزة (قيد الدراسة). العربية اللغة الأم والإنجليزية مستوى متوسط.",
    expertiseItems: [
      ["الذكاء الاصطناعي التطبيقي", "استرجاع مدعوم بالمصادر وفهم للمستندات مع ربط الإجابات بالمحتوى الأصلي."],
      ["هندسة الخادم", "واجهات برمجة ومنطق أعمال يحافظان على السياق ويطبّقان حدود الصلاحيات."],
      ["هندسة الواجهة", "واجهات متجاوبة باللغتين، مع مراعاة إمكانية الوصول وتدفقات العمل دون اتصال."],
      ["البيانات والمعرفة", "تخزين علائقي وفهارس استرجاع وضوابط نشر للمعرفة المشتركة."],
      ["السحابة والنشر", "عمليات بناء قابلة للتكرار مع فصل واضح بين المعاينة والإنتاج."],
      ["الاختبارات والموثوقية", "اختبارات انحدار للسلوك وحالات الفشل، مع توضيح نطاق بيئة الاختبار."],
      ["القيادة التقنية", "أحدّد نطاق المنتج والقيود الهندسية، ثم أختبر المعمارية على تدفقات عمل محددة."]
    ],
    contribution: "مساهمات مختارة",
  }
};
export const professionalCopy = (locale: Locale) => copy[locale];
