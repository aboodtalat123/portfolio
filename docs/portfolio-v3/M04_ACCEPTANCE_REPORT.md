# M04 acceptance report

M04 is isolated on `codex/portfolio-v3-m04` at the accepted M03 base `ba803ed53dd07cc9c70dce8dbb9841c4c5491a73`. Technical review is tracked in [PR #11](https://github.com/aboodtalat123/portfolio/pull/11).

| Requirement | Implementation and evidence |
| --- | --- |
| Visual identity | White and blue light theme, ink dark theme, TalatAI mark, bilingual typography, spacing and layout tokens, focus states and reduced motion. [Design system](DESIGN_SYSTEM.md) and [tokens](DESIGN_TOKENS.md). |
| Reusable components | Site shell, actions, portrait, project cards, architecture, evidence, status, approved assets, CV, contact and assistant progress and error states. [Component library](COMPONENT_LIBRARY.md). |
| Page transformation | Homepage, expertise, philosophy, engineering lab, all eight cases, technical CV and representative. The existing case-study content remains in the M04 scope. |
| Local application regression | 130 .NET tests, four snapshot tests and the Next.js production build passed. Chromium exercised all eight routes, localized profile, unchanged PDF bytes, assistant replies and allowlisted navigation through the compatibility backend. |
| Responsive accessibility | Axe and browser checks for 60 reference states. [Accessibility report](ACCESSIBILITY_REPORT.md) and [visual acceptance](VISUAL_ACCEPTANCE_REPORT.md). |
| Database-backed browser checks | CI runs the existing PostgreSQL publication and restricted role suite. A separate disposable database delivers a synthetic approved record through the backend, rebuilt frontend, exact citation anchor and backend outage check. The check also compares localized profile and skills against the release API. See the PR checks for execution results. |
| Knowledge preservation | Eight project identities and public routes retained. Published release data is read from the approved snapshot. The 17 proposed M02 claims remain pending. The compatibility projection uses existing approved editorial text. |
| Legacy SiteAware media | A standalone remediation proposal records direct URL and consumer checks, replacement scope, old artifact handling, invalidation and verification. [Legacy media proposal](LEGACY_SITEAWARE_PRIVACY_HOTFIX.md). |

The production portfolio, hosted resources and pending evidence approvals are outside this change. The local representative check exercises reference mode. Live AI providers, physical mobile devices and a dedicated screen-reader session are outside this verification. The legacy asset remains reachable on the existing production service until the separately authorized privacy hotfix is applied.
