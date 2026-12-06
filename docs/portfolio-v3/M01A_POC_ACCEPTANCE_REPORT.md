# M01-A proof acceptance

Status: ready for technical review. PR #5 was reviewed and accepted in its original scope at f03464b. This branch stacks on that accepted code while preserving both earlier branches.

- PASS: ASP.NET Core published in Release and ran separately from a production Next.js build. Next generated two locale lists and sixteen case pages from the V1 snapshot.
- PASS: Chromium compared all localized project titles and summaries with the snapshot. Contextual SiteAware questions and follow-up history returned the original source IDs through the real local backend in reference mode. A user-clicked allowlisted action opened TEBIHA.
- PASS: After stopping the backend and confirming connection refusal, a new browser loaded all public case pages. Chat returned HTTP 503 with a localized unavailable state. An oversized request returned 413 and an unrelated Origin returned 403.
- PASS: 129 .NET Release regression tests. Existing Blazor browser workflow passed at desktop, mobile and tablet after the shared rate-limit window elapsed. One earlier combined run exhausted that window; the unchanged limiter remains a deployment design consideration.
- PASS within local scope: browser assets have no provider or database configuration. Upstream routing is server-only. No live provider requests were made.

Scope boundaries: PostgreSQL schema, Supabase RLS, hosted Vercel and Render operation, ISR behavior and Owner Studio are design proposals. Voice stays on the existing application; the prototype exercises text only. Hosted release, real audio, route cutover, durable rate budgets, and legacy rollback eligibility require separate verification.

Reproduction commands are in poc/frontend/README.md. Production and the existing public routes were unchanged.
