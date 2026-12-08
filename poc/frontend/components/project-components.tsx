import type { Locale } from "../lib/knowledge";
import { architectureFor, evidenceFor } from "../lib/knowledge";

type Evidence = ReturnType<typeof evidenceFor>[number];
type Layer = ReturnType<typeof architectureFor>[number];

export function ProjectStatus({ locale, outcome }: { locale: Locale; outcome: string }) {
  return <section className="project-status" id="status" aria-labelledby="status-title">
    <h2 id="status-title">{locale === "ar" ? "الحالة والحدود" : "Status and limitations"}</h2>
    <p>{outcome}</p>
  </section>;
}

export function ArchitectureDiagram({ locale, layers }: { locale: Locale; layers: Layer[] }) {
  if (!layers.length) return null;
  return <figure className="architecture-diagram">
    <figcaption>{locale === "ar" ? "مكوّنات النظام" : "System architecture"}</figcaption>
    <ul>{layers.map(layer => <li key={layer.id}>{layer[locale]}</li>)}</ul>
  </figure>;
}

export function EvidenceCard({ locale, item }: { locale: Locale; item: Evidence }) {
  const ar = locale === "ar";
  return <article className="evidence-card" id={item.anchor} data-public-evidence data-source-id={item.sourceId}>
    <h3>{ar ? item.claimAr : item.claimEn}</h3>
    <p>{ar ? item.limitAr : item.limitEn}</p>
    <div className="evidence-reference">
      <a href={item.sourceUrl} rel="noreferrer">{ar ? "المصدر العام" : "Public source"}</a>
      <span>{ar ? "الإصدار" : "Version"} <bdi>{item.sourceVersion}</bdi></span>
      <span>{ar ? "تاريخ التحقق" : "Verified"} <time dateTime={item.verifiedOn}>{item.verifiedOn}</time></span>
    </div>
  </article>;
}

// Only locally bundled, publication-approved assets belong in this catalog.
// Legacy ProjectMedia paths do not confer publication approval.
const media = {
  portrait: { path: "/portfolio/portrait.webp", width: 820, height: 779 },
} as const;

export function MediaGallery({ items }: { items: { asset: keyof typeof media; alt: string }[] }) {
  if (!items.length) return null;
  return <div className="approved-media">{items.map(({ asset, alt }) => {
    const image = media[asset];
    return <figure key={asset}><img src={image.path} alt={alt} width={image.width} height={image.height} /></figure>;
  })}</div>;
}
