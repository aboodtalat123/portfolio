# Engineering case study architecture

The Next.js project route renders the approved locale and canonical slug through one case-study engine. The route uses the same publication contract as the ASP.NET Core assistant. No database migration or new private content store is required.

```mermaid
flowchart LR
  P["PostgreSQL active release"] --> B["ASP.NET Core public knowledge contract"]
  B --> S["Validated Next.js build snapshot"]
  B --> A["Contextual assistant"]
  S --> E["Server-rendered case study"]
  E --> N["Browser destination allowlist"]
  A --> N
  N --> H["Canonical section or approved evidence anchor"]
```

## Publication and runtime

- In PostgreSQL mode the release ID and digest continue to pin the assistant to the approved snapshot. The Next.js build reads the public API with its existing validator. The server resolves the case by canonical slug and renders facts, note groups and evidence cards. The assistant receives the current canonical path and version, and answers using the request's active release.
- The reference build uses the existing accepted bilingual project catalog. It remains useful without an intelligence backend. The two pilot figures are editorial projections bound to both exact published solution strings. A changed or missing solution in either language removes the diagram in both languages until a compatible projection is reviewed.
- Next.js serves static case pages independently of the backend and database. Withdrawn evidence disappears from fresh approved snapshots and assistant answers. Historical static artifacts require rebuild, replacement and cache retirement using the publication protocol.
- Browser navigation is allowlisted. Core section IDs are shared across both locales. An approved evidence source retains its exact ID and anchor. The locale link retains a rendered equivalent cross-language section or evidence fragment. Unknown slugs receive HTTP 404.

## Components

- `caseStudyFor` adapts approved data to the display model. It groups only explicitly published bilingual notes and preserves project ownership semantics.
- `CaseStudySections` derives the section rail from the sections it actually renders. It renders owner and team facts separately and omits absent optional sections.
- `CaseDiagramFigure` renders accessible diagram content and its scope. Unconnected architecture notes stay an unconnected list.
- `EvidenceCard` preserves provenance, verification date, limits and the exact citation target. The case page mounts the existing assistant with the project's path and knowledge version.

M06 can expand the other six case presentations as approved content arrives. M08 owns broader changes to intelligence, evaluation and voice. [Case content schema](CASE_STUDY_CONTENT_SCHEMA.md) · [Visualization guide](ARCHITECTURE_VISUALIZATION_GUIDE.md)
