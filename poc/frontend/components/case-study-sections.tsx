import type { ReactNode } from "react";
import type { Locale } from "../lib/knowledge";
import type { CaseStudy } from "../lib/case-study";
import { ArrowIcon } from "./portfolio-shell";
import { CaseDiagramFigure } from "./case-diagram";
import { EvidenceCard } from "./project-components";

const copy = {
  en: {
    navigation: "Case study sections", overview: "Overview", challenge: "Problem and users",
    engineering: "Engineering approach", architecture: "System architecture", capabilities: "Capabilities",
    contribution: "Contribution", owner: "My role", team: "Team contribution", decisions: "Engineering decisions",
    stack: "Technology stack", verification: "Testing and evaluation", evidence: "Published evidence",
    status: "Readiness and limitations", limitations: "Known limitations", media: "Media",
    demo: "Open public demonstration", roadmap: "Roadmap", assistant: "Ask about this project",
  },
  ar: {
    navigation: "أقسام دراسة الحالة", overview: "نظرة عامة", challenge: "المشكلة والمستخدمون",
    engineering: "الحل الهندسي", architecture: "معمارية النظام", capabilities: "الوظائف",
    contribution: "المساهمات", owner: "دوري في المشروع", team: "مساهمات الفريق", decisions: "القرارات الهندسية",
    stack: "التقنيات المستخدمة", verification: "الاختبار والتقييم", evidence: "الأدلة المنشورة",
    status: "الجاهزية والحدود", limitations: "القيود المعروفة", media: "الوسائط",
    demo: "افتح العرض العام", roadmap: "خريطة الطريق", assistant: "اسأل عن هذا المشروع",
  },
};

type Note = CaseStudy["capabilities"][number];
function Notes({ notes, locale }: { notes: Note[]; locale: Locale }) {
  return notes.length > 0 && <ul className="case-notes">{notes.map(note =>
    <li key={note.id}>{note[locale]}</li>)}</ul>;
}

type Section = { id: string; title: string; content: ReactNode; headingId?: string };

export function CaseStudySections({ study, locale, assistant }: { study: CaseStudy; locale: Locale; assistant: ReactNode }) {
  const t = copy[locale];
  const sections: Section[] = [
    { id: "challenge", title: t.challenge, content: <><p>{study.problem}</p><Notes notes={study.audience} locale={locale} /></> },
    { id: "engineering", title: t.engineering, headingId: "story-title", content: <p>{study.solution}</p> },
    ...(study.diagrams.length ? [{
      id: "architecture", title: t.architecture,
      content: study.diagrams.map(diagram => <CaseDiagramFigure key={diagram.kind} diagram={diagram} locale={locale} />),
    }] : []),
    ...(study.capabilities.length ? [{ id: "capabilities", title: t.capabilities, content: <Notes notes={study.capabilities} locale={locale} /> }] : []),
    { id: "contribution", title: t.contribution, content: <div className="contribution-block">
      <dl><dt>{t.owner}</dt><dd>{study.ownerContribution}</dd></dl>
      {study.teamContribution.length > 0 && <><h3>{t.team}</h3><Notes notes={study.teamContribution} locale={locale} /></>}
    </div> },
    ...(study.decisions.length ? [{ id: "decisions", title: t.decisions, content: <Notes notes={study.decisions} locale={locale} /> }] : []),
    { id: "stack", title: t.stack, headingId: "stack-title", content: <ul className="technology-list">
      {study.technologies.map(name => <li key={name}><bdi>{name}</bdi></li>)}
    </ul> },
    ...(study.testing.length ? [{ id: "verification", title: t.verification, content: <Notes notes={study.testing} locale={locale} /> }] : []),
    ...(study.evidence.length ? [{
      id: "evidence", title: t.evidence,
      content: study.evidence.map(item => <EvidenceCard key={item.sourceId} locale={locale} item={item} />),
    }] : []),
    { id: "status", title: t.status, headingId: "status-title", content: <>
      <p>{study.readiness}</p>
      {study.demonstration && <a className="text-link" href={study.demonstration} rel="noreferrer">{t.demo}<ArrowIcon /></a>}
    </> },
    ...(study.limitations.length ? [{ id: "limitations", title: t.limitations, content: <Notes notes={study.limitations} locale={locale} /> }] : []),
    ...(study.media.length ? [{
      id: "media", title: t.media, content: <div className="approved-media case-gallery">
        {study.media.map(item => <figure key={item.src}>
          <img src={item.src} width={item.width} height={item.height} alt={item.alt[locale]} loading="lazy" />
        </figure>)}
      </div>,
    }] : []),
    ...(study.roadmap.length ? [{ id: "roadmap", title: t.roadmap, content: <Notes notes={study.roadmap} locale={locale} /> }] : []),
    { id: "assistant", title: t.assistant, headingId: "case-assistant-title", content: assistant },
  ];

  return <div className="case-layout">
    <nav className="case-contents" aria-label={t.navigation}>
      <a href="#overview">{t.overview}</a>
      {sections.map(section => <a key={section.id} href={`#${section.id}`}>{section.title}</a>)}
    </nav>
    <div className="case-body">
      {sections.map(({ id, title, content, headingId }) => (
        <section id={id} key={id} className={id === "status" ? "project-status" : "reading-section"} data-case-anchor>
          <h2 id={headingId}>{title}</h2>
          {content}
        </section>
      ))}
    </div>
  </div>;
}
