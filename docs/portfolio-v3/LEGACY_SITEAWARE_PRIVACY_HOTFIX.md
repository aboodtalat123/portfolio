# Legacy SiteAware media privacy hotfix proposal

**Owner decision required.** The legacy portfolio still distributes a composite that private review flagged for apparent personal identifiers. The proposed hotfix removes it from public delivery and uses an approved, role-only architecture illustration or a text-only case study. M04 prepares the proposal. Execution requires separate, explicit owner approval for the identified production service and the scope of removal.

## Evidence from 7 December 2026

| Check | Result |
| --- | --- |
| Direct production asset | At 09:35:39 UTC a header-only request returned HTTP 200 and `image/png`. The response had an entity tag and `Cache-Control: must-revalidate, max-age=3600`. M03 separately recorded a matching body digest during its earlier private review. |
| Public compatibility case and detail API | English and Arabic each returned HTTP 200. All four HTML or JSON responses contained the legacy media reference. These read-only checks inspected response text without loading embedded images. |
| M03 source at `ba803ed` | The static image remains tracked in the Blazor web root. `PortfolioDatabase.cs` supplies it to the compatibility projection and thumbnail upsert. The checked-in Next knowledge snapshot contains the reference for both languages. A homepage exclusion assertion in `m03_editorial.py` covers one rendered surface. |
| Historical copies | The local Git history retains the tracked binary. Earlier deploy images, cached derivatives, public Git host copies and third-party caches require individual inventory. Their current reachability was outside this probe. |

The owner-local M03 review pack identifies the exact source and includes the separate HTML illustration. The public proposal omits the legacy image, direct link, fingerprint and personal identifiers.

## Proposed change after approval

1. **Confirm the release boundary.** Record the exact production service, live commit, active knowledge release, cache owner and an eligible privacy-safe fallback. Base the small hotfix on the live release. Keep unpublished M04 content out of the hotfix.
2. **Retire the asset at its origin.** Remove the binary from the source of public assets, publish output and image build context. Identify fingerprinted, compressed and thumbnail derivatives in the actual release manifest. Configure the old URLs to return 404 or 410, including on a fresh origin request with no cached validators. Keep a new unique URL for an approved replacement.
3. **Update data and consumers.** Remove the media reference from the legacy case in both languages, project-list and detail payloads, compatibility seed, existing matching SQLite media row and generated snapshots. For a configured versioned knowledge store, use the normal reviewed publication flow to create a clean revision and release. Verify the active pointer and revoke affected public artifacts or old public routes under the approved scope. Preserve adjacent project media and audit records.
4. **Use the reviewed alternative.** The owner-local concept depicts authorized observation, application knowledge and contextual guidance. It uses English and Arabic text and contains no application capture. Obtain approval for the illustration and its bilingual caption. A text-only case study can ship immediately once removal is authorized. Review related gallery captures independently before selecting any substitute.
5. **Retire historical public copies.** Inventory old deploys and preview URLs, container images, static export bundles, release downloads, raw Git surfaces and copies named by digest. Restrict or remove publicly served old builds and purge the identified image, page and JSON cache keys where the operator has control. Request removal of indexed thumbnails and third-party copies through their owners as applicable. A source-file deletion leaves prior Git objects reachable through historical refs. Any history rewrite, forced ref update or Git-host support removal requires separate authorization and coordination with collaborators and fork owners. Keep restricted incident evidence under the owner's retention policy.

## Verification and rollback

- Build the hotfix from a clean checkout. Inspect the release files, static asset manifest, snapshots and container for the quarantined asset and reference. Run the compatibility startup against an existing database fixture to confirm the previously seeded row is retired.
- Probe each old URL at origin and public edge, including known fingerprinted variants, using conditional and unconditional requests. Record the timestamp, status, location and cache response privately. A 304, redirect to an old copy, or a 200 serving the original asset keeps the issue open.
- Check the rendered case study, thumbnails, project lists and detail responses in both languages on the actual release. Check current and still-public earlier release and preview surfaces. Verify the approved alternative's caption, accessible description and mobile presentation. Repeat edge probes after the observed one-hour freshness window and record unresolved third-party copies.
- If the hotfix causes an unrelated regression, roll forward with the affected media omitted or use a verified clean fallback. Preserve the removal rule and clean knowledge release while restoring functionality. Record the deployed commit, fallback, cache actions and verification results in the private incident record before closing.
