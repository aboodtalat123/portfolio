import snapshot from "../knowledge.json";
import type { DestinationManifest } from "./destination";
type Evidence = {projectId:string; projectSlug:string; sourceId:string; anchor:string;
  claimEn:string; claimAr:string; limitEn:string; limitAr:string; sourceUrl:string; sourceVersion:string; verifiedOn:string};
type Note = {projectSlug:string; id:string; en:string; ar:string};
type Profile = {
  identity: string;
  profession: string;
  bio: string;
  founder?: string;
  experience?: string;
  education?: string;
};
const versioned = snapshot as typeof snapshot & {
  releaseId?:string; digest?:string; evidence?:Evidence[]; features?:Note[]; architecture?:Note[];
  aliases?:Record<string,string>;
  profile: Record<Locale, Profile>;
  skills?:{en:string;ar:string}[];
};
export const evidenceFor = (slug:string) => (versioned.evidence ?? []).filter(item => item.projectSlug === slug);
export const featuresFor = (slug:string) => (versioned.features ?? []).filter(item => item.projectSlug === slug);
export const architectureFor = (slug:string) => (versioned.architecture ?? []).filter(item => item.projectSlug === slug);
export const profileFor = (locale:Locale): Profile => versioned.profile[locale];
export const skillsFor = (locale:Locale) => (versioned.skills ?? []).map(item => item[locale]);
export const projectAliases = versioned.aliases ?? {};
export const knowledgeVersion = versioned.releaseId && versioned.digest ? `${versioned.releaseId}:${versioned.digest}` : "";
export type Locale = "en" | "ar";
export const locales = ["en", "ar"] as const;
export const isLocale = (value: string): value is Locale => value === "en" || value === "ar";
export const projects = (locale: Locale) => snapshot[locale];
export const slugs = snapshot.en.map(project => project.slug);

export const destinationManifest: DestinationManifest = {
  slugs,
  aliases: projectAliases,
  evidenceAnchors: Object.fromEntries(slugs.flatMap(slug => {
    const anchors = evidenceFor(slug).map(item => "#" + item.anchor);
    return anchors.length ? [[slug, anchors]] : [];
  })),
};
