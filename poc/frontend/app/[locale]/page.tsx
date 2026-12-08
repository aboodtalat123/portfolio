import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { caseDestinations } from "../../lib/case-study";
import { isLocale, knowledgeVersion, locales, profileFor, projects, skillsFor, type Locale } from "../../lib/knowledge";
import { contact, featuredSlugs, labSlugs, professionalCopy } from "../../lib/professional";
import { ActionLink, ArrowIcon } from "../../components/portfolio-shell";
import Assistant from "../../components/assistant";

export const dynamicParams = false;
export function generateStaticParams() { return locales.map(locale => ({locale})); }

type Project = ReturnType<typeof projects>[number];

function ProjectCard({project, locale}: {project: Project; locale: Locale}) {
  return <article className="project-card">
    <h3><Link href={`/${locale}/work/${project.slug}`}>{project.title}<ArrowIcon /></Link></h3>
    <p>{project.summary}</p><p className="project-role">{project.role}</p>
  </article>;
}

function Flagship({project, locale}: {project: Project; locale: Locale}) {
  const t = professionalCopy(locale);
  const ar = locale === "ar";
  const steps = ar ? ["ملاحظة ضمن الصلاحيات", "معرفة التطبيق", "إرشاد سياقي"] :
    ["Authorized observation", "Application knowledge", "Contextual guidance"];
  return <article className="flagship-band">
    <div className="flagship-copy">
      <p className="section-kicker">{t.flagship}</p><h2 id="flagship-title">{project.title}</h2>
      <p>{project.summary}</p><p className="flagship-role">{project.role}</p>
      <ActionLink href={`/${locale}/work/${project.slug}`} primary>{t.caseStudy}<ArrowIcon /></ActionLink>
    </div>
    <figure className="flagship-diagram">
      <figcaption>{ar ? "نظرة على النظام" : "System overview"}</figcaption>
      <ol>{steps.map(step => <li key={step}><span aria-hidden="true" />{step}</li>)}</ol>
    </figure>
  </article>;
}

export default async function Portfolio({params}: {params: Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = professionalCopy(locale);
  const profile = profileFor(locale);
  const allProjects = projects(locale);
  const bySlug = new Map(allProjects.map(project => [project.slug, project]));
  const flagship = bySlug.get("siteaware-ai");
  if (!profile || !flagship) throw new Error("Professional profile and flagship are required");
  const featured = [...featuredSlugs, ...allProjects.map(item => item.slug)
    .filter(slug => slug !== flagship.slug && !featuredSlugs.includes(slug) && !labSlugs.includes(slug))];
  const approvedSkills = skillsFor(locale);

  return <main className="shell editorial-home" id="content" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} tabIndex={-1}>
    <div className="professional-hero">
      <div className="hero-copy">
        <p className="profile-affiliation">{profile.founder ?? t.founder}</p>
        <h1>{profile.identity}</h1>
        <p className="profile-role">{profile.profession}</p>
        <p className="profile-intro">{profile.bio}</p>
        <div className="actions"><ActionLink href="#work" primary>{t.work}<ArrowIcon /></ActionLink>
          <ActionLink href="#representative">{t.ask}</ActionLink></div>
      </div>
      <figure className="hero-portrait">
        <Image src="/portfolio/portrait.webp" alt={profile.identity} width={820} height={779} preload unoptimized />
      </figure>
    </div>

    <section className="editorial-section split-section" id="about" aria-labelledby="about-title">
      <h2 id="about-title">{t.about}</h2>
      <div><h3>{t.aboutTitle}</h3><p>{profile.experience ?? t.experience}</p>
        <Link className="text-link" href={`/${locale}/cv`}>{t.cv}<ArrowIcon /></Link></div>
    </section>

    <section id="work" className="flagship-section" aria-labelledby="flagship-title"><Flagship project={flagship} locale={locale} /></section>

    <section className="editorial-section" aria-labelledby="featured-title">
      <h2 id="featured-title">{t.featured}</h2>
      <div className="project-grid">{featured.map(slug => {
        const project = bySlug.get(slug);
        return project && <ProjectCard key={project.id} project={project} locale={locale} />;
      })}</div>
    </section>

    <section className="editorial-section expertise-section" aria-labelledby="expertise-title">
      <h2 id="expertise-title">{t.expertise}</h2>
      <dl>{t.expertiseItems.map(([title, detail]) => <div key={title}><dt>{title}</dt><dd>{detail}</dd></div>)}</dl>
      {approvedSkills.length > 0 && <div className="knowledge-skills">
        <h3>{locale === "ar" ? "تقنيات وأدوات" : "Technologies and tools"}</h3>
        <ul>{approvedSkills.map(skill => <li key={skill}>{skill}</li>)}</ul>
      </div>}
    </section>

    <section className="editorial-section" id="lab" aria-labelledby="lab-title">
      <h2 id="lab-title">{t.lab}</h2>
      <div className="project-grid">{labSlugs.map(slug => {
        const project = bySlug.get(slug);
        return project && <ProjectCard key={project.id} project={project} locale={locale} />;
      })}</div>
    </section>

    <section className="editorial-section split-section philosophy" aria-labelledby="philosophy-title">
      <h2 id="philosophy-title">{t.philosophy}</h2><p>{t.principle}</p>
    </section>

    <section className="editorial-section representative" id="representative" aria-labelledby="representative-title">
      <div><h2 id="representative-title">{t.representative}</h2><p>{t.assistantIntro}</p></div>
      <Assistant locale={locale} path="/" version={knowledgeVersion} destinations={caseDestinations} headingId="representative-title" />
    </section>

    <section className="editorial-section split-section" id="contact" aria-labelledby="contact-title">
      <h2 id="contact-title">{t.collaborate}</h2>
      <div><p>{t.collaboration}</p><div className="actions">
        <ActionLink href={contact.email} primary>{t.email}</ActionLink><ActionLink href={contact.linkedin}>LinkedIn<ArrowIcon /></ActionLink>
      </div></div>
    </section>
  </main>;
}
