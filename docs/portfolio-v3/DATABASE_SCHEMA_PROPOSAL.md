# PostgreSQL knowledge schema proposal

| Relation | Keys and policy |
| --- | --- |
| private.project | project_id UUID primary key, slug unique immutable, stable route aliases in a child table |
| private.project_revision | (project_id, revision) primary key, structured metadata, author and timestamps, immutable after submission |
| private.project_translation | (project_id, revision, locale) key, locale en/ar, typed title, summary, role, challenge, engineering, status |
| private.evidence | evidence UUID, revision FK, stable source ID, claim and limitation translations, reference, source version, verification method/date/status, approval and audience |
| private.release | release UUID, schema version, build digest, approval actor/time and previous release |
| private.release_project | (release_id, project_id) key and revision FK, exactly one selected revision per project |
| private.active_release | singleton key and release FK |
| delivery.release_snapshot | immutable sanitized JSON per release, optionally projected into normalized read tables |
| private.audit_event | actor, action, release/revision IDs, timestamp |

The server-side publishing transaction locks active_release, validates required locales, route and source uniqueness, approval and verification, projects only allowlisted fields and approved evidence into an immutable delivery snapshot, and atomically advances the active pointer. Draft and restricted references remain in private. An HTTPS URL does not establish permission to publish. Revocation produces a new release and triggers CDN invalidation where required. Old deploys containing revoked evidence must be removed from public access.

Keep private and delivery schemas outside the anonymous Data API. Enable RLS on all tables, revoke grants from anon and authenticated by default, and disallow BYPASSRLS on application roles. Grant ingestion and publication distinct server permissions; the backend reader receives SELECT only on audited delivery objects under a read policy. Owner Studio authorization and MFA are future work, with identity verified server-side. Apply database credentials through server secret stores and TLS. The browser has no database keys. Test role isolation, rejects, revocation and rollback against disposable PostgreSQL before connecting production. Keep vector embedding tables optional until judged against a lexical baseline for quality, latency and spend.

This is a proposal. No PostgreSQL database or RLS policy was provisioned or exercised.
