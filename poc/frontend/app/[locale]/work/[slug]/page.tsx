import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, projects, slugs, knowledgeVersion } from "../../../../lib/knowledge";
import Assistant from "./assistant";

export const dynamicParams = false;
export function generateStaticParams() { return locales.flatMap(locale => slugs.map(slug => ({locale,slug}))); }
export default async function Study({params}: {params: Promise<{locale:string,slug:string}>}) {
  const {locale,slug} = await params;
  if (!isLocale(locale)) notFound();
  const project = projects(locale).find(item => item.slug === slug);
  if (!project) notFound();
  const ar = locale === "ar";
  return <main lang={locale} dir={ar ? "rtl" : "ltr"}>
    <nav><Link href={`/${locale}`}>{ar ? "المشاريع" : "Projects"}</Link>{" · "}
      <Link href={`/${ar ? "en" : "ar"}/work/${slug}`}>{ar ? "English" : "العربية"}</Link></nav>
    <h1>{project.title}</h1><p>{project.summary}</p><p>{project.role}</p>
    <section id="challenge"><h2>{ar ? "التحدي" : "Challenge"}</h2><p>{project.challenge}</p></section>
    <section id="engineering"><h2 id="story-title">{ar ? "الهندسة" : "Engineering"}</h2><p>{project.solution}</p></section>
    <section id="status"><h2>{ar ? "الحالة" : "Status"}</h2><p>{project.outcome}</p></section>
    <section id="stack"><h2 id="stack-title">{ar ? "التقنيات" : "Technology"}</h2><p>{project.technologies.join(" · ")}</p></section>
    <Assistant locale={locale} slug={slug} version={knowledgeVersion} />
  </main>;
}
