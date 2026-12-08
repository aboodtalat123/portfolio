import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  architectureFor, destinationManifest, evidenceFor, featuresFor, isLocale, knowledgeVersion, locales,
  projectAliases, projects, slugs,
} from "../../../../lib/knowledge";
import Assistant from "../../../../components/assistant";
import { ArchitectureDiagram, EvidenceCard, ProjectStatus } from "../../../../components/project-components";

export const dynamicParams = false;
export function generateStaticParams() {
  const paths = [...new Set([...slugs, ...Object.keys(projectAliases).map(path => path.slice(6))])];
  return locales.flatMap(locale => paths.map(slug => ({ locale, slug })));
}

export default async function Study({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const alias = projectAliases["/work/" + slug];
  if (alias && alias !== slug) redirect(`/${locale}/work/${alias}`);
  const project = projects(locale).find(item => item.slug === slug);
  if (!project) notFound();

  const ar = locale === "ar";
  const evidence = evidenceFor(slug);
  const features = featuresFor(slug);
  const architecture = architectureFor(slug);
  const sections = [
    ["challenge", ar ? "التحدي" : "Challenge"],
    ["engineering", ar ? "الهندسة" : "Engineering"],
    ["status", ar ? "الحالة" : "Status"],
    ["stack", ar ? "التقنيات" : "Technology"],
    ...(evidence.length ? [["evidence", ar ? "الأدلة" : "Evidence"]] : []),
  ];

  return <main id="content" tabIndex={-1} className="shell detail-page" lang={locale} dir={ar ? "rtl" : "ltr"}>
    <header className="case-intro">
      <Link className="detail-back" href={`/${locale}#work`}>{ar ? "كل المشاريع" : "All projects"}</Link>
      <div className="case-heading">
        <div><h1>{project.title}</h1><p className="detail-lead">{project.summary}</p></div>
        <dl className="case-contribution"><dt>{ar ? "دوري في المشروع" : "My contribution"}</dt><dd>{project.role}</dd></dl>
      </div>
    </header>
    <div className="case-layout">
      <nav className="case-contents" aria-label={ar ? "أقسام دراسة الحالة" : "Case study sections"}>
        {sections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
      </nav>
      <div className="case-body">
        <section id="challenge" className="reading-section">
          <h2>{ar ? "التحدي" : "The challenge"}</h2><p>{project.challenge}</p>
        </section>
        <section id="engineering" className="reading-section">
          <h2 id="story-title">{ar ? "الحل الهندسي" : "Engineering approach"}</h2><p>{project.solution}</p>
          <ArchitectureDiagram locale={locale} layers={architecture} />
          {features.length > 0 && <div className="case-capabilities">
            <h3>{ar ? "الوظائف" : "Capabilities"}</h3>
            <ul>{features.map(item => <li key={item.id}>{item[locale]}</li>)}</ul>
          </div>}
        </section>
        <ProjectStatus locale={locale} outcome={project.outcome} />
        <section id="stack" className="reading-section">
          <h2 id="stack-title">{ar ? "التقنيات المستخدمة" : "Technology stack"}</h2>
          <ul className="technology-list">{project.technologies.map(name => <li key={name}><bdi>{name}</bdi></li>)}</ul>
        </section>
        {evidence.length > 0 && <section id="evidence" className="reading-section">
          <h2>{ar ? "الأدلة المنشورة" : "Published evidence"}</h2>
          {evidence.map(item => <EvidenceCard key={item.sourceId} locale={locale} item={item} />)}
        </section>}
        <Assistant locale={locale} path={`/work/${slug}`} version={knowledgeVersion} destinations={destinationManifest} />
      </div>
    </div>
  </main>;
}
