# M03 acceptance report

M02 was technically accepted at b3f6234 as evidence discovery only. M03 introduces a bilingual Next.js homepage and localized CV with the accepted profile, project roles, portrait and CV binary. The knowledge snapshot project arrays remain identical to the M02 baseline. The shared assistant stays on the versioned ASP.NET Core route. No PostgreSQL schema or publication policy changed.

| Check | Evidence |
| --- | --- |
| Homepage and localization | PASS in release-mode Chromium at English 1440 px and Arabic 390 and 320 px. Checked document direction, keyboard skip link, viewport width, portrait load and nine editorial areas. |
| Portfolio routes | PASS for all eight project links and routes in both languages. |
| CV and identity | PASS for both localized CV pages, interface profile copy parity with the API, and byte-identical PDF. |
| Assistant | PASS for both localized identity replies with profile citation and CV navigation using the local reference backend. No live provider call. |
| Existing compatibility | 130 .NET Release tests and three Next snapshot tests passed. Existing Chromium Blazor desktop, mobile and tablet suite passed. |
| PostgreSQL and CI | Local fresh rerun was blocked by WSL initialization errors. Credential-free GitHub workflow includes the PostgreSQL 16 migration and non-owner publication suite. Consult PR checks for the independent run. |
| Pending evidence and media | 17 owner-local records remain pending. The proposed diagram contains no customer captures. No new evidence or sensitive asset enters runtime. |

The actual production legacy composite remained directly reachable during a read-only hash probe. Production removal and cache invalidation require separate approval. The M03 Next preview excludes it. No hosted staging service, deployment, database mutation or merge was performed. Full design system, voice migration and hosted parity remain later work.
