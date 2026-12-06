# Reversible migration plan

1. Preserve the current live Render release, known source SHA, CV/pitch assets and DNS. Confirm rollback eligibility before using it as a release gate.
2. Review the stacked M00, M01 and M01-A diffs in that order. Obtain owner release approval separately. Keep existing compatibility endpoints and IDs.
3. In an approved non-production environment, implement the publication schema and authorization. Import sanitized approved records, compare guides/citations and generated snapshots against M01, and prove backups and release rollback.
4. Compare preview routes, locale canonicalization, case metadata, CV/pitch, accessibility, voice and mobile navigation against Blazor. Keep legacy routes and the current origin during verification.
5. Only after approval, switch frontend routing with a tested fallback. Keep the intelligence backend API version and last good content snapshot. Roll back frontend deployment or routing independently, restore the approved database release pointer, and verify cache invalidation plus the end-to-end smoke checks.

Voice remains on Blazor during the proof. Port the turn controller behind the same-origin BFF in a later preview. Keep user-gesture permission and hangup cleanup, test real devices, and proxy synthesis without revealing provider credentials. An optional live transport needs a separate authenticity, latency, interruption and streaming evaluation.
