import type { Locale } from "./knowledge";

export type DestinationManifest = {
  slugs: string[];
  aliases: Record<string, string>;
  evidenceAnchors: Record<string, string[]>;
  sections?: Record<string, string[]>;
};
const projectAnchors = new Set([
  "", "#overview", "#challenge", "#engineering", "#contribution", "#status", "#stack",
  "#story-title", "#stack-title", "#assistant",
]);

function projectDestination(raw: string, locale: Locale, manifest: DestinationManifest): string | null {
  if (!raw.startsWith("/work/")) return null;
  const url = new URL(raw, "https://portfolio.invalid");
  const slug = manifest.aliases[url.pathname] ?? url.pathname.slice("/work/".length);
  if (url.origin !== "https://portfolio.invalid" || !manifest.slugs.includes(slug) ||
      !["", "?lang=ar"].includes(url.search) ||
      (!projectAnchors.has(url.hash) && !manifest.evidenceAnchors[slug]?.includes(url.hash) &&
        !manifest.sections?.[slug]?.includes(url.hash))) return null;
  return `/${locale}/work/${slug}${url.hash}`;
}


export function assistantDestination(raw: string, locale: Locale, manifest: DestinationManifest): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return null;
  const url = new URL(raw, "https://portfolio.invalid");
  if (url.origin !== "https://portfolio.invalid" || !["", "?lang=ar"].includes(url.search)) return null;
  if (url.pathname === "/cv" && ["", "#experience", "#skills", "#education"].includes(url.hash))
    return `/${locale}/cv${url.hash}`;
  if (url.pathname === "/" && ["", "#work", "#about", "#lab", "#contact"].includes(url.hash))
    return `/${locale}${url.hash}`;
  return projectDestination(raw, locale, manifest);
}
