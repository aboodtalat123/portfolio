# M04 visual acceptance

## Screenshot gallery

The `m04-browser-evidence` GitHub Actions artifact contains `index.html`, rendered PNGs, and `design-results.json`. Open the index from the extracted folder to browse the bilingual screenshot matrix and the separate synthetic evidence states. The same reference gallery is generated locally under `tmp/m04-design/` by running the browser test against a loopback production build. The gallery is available through the [M04 pull request checks](https://github.com/aboodtalat123/portfolio/pull/11/checks).

| Surface | Viewports | Visual review |
| --- | --- | --- |
| Home | 320, 390, 768, 1440, 1920px | Identity, directions, navy flagship, project cards and portrait |
| SiteAware AI case | Same five | Reading order, section navigation, engineering details and status |
| Technical CV | Same five | Identity, approved skills, contributions and original PDF path |
| Published evidence | 390px | Arabic and English × light and dark, synthetic approved source |

The screenshot matrix captures the first viewport in each state. Independent section captures were used to inspect the flagship. The compatibility regression opens every project slug in both languages and exercises the representative. Across the tested widths the theme and locale are explicit and the public content remains in the same information hierarchy. Other project routes share the case template.

## Performance sample

Local Chromium 148 Resource Timing measured clean homepage contexts at 390 and 1440 CSS px after fonts loaded. The English route transferred approximately 263 KiB total and the Arabic route approximately 457 KiB. Both transferred approximately 154 KiB of JavaScript, including Next.js and React. The English route used one font file and the Arabic route used three. The samples made no off-origin resource requests. These loopback transfer observations describe the production build and do not measure hosted latency or Core Web Vitals.

Next.js prerenders the two home pages, two CVs and sixteen case routes. The assistant proxy stays dynamic. The portrait reserves intrinsic space. The design uses CSS, self-hosted fonts and the existing React components without an animation, gallery or icon runtime dependency.
