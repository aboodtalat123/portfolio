# Staging configuration guide

No hosted deployment or infrastructure creation is part of M03. The examples in ops/staging are configuration names for an approved non-production environment. They contain no credentials. GitHub workflow portfolio-regression.yml uses read-only repository permissions, public dependencies, disposable PostgreSQL and a reference-mode assistant. PostgreSQL trust authentication is confined to the runner container. The workflow has no deployment job, production token or provider call.

| Area | Staging setup and proof |
| --- | --- |
| Vercel preview | Use poc/frontend as root. Build with npm ci, snapshot validation and npm run build. Configure INTELLIGENCE_ORIGIN and PORTFOLIO_FRONTEND_ORIGIN as exact server origins. Use ASSISTANT_SERVICE_SECRET only on the server. Publish a versioned snapshot only after approval. |
| Render intelligence | Create a separate approved service from the repository Dockerfile. Use a staging database connection with verified TLS and a scoped reader. Set Knowledge__AssistantServiceSecret to the same staging hop secret. Confirm readiness, trusted-origin behavior, visitor quotas and privacy-safe logs. |
| Supabase | Rehearse migrations 001–005 locally first. Apply to a distinct staging project only when authorized. Keep private and delivery schemas off Data API exposure. Provision separate login roles and verify ownership, restrictions, rollback and TLS. |
| Independent rollback | Rehearse switching frontend build, backend deploy and compatible release pointer separately. Check active release ID and digest at each step. Restrict stale deployment URLs and evict caches when evidence is withdrawn. |
| Live model and voice | Separate review and approved budget. Measure latency, bilingual response quality, audio interruption and reconnect. Keep existing voice path available until parity is proven. |

Review all gates and service costs in HOSTED_STAGING_READINESS_PLAN.md. Retain the production site and current release. Run the regression workflow as a non-deploying gate. Resolve hosted proxy, durable provider budgeting and release authorization before a cutover.
