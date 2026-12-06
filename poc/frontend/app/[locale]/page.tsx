import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, projects, profileFor, skills } from "../../lib/knowledge";

export const dynamicParams = false;
export function generateStaticParams() { return locales.map(locale => ({locale})); }
export default async function Portfolio({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const profile = profileFor(locale);
  return <main lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
    <Link href={locale === "ar" ? "/en" : "/ar"}>{locale === "ar" ? "English" : "العربية"}</Link>
    <h1>{locale === "ar" ? "مشاريع عبد الرحمن أبو سالم" : "Abd Alrahman Abu Salem — Projects"}</h1>
    {profile && <section><h2>{profile.identity}</h2><p>{profile.profession}</p><p>{profile.bio}</p>
      <ul>{skills.map((item, index) => <li key={index}>{item[locale]}</li>)}</ul></section>}
    {projects(locale).map(project => <article key={project.id}>
      <h2><Link href={`/${locale}/work/${project.slug}`}>{project.title}</Link></h2><p>{project.summary}</p>
    </article>)}
  </main>;
}
