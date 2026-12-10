import { createHash } from "node:crypto";
import { architectureFor, destinationManifest, evidenceFor, featuresFor, projects, slugs, type Locale } from "./knowledge";
import type { DestinationManifest } from "./destination";
import { pilotDiagram } from "./case-pilots";

export type Bilingual = Record<Locale, string>;
export type DiagramKind = "context" | "application" | "components" | "pipeline" | "data-flow" | "retrieval" | "integrations";
export type DiagramNode = { id: string; label: Bilingual; detail?: Bilingual };
export type DiagramLink = { from: string; to: string; label: Bilingual };
export type CaseDiagram = {
  kind: DiagramKind;
  title: Bilingual;
  nodes: DiagramNode[];
  links?: DiagramLink[];
  sequence?: boolean;
  caption?: Bilingual;
};

type PublicEvidence = ReturnType<typeof evidenceFor>[number];
type Note = ReturnType<typeof featuresFor>[number];
export type CaseMedia = { src: string; alt: Bilingual; width: number; height: number };
export type CaseStudy = {
  projectId: string;
  slug: string;
  title: string;
  category: string;
  overview: string;
  problem: string;
  audience: Note[];
  solution: string;
  ownerContribution: string;
  teamContribution: Note[];
  diagrams: CaseDiagram[];
  capabilities: Note[];
  decisions: Note[];
  technologies: string[];
  testing: Note[];
  evidence: PublicEvidence[];
  media: CaseMedia[];
  demonstration?: string;
  readiness: string;
  limitations: Note[];
  roadmap: Note[];
};

// Only individually reviewed files in the Next public directory may be added here.
const caseAssets: Readonly<Record<string, CaseMedia>> = Object.freeze({});

function publicDemo(raw: string | null): string | undefined {
  if (!raw) return;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash && !url.port &&
      url.hostname.includes(".") && !/^[0-9.]+$/.test(url.hostname) &&
      !/(^|\.)(local|localhost|internal|test|invalid)$/.test(url.hostname))
      return url.href;
  } catch {}
}

export function caseStudyFor(slug: string, locale: Locale): CaseStudy | undefined {
  const project = projects(locale).find(item => item.slug === slug);
  if (!project) return;

  const features = featuresFor(slug);
  const groups = ["audience", "team", "decision", "test", "limit", "roadmap"] as const;
  const prefix = (group: typeof groups[number]) => `case-${group}-`;
  const notes = (group: typeof groups[number]) => features.filter(note => note.id.startsWith(prefix(group)));
  const architecture = slug === "fairaid-gaza" ? [] : architectureFor(slug);
  const diagrams: CaseDiagram[] = [];
  const approvedSolutions = (["en", "ar"] as const).map(language =>
    projects(language).find(item => item.slug === slug)?.solution ?? "");
  const pilot = pilotDiagram(slug, approvedSolutions.map(text => createHash("sha256").update(text).digest("hex")));
  if (pilot) diagrams.push(pilot);
  if (architecture.length) diagrams.push({
    kind: "application",
    title: { en: "Published architecture notes", ar: "ملاحظات معمارية منشورة" },
    nodes: architecture.map(note => ({ id: note.id, label: note })),
  });

  return {
    projectId: project.id, slug, title: project.title, category: project.category,
    overview: project.summary, problem: project.challenge, audience: notes("audience"),
    solution: project.solution, ownerContribution: project.role, teamContribution: notes("team"),
    diagrams, capabilities: features.filter(note => !groups.some(group => note.id.startsWith(prefix(group)))),
    decisions: notes("decision"), technologies: project.technologies, testing: notes("test"),
    evidence: evidenceFor(slug), media: project.media.flatMap(asset => {
      const approved = caseAssets[asset.path];
      return approved ? [approved] : [];
    }),
    demonstration: publicDemo(project.previewUrl), readiness: project.outcome,
    limitations: notes("limit"), roadmap: notes("roadmap"),
  };
}

export const caseDestinations: DestinationManifest = {
  ...destinationManifest,
  sections: Object.fromEntries(slugs.map(slug => {
    const study = caseStudyFor(slug, "en");
    return [slug, study ? [
      ...(study.diagrams.length ? ["#architecture"] : []),
      ...(study.capabilities.length ? ["#capabilities"] : []),
      ...(study.decisions.length ? ["#decisions"] : []),
      ...(study.testing.length ? ["#verification"] : []),
      ...(study.limitations.length ? ["#limitations"] : []),
      ...(study.roadmap.length ? ["#roadmap"] : []),
      ...(study.evidence.length ? ["#evidence"] : []),
    ] : []];
  })),
};
