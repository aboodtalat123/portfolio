# M01-B.1 acceptance report

PR #7 was partially accepted at a12518c. This isolated PR closes the local integrity and contract findings using synthetic evidence only.

| Check | Result |
| --- | --- |
| Required eight-project release, identity and locale stability | PASS on PostgreSQL 16, full bilingual project detail parity |
| Invalid release rollback and concurrent publication | PASS with actual database sessions and non-owner publisher |
| Release revocation, evidence withdrawal and reviewer reinstatement | PASS in disposable PostgreSQL, including attempts to reuse revoked content |
| Approved evidence and pending/private exclusion | PASS through the local API and generated pages, with exact in-page assistant citation |
| Profile, skills, route aliases, features and architecture | PASS as versioned public projections, with synthetic feature and architecture fixtures |
| Existing behavior | 130 .NET Release tests, three frontend schema tests, Chromium Blazor desktop/mobile/tablet |
| Version mismatch, database outage and backend outage | PASS using a real withdrawal, PostgreSQL shutdown and separate ASP.NET Core shutdown |
| Replacement build after withdrawal | PASS. The old static artifact held the historical fixture until replaced; the new build and chatbot omitted it. |

Reproduce with database/scripts/test_publication.py against fresh disposable PostgreSQL on a non-default port. Run it with --keep-fixture in a separate empty database for tests/browser/m01b1_evidence.py active. Use the restricted reader login and build the Next.js artifact from that database release. Verify withdrawn with the earlier build after switching to the evidence-free release, then rebuild and run fresh. For database-offline and backend-offline, use the earlier fixture build and stop the named dependency. The .NET endpoint regression explicitly covers pinned requests when the repository is not configured.

Limits: Reference-mode assistant only. Managed Supabase role behavior, hosted cache removal, durable provider quotas, production rollout and real evidence approval remain separate gates. No hosted services, production data, owner branches or published evidence were changed.
The legacy Chromium voice suite also passed with simulated microphone, voices and responses.
