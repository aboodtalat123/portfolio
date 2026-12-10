# M05 acceptance report

M05 is isolated on `codex/portfolio-v3-m05` at the accepted M04 commit `a5428562b25d217c5041bf48c73bbe25f6158cf9`. Production remains under the existing release. [Technical review, PR #12](https://github.com/aboodtalat123/portfolio/pull/12)

| Requirement | Review evidence |
| --- | --- |
| Case template | One typed bilingual projection renders all eight stable project identities. The case rail exposes only present sections. Owner contribution, team contribution, readiness and verification have separate rendering rules. [Architecture](CASE_STUDY_ARCHITECTURE.md) · [Content schema](CASE_STUDY_CONTENT_SCHEMA.md) |
| Pilots | SiteAware and TEBIHA render diagrams derived from both approved solution strings. Full-page previews are captured with the browser matrix. [SiteAware preview](SITEAWARE_CASE_STUDY_PREVIEW.md) · [TEBIHA preview](TEBIHA_CASE_STUDY_PREVIEW.md) |
| Diagrams | Bilingual nodes, captions, optional explicit relationships and list-based sequences use the M04 tokens. Node tests cover both diagram variants and suppress stale projections when either approved translation changes. [Visualization guide](ARCHITECTURE_VISUALIZATION_GUIDE.md) |
| Assistant | Project context, attributed contributions, approved architecture notes, exact section navigation and evidence card citations use the existing versioned assistant. Scope restrictions remain active. Tests exercise reference-mode answers, unsupported evidence questions and exact URLs. |
| Knowledge | The active PostgreSQL release, role isolation, digest, aliases, evidence anchors and withdrawal contract are reused. The published fact store and the 17 pending M02 records remain outside the new work. |
| Browser | CI checks every route in Arabic and English, light and dark, and phone/tablet/desktop widths. It walks the case page, checks the section rail, uses keyboard and axe, switches language with the section or evidence anchor, and verifies unknown slugs return 404. |
| PostgreSQL | CI applies the existing migrations and checks non-owner publication, synthetic evidence, exact citations, release mismatch after withdrawal, database outage and backend outage. Stale static artifacts require independent retirement. |
| Visual review | The `m05-case-study-browser-evidence` artifact contains full-page pilot screenshots and linked HTML/JSON reports. Reference and synthetic publication screenshots are labeled separately. |
| Legacy media | Read-only production checks and a separate release-based verification plan cover origin, seeded data, derivatives, caches, old artifacts and rollback. [Independent hotfix plan](M05_LEGACY_MEDIA_HOTFIX_PLAN.md) |

See the pull request's checks for the run matching the submitted commit. Browser coverage is Chromium-based. Physical devices, dedicated assistive-technology sessions, live AI/speech and hosted performance are outside this milestone. The synthetic publication contains no real pending evidence. M06 can expand the remaining cases after review.
