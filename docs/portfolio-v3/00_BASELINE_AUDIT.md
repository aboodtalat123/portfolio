# M00 baseline audit

Status: PARTIAL. The isolated baseline is main at 90bb8265ae4516583b5d5c87dec34a9656cd0419. The original worktree is preserved separately. GitHub PRs 1–3 are merged. The most recent recorded Render deployment for main is dep-dc8mni8m7kps73fu3eqg. Reconfirm its live status before release decisions.

Reproduce the baseline with `dotnet test Portfolio.slnx -c Release --nologo`. Browser scripts are in tests/browser. Use a published Production-mode loopback preview for credential-free guide checks. Keep browser fixtures distinct from provider acceptance.

Recovery point: 90bb826 is the source baseline. Retain the current live Render deployment and verify eligibility of any rollback target in Render before relying on it. Production changes require explicit release approval.

Remaining gaps and review status are tracked in ACCEPTANCE_MATRIX.md. Render identity, Release tests, and the Chromium Production-mode baseline are recorded below.
Fresh Release result on 90bb826: 124 passed, 0 failed, 0 skipped.

## Production and repository observations

Render confirms dep-dc8mni8m7kps73fu3eqg live at 90bb826, with b7f3abc deactivated. Rollback eligibility remains unverified. The tracked render.yaml declares /api/health as its health check, while the existing service configuration previously reported an empty health check path.

Sitemap-derived GET probes returned 200 for both homepage variants, CV, pitch, privacy, all eight work URLs, robots, sitemap, and health. CV and Arabic pitch downloads returned application/pdf. The video-goals-extractor route sent HTTP 200 but timed out after 7,470 bytes; full body delivery requires a retest. An unknown work slug returned 200, a candidate soft 404. Sample first-byte durations ranged from 0.33 to 3.92 seconds. Cache and cold-start conditions were uncontrolled; these are transport observations.

Read-only source checkout inventory: Wesal, NOVIXA/TEBIHA, LEVEL UP, SiteAware, and Dr. Solution. FairAid appears in the portfolio catalog; its original checkout is still unconfirmed. These source checkouts are candidates for evidence review, not publication approvals.

## Production Chromium spot check

At 320 CSS pixels in clean Chromium mobile contexts, the Arabic homepage, English homepage and Video Goals Extractor all finished loading with HTTP 200. Arabic rendered RTL, English LTR, and each page had one H1, no viewport overflow, an element focused after Tab, and no uncaught page errors. The successful video route load resolves the earlier timeout for this run only.

Observed one-shot LCP: Arabic home 5,540 ms, English home 4,820 ms, video route 1,980 ms. Load event: 5,705 ms, 6,674 ms, and 4,812 ms respectively. Runs used live Render without controlled network or server warmness. These lab observations are neither field percentiles nor Lighthouse scores; a full accessibility scan, keyboard journey and screen-reader check remain pending.
A synthetic mobile Lighthouse run is recorded in PERFORMANCE_REPORT.md. Manual assistive technology and repeated controlled timing remain pending.
The original main build was published locally in Production and passed experience.py on Chromium desktop, 390px Arabic mobile and tablet. It exercised assistant reference responses, keyboard entry and Escape, localization, theme, case studies and both PDF downloads. The missing earlier loopback service was replaced by rebuilding from the isolated baseline. No live provider was used.
Repository CI inventory: no tracked GitHub workflow. FairAid has a master-program project profile draft, but its original source checkout and publication approval are unverified. See ROLLBACK_PLAN.md for the unexecuted recovery procedure.
SEO spot check: the production sitemap listed 13 URLs, including eight work routes and only one Arabic URL (the homepage). Both SiteAware language variants emitted self-canonical URLs and en/ar alternate links. Record bilingual sitemap coverage under M12.
M01 baseline: the live Project API listed reusable-site-ai, dr-solution, fairaid-gaza and video-goals-extractor. The homepage and assistant use the six-entry Editorial.Work catalog, overlapping the API only at dr-solution and fairaid-gaza. The public sitemap unions both sets. CaseStudy.razor gives editorial entries precedence but uses repository data for some metadata. Preserve the eight existing work paths and existing source identifiers when unifying the catalogs.
Manual Chromium keyboard check at 320px Arabic: homepage launcher reachable via Tab, Enter opens the assistant, and Escape closes it and restores launcher focus. Forward focus exited the assistant on the fourth Tab in the isolated reproduction. M13 should verify whether focus order and navigation match the intended dialog modality and assess screen-reader behavior.
