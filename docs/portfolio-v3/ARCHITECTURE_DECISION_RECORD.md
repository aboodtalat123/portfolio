# M01-A architecture decision

Status: proposed for technical review. Keep the existing application live while evaluating a separate Next.js frontend, ASP.NET Core intelligence service and Supabase PostgreSQL.

The proof builds static pages from a bilingual M01 snapshot obtained through the versioned API. The browser posts to a same-origin Next.js route handler, which forwards JSON to the intelligence service. This preserves existing retrieval, citations, history and server navigation policies. The two local processes are deployed independently in the proof. PostgreSQL and hosted services remain proposals.

Alternatives considered: keep the Blazor monolith for the lowest operational complexity, fetch content on every request for immediate freshness, or prebuild a versioned snapshot for independent content availability. The snapshot fits the small catalog and infrequent approved releases. User-specific chat responses are never cached. Use the existing app as the migration reference, including CV, pitch, theme and voice.
