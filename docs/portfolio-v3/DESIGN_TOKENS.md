# TalatAI design tokens

`poc/frontend/app/site.css` is the implementation source. The light palette is the CSS default. The locale layout applies the persisted preference, or the operating system color preference on first visit.

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page background | `--canvas` | `#f6f9ff` | `#0e1727` |
| Cards and navigation | `--surface` | `#ffffff` | `#14233a` |
| Secondary panel | `--surface-raised` | `#e9f1fd` | `#1b2d48` |
| Body text | `--ink` | `#122645` | `#eef5ff` |
| Supporting text | `--muted` | `#425977` | `#afc2df` |
| Decorative dividers | `--rule` | `#becde3` | `#456084` |
| Input boundary | `--control-rule` | `#6b82a2` | `#7490b5` |
| Action, link | `--accent` | `#164da7` | `#a9d0ff` |
| Primary action text | `--accent-ink` | `#ffffff` | `#0c2446` |
| Hover and emphasis fill | `--accent-soft` | `#e4efff` | `#213b5c` |
| Focus outline | `--focus` | `#1656c0` | `#93c6ff` |
| Positive text and fill | `--signal`, `--signal-soft` | `#145f4e`, `#e1f5ec` | `#a1e2ce`, `#173d3a` |
| Error text and fill | `--alert`, `--alert-soft` | `#852c3d`, `#fce9ed` | `#ffb4c2`, `#552d42` |
| Flagship background and copy | `--flagship`, `--flagship-text` | `#112b58`, `#f7fbff` | `#142b50`, `#f7fbff` |

| Role | Values |
| --- | --- |
| Spacing | `.375rem`, `.625rem`, `1rem`, `1.5rem`, `2rem`, `3rem`, `4.5rem` |
| Radius | `.5rem`, `1rem`, `1.65rem` |
| Reading and layout | Body text `1rem`, fluid headings, content shell up to `75rem`, fluid inline gutter `1rem` to `3rem` |
| Typography | Inter Variable at line height 1.65, Noto Sans Arabic Variable at 1.9, system fallbacks |
| Responsive rules | Reflow navigation at 780px, stack homepage columns at 580px, flex and grid tracks handle intermediate widths |
| Controls | 44 CSS px minimum height for primary controls, 3 CSS px focus outline |
| Motion | 150ms state transitions, reduced to near zero with `prefers-reduced-motion` |

Use text roles over paired surfaces. Decorative dividers create hierarchy. Interactive controls and their focus states have distinct foreground treatments. Status remains readable without color.
