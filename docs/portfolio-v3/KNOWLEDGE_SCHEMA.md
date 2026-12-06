# Knowledge schema

WorkStudy holds the editorial slug, display title, bilingual role, summary, challenge, engineering and status, stack and optional link. LocalText stores English and Arabic together. ProjectDetail and ProjectCard remain the localized API contracts. Existing GUIDs are preserved. New public records use fixed GUIDs. CompletedYear is zero where the existing editorial data has no completion date. Project technology labels are derived from the displayed stack for editorial studies.

ProjectEvidence records a stable evidence ID, project slug, bilingual claim and limitations, source URL, source version, verification date, verification status and publication approval. Publication requires both verification and approval, complete bilingual fields and an HTTPS reference free of inline credentials and query parameters. Internal evidence must stay outside source-controlled runtime data. No new evidence records are included in M01, including for FairAid.

Catalog initialization validates matching localized identities, unique GUIDs and slugs, required localized fields, and evidence IDs and project references. Existing FairAid public text is carried forward as compatibility content; it does not confer evidence approval.
