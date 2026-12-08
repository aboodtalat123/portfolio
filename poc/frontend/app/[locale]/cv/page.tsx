import Link from "next/link";
import { notFound } from "next/navigation";
import { MediaGallery } from "../../../components/project-components";
import { isLocale, locales, profileFor, projects, skillsFor } from "../../../lib/knowledge";
import { professionalCopy } from "../../../lib/professional";

export const dynamicParams = false;
export function generateStaticParams() { return locales.map(locale => ({ locale })); }

const contributions = ["siteaware-ai", "tebiha", "dr-solution", "level-up-pos", "wesal-mabrouk"];

export default async function CV({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const profile = profileFor(locale);
  if (!profile) throw new Error("Professional profile is required");
  const t = professionalCopy(locale);
  const skills = skillsFor(locale);
  const ar = locale === "ar";
  return <main id="content" tabIndex={-1} className="shell cv-page" lang={locale} dir={ar ? "rtl" : "ltr"}>
    <header className="cv-intro">
      <div>
        <p className="cv-document-title">{t.cv}</p>
        <h1>{profile.identity}</h1>
        <p className="cv-role">{profile.profession}</p>
        <p className="cv-affiliation">{profile.founder ?? t.founder}</p>
        <p className="detail-lead">{profile.bio}</p>
        <a className="button button-primary cv-download" href="/portfolio/technical-cv.pdf" download>
          {t.download} <span lang="en" dir="ltr">PDF</span>
        </a>
      </div>
      <MediaGallery items={[{ asset: "portrait", alt: profile.identity }]} />
    </header>
    <section id="experience" className="cv-section">
      <h2>{t.contribution}</h2>
      <div><p>{profile.experience ?? t.experience}</p>
        <ul className="contribution-list">{contributions.map(slug => {
          const project = projects(locale).find(item => item.slug === slug);
          return project && <li key={project.id}>
            <Link href={`/${locale}/work/${slug}`}>{project.title} <span className="arrow-icon" aria-hidden="true" /></Link>
            <p>{project.role}</p>
          </li>;
        })}</ul>
      </div>
    </section>
    <section id="skills" className="cv-section">
      <h2>{t.expertise}</h2>
      {skills.length > 0
        ? <ul className="cv-skills">{skills.map(skill => <li key={skill} dir="auto">{skill}</li>)}</ul>
        : <dl className="cv-expertise">{t.expertiseItems.map(([title, detail]) =>
          <div key={title}><dt>{title}</dt><dd>{detail}</dd></div>)}</dl>}
    </section>
    <section id="education" className="cv-section">
      <h2>{t.education}</h2><p>{profile.education ?? t.educationText}</p>
    </section>
  </main>;
}
