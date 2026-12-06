import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, profileFor, projects } from "../../../lib/knowledge";
import { professionalCopy } from "../../../lib/professional";

export const dynamicParams = false;
export function generateStaticParams() { return locales.map(locale => ({locale})); }

export default async function CV({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const profile = profileFor(locale);
  const t = professionalCopy(locale);
  if (!profile) throw new Error("Professional profile is required");
  return <main>
    <nav><Link href={`/${locale}`}>TalatAI</Link>{" · "}<Link href={`/${locale === "ar" ? "en" : "ar"}/cv`}>{t.language}</Link></nav>
    <h1>{profile.identity}</h1>
    <p>{profile.profession} · {t.founder}</p><p>{profile.bio}</p>
    <a href="/portfolio/technical-cv.pdf" download>{t.download}</a>
    <section id="experience"><h2>{t.contribution}</h2><p>{t.experience}</p>
      <ul>{projects(locale).filter(item => ["siteaware-ai","tebiha","dr-solution","level-up-pos","wesal-mabrouk"].includes(item.slug))
        .map(item => <li key={item.id}><Link href={`/${locale}/work/${item.slug}`}>{item.title}</Link> · {item.role}</li>)}</ul></section>
    <section id="skills"><h2>{t.expertise}</h2><ul>{t.expertiseItems.map(([title, detail]) => <li key={title}>{title}. {detail}</li>)}</ul></section>
    <section id="education"><h2>{t.education}</h2><p>{t.educationText}</p></section>
  </main>;
}
