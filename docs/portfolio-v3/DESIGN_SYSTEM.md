# TalatAI design system

The portfolio uses a white and blue editorial palette, a navy flagship section and a deep ink dark theme. The wordmark pairs the TalatAI name with a CSS-drawn frame. The approved owner portrait gives the introduction a personal anchor. The visual hierarchy starts with professional identity and follows it with the flagship system, project work, expertise, the lab, philosophy and contact. The portfolio assistant has its own section and remains available with project context on case pages.

## Principles

- Present project work through the problem, contribution, engineering approach and outcome recorded in the public snapshot. Use descriptive status labels and reserve a dedicated evidence card for a published source.
- Keep the Arabic and English structure equivalent. The document root sets language and direction. Use logical CSS properties and isolate mixed-direction identifiers where appropriate.
- Use self-hosted Inter Variable for Latin text and Noto Sans Arabic Variable for Arabic text. Allow system fallbacks. The Arabic layout has more leading and preserves natural letter spacing.
- Keep motion to short state transitions. Respect the reduced motion setting and leave reading and navigation independent of animation.

## Implementation

`poc/frontend/app/site.css` defines shared tokens and homepage styles. The locale layout provides metadata, navigation, theme initialization and the site footer. The project, CV and conversation surfaces use the same tokens. Server-rendered content includes the owner profile, projects, skills, evidence and public links. Theme, locale routing and assistant interactions use small client components.

The built site reads the generated public knowledge snapshot. A database-backed snapshot uses the active release’s profile and skills. The compatibility snapshot carries existing M03 editorial profile fields and skills for use with the reference backend. The CV download and assistant continue to use their existing endpoint contracts. The flagship illustration uses a conceptual sequence drawn from approved SiteAware copy. The separate [legacy privacy proposal](LEGACY_SITEAWARE_PRIVACY_HOTFIX.md) handles the flagged historical image.

The browser receives only the navigation manifest required to validate assistant destinations. The snapshot and legacy media metadata stay on the server side of the Next.js build.

See [tokens](DESIGN_TOKENS.md), [components](COMPONENT_LIBRARY.md), [visual acceptance](VISUAL_ACCEPTANCE_REPORT.md) and [accessibility](ACCESSIBILITY_REPORT.md).
