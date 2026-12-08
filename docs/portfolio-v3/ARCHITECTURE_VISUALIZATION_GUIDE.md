# Architecture visualization guide

Use the `CaseDiagram` model and `CaseDiagramFigure` renderer for system context, application architecture, component relationships, AI pipelines, data flows, knowledge retrieval and integrations. Choose a kind that describes the published figure. The same renderer uses design tokens and an adaptable grid in both themes.

## Describe what is known

- Give the figure and every node an Arabic and English label. Add a short bilingual caption describing the figure's scope or verification limits.
- Set `sequence` only for a documented ordered flow. HTML ordered lists expose its order without relying on layout or color.
- For documented relationships, add links with explicit source, destination and bilingual relationship label. The renderer reads them as text. Keep independent architecture notes unordered.
- Describe provider names, integrations, readiness and boundaries only where approved. Keep future work in the roadmap.
- Use the same approval rules for screenshots, demos and diagrams. A screenshot path in legacy metadata alone does not authorize its use.

## Pilots

SiteAware projects authorized discovery, application mapping, hybrid retrieval and contextual guidance. TEBIHA projects structured intent, multi-provider discovery and evidence-linked ranking. These figures are conceptual walkthroughs of approved solution copy. Both languages must match their recorded source digests. Publication of revised solution text suppresses a mismatched figure automatically.

No canvas, diagram runtime or animation library is required. The semantic HTML figures reflow to one column when needed, and reading order follows document direction. CI exercises full-page scrolling and axe across languages, themes and widths. Separate screenshot artifacts contain the pilot views.
