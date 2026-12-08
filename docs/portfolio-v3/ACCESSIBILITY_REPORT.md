# M04 accessibility report

The target is WCAG 2.2 AA. Browser checks cover the criteria they can exercise in the tested states. [W3C Web Content Accessibility Guidelines](https://www.w3.org/TR/WCAG22/)

## Automated verification

`tests/browser/m04_design.py` tests English and Arabic in light and dark at 320, 390, 768, 1440 and 1920 CSS pixels. Each configuration covers the homepage, the SiteAware case and the CV. It checks the actual root language, direction and theme, one primary heading, current-locale links, reduced motion, control dimensions, page and content reflow, browser exceptions and axe-core 4.14.1 findings. At 320px it repeats the reflow checks with the root text size set to 200%. At 768px it uses Tab and Enter to exercise the skip link, visible focus and persisted theme. A second test group checks the approved evidence surface with a synthetic PostgreSQL publication.

The first pass exposed missing document titles and horizontal overflow at 200% on the smallest viewport. Localized document metadata and narrower layout rules address the observed failures. The keyboard check uses a fresh navigation after following the skip fragment, which preserves the expected sequence for a new visitor.

## Review of rendered pages

Reviewed captured English and Arabic layouts on narrow and wide Chromium viewports with both themes. The review covered name and paragraph wrapping, reading order, portrait crop, heading rhythm, reversible arrow direction, project navigation and the contrast of labels against their surfaces. The role and project outcome remain readable without interpreting status color. The browser checks exercise keyboard operation and focus. A dedicated screen reader and physical-device accessibility session remain outside this verification.

| Token pairing | Light contrast | Dark contrast |
| --- | ---: | ---: |
| Body ink on canvas | 14.34:1 | 16.35:1 |
| Supporting ink on surface | 7.17:1 | 8.72:1 |
| Primary control text on primary fill | 7.91:1 | 9.70:1 |
| Focus outline on surface | 6.72:1 | 8.84:1 |
| Flagship muted text on panel | 7.86:1 | 7.86:1 |

Numbers are relative luminance calculations from the implementation tokens. The browser report includes the rules axe flags for manual follow-up as well as direct failures. See [visual acceptance](VISUAL_ACCEPTANCE_REPORT.md) for the screenshot gallery and its scope.
