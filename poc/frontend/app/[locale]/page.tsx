import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, projects } from "../../lib/knowledge";

export const dynamicParams = false;
export function generateStaticParams() { return locales.map(locale => ({locale})); }
export default async function Portfolio({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  return <main lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
    <Link href={locale === "ar" ? "/en" : "/ar"}>{locale === "ar" ? "English" : "العربية"}</Link>
    <h1>{locale === "ar" ? "مشاريع عبد الرحمن أبو سالم" : "Abd Alrahman Abu Salem — Projects"}</h1>
    {projects(locale).map(project => <article key={project.id}>
      <h2><Link href={`/${locale}/work/${project.slug}`}>{project.title}</Link></h2><p>{project.summary}</p>
    </article>)}
  </main>;
}
