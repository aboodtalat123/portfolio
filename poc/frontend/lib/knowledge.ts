import snapshot from "../knowledge.json";
const versioned = snapshot as typeof snapshot & {releaseId?:string; digest?:string};
export const knowledgeVersion = versioned.releaseId && versioned.digest ? `${versioned.releaseId}:${versioned.digest}` : "";
export type Locale = "en" | "ar";
export const locales = ["en", "ar"] as const;
export const isLocale = (value: string): value is Locale => value === "en" || value === "ar";
export const projects = (locale: Locale) => snapshot[locale];
export const slugs = snapshot.en.map(project => project.slug);
