# Approved evidence delivery

PostgreSQL constructs the public projection only from approved evidence associated with the selected revisions. Each record carries the project UUID and slug, source ID, English and Arabic claim and limits, reviewed public source URL, source version, verification date and stable evidence anchor. Source IDs remain tied to the original project and cannot collide with reserved assistant IDs. Runtime reads use the restricted active-release PostgreSQL role. The versioned API projects typed public fields and includes profile, skills, aliases, features and architecture. The frontend validates the published shape before generation and renders each claim and provenance under its stable ID. Assistant reference citations use that same anchor. Old M01-B evidence records lacking the display contract are omitted. Compatibility Blazor omits the evidence-only citations and retains its existing project paths.

The browser test starts with one approved fixture and separate pending and private canaries. It checks the approved evidence and source link on both localized pages, no pending or private fixture content, and an assistant citation that scrolls to the actual section. With a withdrawn active version, the old frontend chat receives 409 and offers no evidence citation. A build refreshed against the replacement release contains neither the claim nor anchor and its assistant cannot cite the withdrawn ID. A pinned chat request also fails closed if the PostgreSQL integration is disabled.

Static delivery runbook for real withdrawal:
1. Revoke affected releases in PostgreSQL and activate a reviewed replacement. Record affected release IDs, cache keys, deployments and locale routes.
2. Build and verify a replacement snapshot against the new release. Compare the HTML, static payloads and assistant citations against the withdrawal list before publishing.
3. Invalidate CDN and revalidation caches for affected paths and payloads. Remove or restrict immutable deployment URLs, preview aliases and archived public artifacts serving the withdrawn release. Purging an alias alone is insufficient.
4. Check old deployment URLs, canonical locale routes, static data payloads and assistant version handling from uncached clients. Keep rollout blocked if retired artifacts cannot be restricted. Previously copied content cannot be retroactively erased.

Only the local rebuild and API publication behavior were exercised here. Hosted removal, cache invalidation and real evidence approval are future release gates.
