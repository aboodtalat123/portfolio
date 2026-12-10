import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { caseDestinations, caseStudyFor } from "../../../../lib/case-study";
import { isLocale, knowledgeVersion, locales, projectAliases, slugs } from "../../../../lib/knowledge";
import Assistant from "../../../../components/assistant";
import { CaseStudySections } from "../../../../components/case-study-sections";

type Params = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  const paths = [...new Set([...slugs, ...Object.keys(projectAliases).map(path => path.slice(6))])];
  return locales.flatMap(locale => paths.map(slug => ({ locale, slug })));
}

export async function generateMetadata({ params }: Params) {
  const { locale, slug } = await params;
  const study = isLocale(locale) && caseStudyFor(slug, locale);
  return study ? { title: study.title, description: study.overview } : {};
}

export default async function Study({ params }: Params) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const alias = projectAliases["/work/" + slug];
  if (alias && alias !== slug) redirect(`/${locale}/work/${alias}`);
  const study = caseStudyFor(slug, locale);
  if (!study) notFound();
  const concept = study.diagrams[0];
  const flagship = slug === "siteaware-ai" || slug === "tebiha";
  const ar = locale === "ar";

  return <main id="content" tabIndex={-1} className="shell detail-page">
    <header id="overview" className="case-intro" data-case-anchor>
      <Link className="detail-back" href={`/${locale}#work`}>{ar ? "كل المشاريع" : "All projects"}</Link>
      <div className={concept ? "case-header-copy case-header-with-concept" : "case-header-copy"}>
        <div>
          <p className="case-category">{study.category}</p>
          <h1>{study.title}</h1>
          <p className="detail-lead">{study.overview}</p>
        </div>
        {concept && <div className={flagship ? "case-concept case-concept-flagship" : "case-concept"}>
          <strong>{concept.title[locale]}</strong>
          <a href="#architecture">{ar ? "استكشف المعمارية" : "Explore the architecture"}</a>
        </div>}
      </div>
    </header>
    <CaseStudySections study={study} locale={locale}
      assistant={<Assistant locale={locale} path={`/work/${slug}`} version={knowledgeVersion}
        destinations={caseDestinations} headingId="case-assistant-title" />} />
  </main>;
}
