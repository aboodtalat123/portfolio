# Case study content schema

The source is the approved schema-version-1 public knowledge response. Project IDs, translation linkage, slugs, aliases, note IDs, evidence source IDs and release identifiers keep their existing ownership and semantics. `poc/frontend/lib/case-study.ts` is a typed, read-only presentation model over that response.

| Section | Approved origin | Display rule |
| --- | --- | --- |
| Executive overview | Localized title, category and summary | Always shown in the case header |
| Problem and users | Localized challenge and optional `case-audience-` feature notes | Keep the problem visible. Show separately approved audience facts when present |
| Product solution and architecture | Localized solution and architecture notes | Keep engineering visible. Render ordered pilot figures only against their approved solution pair. Render published notes as unconnected nodes |
| Individual and team contribution | Localized role and optional `case-team-` notes | Preserve the exact role. Render team scope separately when present |
| Capabilities and decisions | Published feature notes and `case-decision-` notes | Render each group when present |
| Technology stack | Existing project technologies | Preserve the approved names |
| Testing and evaluation | Approved `case-test-` notes | Render documented scope only |
| Approved evidence | Published display evidence contract | Render the bilingual claim and limitation, source and version, verification date and stable anchor |
| Media | Release media plus an explicit allowlist of reviewed, bundled assets | A path alone grants no permission. Current case gallery has zero approved assets |
| Demonstration | Existing project preview URL | Accept eligible public HTTPS destinations |
| Deployment and readiness | Existing outcome | Preserve the scope and current limits in the approved outcome |
| Known limitations and roadmap | Outcome and optional `case-limit-` / `case-roadmap-` notes | Render additional notes when present. Future roadmap entries stay under the roadmap heading |

Each reserved prefix requires a unique suffix within the release's existing note ID rules. Prefixes categorize a published note in the case page and do not grant approval. Existing publication roles, bilingual validation, immutable revisions, evidence withdrawal and active snapshot rules still apply. The renderer exposes no generic raw JSON, unpublished drafts, restricted provenance or legacy images.

The compatibility catalog preserves its existing facts. Approved project and architecture questions resolve through the assistant, which retains release version checks and abstains where an individual, team or unsupported claim exceeds the recorded information. Existing links `#challenge`, `#engineering`, `#status`, `#stack`, `#story-title`, and `#stack-title` remain valid. Case overview, contribution and assistant anchors are shared by every case. Optional sections enter the rail only when present.
