# M02 publication candidates

The owner-local bundle contains a private ledger and a separately sanitized proposed dataset. The public branch contains the review process and checker. It has no catalog data or import step.

The proposed dataset uses the eight accepted project UUIDs and slugs and stable source IDs and anchors. It records bilingual claims and limits, dates, scope, and proposed provenance. When the original source is restricted, the candidate has no source URL or version. The owner must supply an approved public source and version before promotion. A public repository link in a pending candidate does not grant permission to publish that candidate. FairAid has a compatibility-only entry and zero proposed new evidence records.

For each selected source ID, review authorship, exact wording, source rights, both locales, evidence type, known limitations, source URL, issue date and any required team approvals. Only then map the selected record into a draft PostgreSQL revision. Evidence moves through the existing reviewer approval and publisher gates. Verify generated pages, snapshots and citations against the approved source IDs before enabling the release. Do not commit the private ledger, pending candidate data or review images to a public branch.

The local validator checks manifest identities, unique IDs, pinned source fields, language pairs, redacted candidate provenance, exact anchors, media fingerprints and pending approval. It prints counts only. Run it with the owner-local review directory:

```sh
python docs/portfolio-v3/m02/validate_review_bundle.py <owner-local-review-directory>
```
