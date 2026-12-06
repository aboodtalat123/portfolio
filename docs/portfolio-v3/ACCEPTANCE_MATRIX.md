# Acceptance matrix

This matrix records the M00 handoff. Later milestones use the criteria and dependencies in MASTER_EXECUTION_PLAN.md.

| Check | Status | Evidence and scope |
| --- | --- | --- |
| Source and branch baseline | PASS | Main 90bb826, merged PRs 1–3, isolated audit branch, local speech fix preserved |
| Render release identity | PASS | Read-only deploy history confirms dep-dc8mni8m7kps73fu3eqg live |
| Recovery plan | PARTIAL | ROLLBACK_PLAN.md identifies the baseline and procedure. Render rollback eligibility remains unverified. |
| Release tests | PASS | 124 passed on the isolated baseline |
| Browser workflow | PASS | Chromium Production-mode desktop, tablet and Arabic mobile workflow. Reference answers only. |
| Public status semantics | FAIL | Unknown project slug returns HTTP 200 |
| Performance baseline | PASS | Reproducible Lighthouse mobile measurement recorded. Performance scored 76 in Arabic and 78 in English against the later target of 90. |
| Accessibility baseline | PARTIAL | Automated Arabic and English home results and live Arabic keyboard checks recorded. Screen-reader and full route coverage remain open. |
| Original-source inventory | PARTIAL | Five source candidates and the FairAid profile identified. FairAid original checkout remains unverified. |
| Project catalog coverage | FAIL | Live API and editorial catalog overlap on two projects. Preserve eight public paths during M01. |
| Bilingual discovery | PARTIAL | SiteAware locale metadata verified. The sitemap lists only one Arabic URL. |
| Backlog and prioritization | PASS | Sixteen milestones mapped to prerequisites and acceptance evidence |
| Live AI and voice | PARTIAL | Browser UI and reference-mode verification exist. Audible provider testing remains open. |
| M00 review | PARTIAL BASELINE ACCEPTED | The owner technically reviewed PR #4 at ca4242fc and authorized isolated M01 development. Production approval remains separate. |
