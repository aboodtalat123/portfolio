import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale, locales, projects, slugs, knowledgeVersion, evidenceFor, featuresFor, architectureFor, projectAliases } from "../../../../lib/knowledge";
import Assistant from "../../../../components/assistant";

export const dynamicParams = false;
export function generateStaticParams() { return locales.flatMap(locale => [...new Set([...slugs, ...Object.keys(projectAliases).map(path => path.slice(6))])].map(slug => ({locale,slug}))); }
export default async function Study({params}: {params: Promise<{locale:string,slug:string}>}) {
  const {locale,slug} = await params;
  if (!isLocale(locale)) notFound();
  const alias = projectAliases["/work/" + slug];
  if (alias && alias !== slug) redirect(`/${locale}/work/${alias}`);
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
    {featuresFor(slug).length > 0 && <section><h2>{ar ? "الميزات" : "Features"}</h2>
      <ul>{featuresFor(slug).map(item => <li key={item.id}>{ar ? item.ar : item.en}</li>)}</ul></section>}
    {architectureFor(slug).length > 0 && <section><h2>{ar ? "المعمارية" : "Architecture"}</h2>
      <ul>{architectureFor(slug).map(item => <li key={item.id}>{ar ? item.ar : item.en}</li>)}</ul></section>}
    {evidenceFor(slug).map(item => <section key={item.sourceId} id={item.anchor} data-public-evidence>
      <h2>{ar ? "دليل متحقق" : "Verified evidence"}</h2>
      <p>{ar ? item.claimAr : item.claimEn}</p><p>{ar ? item.limitAr : item.limitEn}</p>
      <a href={item.sourceUrl} rel="noreferrer">{ar ? "المصدر العام" : "Public source"}</a>
      {" · "}{item.sourceVersion}{" · "}<time dateTime={item.verifiedOn}>{item.verifiedOn}</time>
    </section>)}
    <Assistant locale={locale} path={`/work/${slug}`} version={knowledgeVersion} />
  </main>;
}
