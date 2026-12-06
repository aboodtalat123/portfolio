import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, knowledgeVersion, locales, profileFor, projects } from "../../lib/knowledge";
import { contact, featuredSlugs, labSlugs, professionalCopy } from "../../lib/professional";
import Assistant from "../../components/assistant";

export const dynamicParams = false;
export function generateStaticParams() { return locales.map(locale => ({locale})); }

export default async function Portfolio({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = professionalCopy(locale);
  const profile = profileFor(locale);
  const bySlug = new Map(projects(locale).map(project => [project.slug, project]));
  const flagship = bySlug.get("siteaware-ai");
  if (!profile || !flagship) throw new Error("Professional profile and flagship are required");
  const caseUrl = (slug:string) => `/${locale}/work/${slug}`;
  return <>
    <a className="skip-link" href="#content">{t.skip}</a>
    <header className="portfolio-header">
      <Link className="wordmark" href={`/${locale}`}>Talat<span>AI</span></Link>
      <nav aria-label={locale === "ar" ? "التنقل الرئيسي" : "Primary navigation"}>
        <a href="#about">{t.about}</a><a href="#work">{t.work}</a>
        <Link href={`/${locale}/cv`}>{t.cv}</Link><a href="#contact">{t.contact}</a>
        <Link className="locale-link" href={locale === "ar" ? "/en" : "/ar"} lang={locale === "ar" ? "en" : "ar"}>{t.language}</Link>
      </nav>
    </header>
    <main className="editorial-home" id="content" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} tabIndex={-1}>
      <div className="professional-hero">
        <div className="hero-copy">
          <p className="profile-affiliation">{t.founder}</p>
          <h1>{profile.identity}</h1>
          <p className="profile-role">{profile.profession}</p>
          <p className="profile-intro">{profile.bio}</p>
          <div className="portfolio-actions"><a className="portfolio-primary" href="#work">{t.work}</a><a href="#representative">{t.ask}</a></div>
        </div>
        <figure className="hero-portrait">
          <Image src="/portfolio/portrait.webp" alt={profile.identity} width={820} height={779} preload unoptimized />
        </figure>
      </div>

      <section className="editorial-section split-section" id="about" aria-labelledby="about-title">
        <h2 id="about-title">{t.about}</h2>
        <div><h3>{t.aboutTitle}</h3><p>{t.experience}</p><Link href={`/${locale}/cv`}>{t.cv}</Link></div>
      </section>

      <section id="work" aria-labelledby="flagship-title">
      <article className="flagship-band">
        <div><p className="flagship-label">{t.flagship}</p><h2 id="flagship-title">{flagship.title}</h2></div>
        <div><p>{flagship.summary}</p><p className="flagship-role">{flagship.role}</p>
        <Link className="portfolio-primary" href={caseUrl(flagship.slug)}>{t.caseStudy}</Link></div>
      </article>
      </section>

      <section className="editorial-section" aria-labelledby="featured-title">
        <h2 id="featured-title">{t.featured}</h2>
        <div className="project-list">{[...featuredSlugs, ...projects(locale).map(item => item.slug).filter(slug => slug !== "siteaware-ai" && !featuredSlugs.includes(slug) && !labSlugs.includes(slug))].map(slug => {
          const item = bySlug.get(slug);
          return item && <article key={item.id}><h3><Link href={caseUrl(slug)}>{item.title}</Link></h3><div><p>{item.summary}</p><p className="project-role">{item.role}</p></div></article>;
        })}</div>
      </section>

      <section className="editorial-section expertise-section" aria-labelledby="expertise-title">
        <h2 id="expertise-title">{t.expertise}</h2>
        <dl>{t.expertiseItems.map(([title, detail]) => <div key={title}><dt>{title}</dt><dd>{detail}</dd></div>)}</dl>
      </section>

      <section className="editorial-section" id="lab" aria-labelledby="lab-title">
        <h2 id="lab-title">{t.lab}</h2>
        <div className="project-list">{labSlugs.map(slug => {
          const item = bySlug.get(slug);
          return item && <article key={item.id}><h3><Link href={caseUrl(slug)}>{item.title}</Link></h3><p>{item.summary}</p></article>;
        })}</div>
      </section>

      <section className="editorial-section split-section philosophy" aria-labelledby="philosophy-title">
        <h2 id="philosophy-title">{t.philosophy}</h2><p>{t.principle}</p>
      </section>

      <section className="editorial-section representative" id="representative" aria-labelledby="representative-title">
        <h2 id="representative-title">{t.representative}</h2><p>{t.assistantIntro}</p>
        <Assistant locale={locale} path="/" version={knowledgeVersion} headingId="representative-title" />
      </section>

      <section className="editorial-section split-section" id="contact" aria-labelledby="contact-title">
        <h2 id="contact-title">{t.collaborate}</h2><div><p>{t.collaboration}</p>
        <div className="portfolio-actions"><a className="portfolio-primary" href={contact.email}>{t.email}</a><a href={contact.linkedin}>LinkedIn</a></div></div>
      </section>
    </main>
  </>;
}
