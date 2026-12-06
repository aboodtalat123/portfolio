# Hosted staging readiness plan

Status: planning only. Keep the live Render site and stacked review branches in place. Obtain owner approval for an isolated staging footprint, spend ceiling, provider request limits, and staging owners before provisioning or deploying.

| Resource | Required input | Planning reference |
| --- | --- | --- |
| Vercel preview | Non-production project, approved branch, server-side backend origin, exact frontend origin and proxy service secret | Check Hobby eligibility and caps. Published Pro starting reference is $20/month. [Vercel pricing](https://vercel.com/pricing) |
| Render intelligence | Separate service with reviewed SHA and health policy, trusted proxy configuration, visitor quota and shared provider budget | Free can idle and cold-start. Starter compute is listed at $7/month. [Render pricing](https://render.com/pricing) · [Free service limits](https://render.com/docs/free) |
| Supabase PostgreSQL | Separate staging database, managed role rehearsal, TLS and restore credentials | Free is limited and can pause. A single database-only Pro project is listed from $25/month. [Supabase database costs](https://supabase.com/kb/faqs/platform/database-only-cost) |
| GitHub Actions | Owner approval to enable repository workflow; standard runner and protected environments | Standard hosted runs in public repos are free under current billing rules. [GitHub Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage) |

Illustrative single-seat paid baseline is $52/month across the three listed resources, before tax, traffic, extra resources, provider/speech usage and domains. Free staging is conditional on eligibility and resource limits. Live model and speech providers require separate account entitlement, quota and a bounded test budget. Never adopt a paid plan or anti-idle traffic without approval.

## Release sequence

1. Approve exact stacked commit lineage, CI definition and credential-free test gates. CI should build .NET and Next from lockfiles, start disposable PostgreSQL, run manifest and publication races, non-owner isolation, evidence delivery, static outage and Blazor tests. Use synthetic records only. Use least-privilege token permissions and no production secrets on pull request workflows.
2. Rehearse all migrations against disposable PostgreSQL first, then against the separately approved Supabase staging instance with TLS verification. Keep authoring/delivery schemas off the Data API and verify actual managed-role rights. Separate migration administrator, non-login owner, editor, reviewer, publisher and reader credentials. Deny anonymous and ungranted sessions. Require explicit restore rehearsal and release compatibility check.
3. Deploy the staging Render candidate independently. Validate per-visitor quota, durable provider budget, BFF authentication, trusted forwarding, timeouts and fail-closed version pinning. Configure provider and PostgreSQL credentials on Render only. Configure the upstream proxy secret on both servers; do not use client-exposed variables. Test logs for secret and prompt redaction.
4. Build a private preview from an approved staging snapshot. Pin the release ID and digest, and verify Arabic/English routes, CV/pitch compatibility, guide, citations, stale-version behavior and independent backend/database shutdown. Compare LCP, first response, completion, error and cold-start metrics with explicit conditions.
5. With a separately approved small budget, run bilingual and Palestinian dialogue, safe navigation, speech latency, interruption, disconnect/reconnect and the text fallback on actual devices. Record fixture, provider and hearing evaluation scopes separately. Keep the production Blazor voice path available until parity is demonstrated.
6. Restore in the reverse order as needed. Roll back frontend artifact, backend deploy and compatible database pointer independently. Verify the release ID and rendered state after each move. For a withdrawal, invalidate old CDN paths and payload keys, restrict or remove all immutable deploy URLs, previews and archives carrying the withdrawn release, and prove the old URLs no longer serve it before a public cutover.

No staging instance, CI workflow, DNS, database or production service was created or modified in M02.
