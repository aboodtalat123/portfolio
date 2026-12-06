import { evidenceFor, projectAliases, slugs, type Locale } from "./knowledge";
const projectAnchors = new Set(["", "#challenge", "#engineering", "#status", "#stack", "#story-title", "#stack-title"]);

export function projectDestination(raw: string, locale: Locale): string | null {
  if (!raw.startsWith("/work/")) return null;
  const url = new URL(raw, "https://portfolio.invalid");
  const slug = projectAliases[url.pathname] ?? url.pathname.slice("/work/".length);
  if (url.origin !== "https://portfolio.invalid" || !slugs.includes(slug) ||
      !["", "?lang=ar"].includes(url.search) || (!projectAnchors.has(url.hash) && !evidenceFor(slug).some(item => "#" + item.anchor === url.hash))) return null;
  return `/${locale}/work/${slug}${url.hash}`;
}
