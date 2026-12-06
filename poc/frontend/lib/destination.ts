import { slugs, type Locale } from "./knowledge";
const projectAnchors = new Set(["", "#challenge", "#engineering", "#status", "#stack", "#story-title", "#stack-title"]);

export function projectDestination(raw: string, locale: Locale): string | null {
  if (!raw.startsWith("/work/")) return null;
  const url = new URL(raw, "https://portfolio.invalid");
  const slug = url.pathname.slice("/work/".length);
  if (url.origin !== "https://portfolio.invalid" || !slugs.includes(slug) ||
      !["", "?lang=ar"].includes(url.search) || !projectAnchors.has(url.hash)) return null;
  return `/${locale}${url.pathname}${url.hash}`;
}
