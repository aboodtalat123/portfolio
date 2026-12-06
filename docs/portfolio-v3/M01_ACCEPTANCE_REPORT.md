# M01 acceptance report

The isolated M01 implementation reconciles eight case routes. Editorial text is authoritative for overlapping projects, with established identity and media metadata retained. Existing authored profile and featured order remain in use. No additional FairAid claim or evidence was introduced.

Verification on the local Release build:
- 129 .NET tests passed. Added contract checks for bilingual identities, card/detail and editorial parity, evidence publication rules, and all 30 previous editorial assistant project source IDs.
- Chromium production-mode knowledge_catalog.py passed 16 localized project page visits and matching API detail/card checks. Each page exposed one matching description and the expected direction.
- Chromium experience.py passed desktop, Arabic mobile and tablet, including chat reference responses, theming, the six featured case studies, both pitch variants and CV downloads.
- Chromium guide.py and voice_call.py passed with simulated speech. Guide conversations exercised the local reference endpoint. This does not verify real provider audio.

Known limitations: M01 contains no newly approved evidence records. Original evidence discovery and publication approval belong to M02. Unspecified completion dates are represented by zero in the unchanged API shape. Existing soft 404 behavior for unknown case slugs and the live Render health-check configuration discrepancy remain follow-ups. No calls were made to production AI providers and no release was deployed.
