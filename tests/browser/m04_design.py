"""Exercise the rendered Next.js design on a loopback release build and emit reviewable evidence."""

import argparse
import hashlib
import html
import json
import os
import traceback
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


WIDTHS = (320, 390, 768, 1440, 1920)
ROUTES = {"home": "", "case": "/work/siteaware-ai", "cv": "/cv"}
AXE_SHA256 = "29348999450cdf2849a8e70b7912fc2da85a849da39c0d0d5394f51d4a9ed95c"
AXE_AUDIT = """async () => {
    const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];
    const r = await axe.run(document, {runOnly: {type: 'tag', values: tags}});
    const simplify = rule => ({rule: rule.id, impact: rule.impact,
        nodes: rule.nodes.map(n => ({target: n.target, reason: n.failureSummary}))});
    return {version: axe.version, passes: r.passes.length,
        violations: r.violations.map(simplify), incomplete: r.incomplete.map(simplify)};
}"""


def assert_reflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "Page overflows horizontally"
    clipped = page.locator("main h1,main h2,main p,header nav a,header button,main input,main button").evaluate_all(
        """nodes => nodes.filter(n => {
            const r = n.getBoundingClientRect();
            return r.width && r.height && (r.left < -1 || r.right > innerWidth + 1);
        }).map(n => n.outerHTML.split('>')[0].slice(0, 120))""")
    assert not clipped, f"Content extends past the viewport: {clipped}"


def keyboard_controls(page, theme):
    route = page.url
    page.keyboard.press("Tab")
    skip = page.locator('a[href="#content"]').first
    expect(skip).to_be_focused()
    page.wait_for_function("""() => {
        const n = document.activeElement;
        return n.matches('a[href="#content"]:focus-visible') &&
            n.getBoundingClientRect().top >= 0 && getComputedStyle(n).outlineStyle !== 'none';
    }""")
    page.keyboard.press("Enter")
    expect(page.locator("main")).to_be_focused()
    # Start the tab sequence at the beginning of the page, as a visitor entering the header would.
    page.goto("about:blank")
    page.goto(route)
    toggle = page.locator("[data-theme-toggle]")
    for _ in range(14):
        page.keyboard.press("Tab")
        if toggle.evaluate("n => n === document.activeElement"):
            break
    expect(toggle).to_be_focused()
    page.wait_for_function("""() => document.activeElement.matches('[data-theme-toggle]:focus-visible') &&
        getComputedStyle(document.activeElement).outlineStyle !== 'none'""")
    page.keyboard.press("Enter")
    other = "dark" if theme == "light" else "light"
    expect(page.locator("html")).to_have_attribute("data-theme", other)
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", other)
    expect(toggle).to_have_attribute("aria-pressed", str(other == "dark").lower())


def run_state(browser, base, output, axe, locale, theme, width, route, evidence):
    suffix = ROUTES[route]
    label = f"{route}-{locale}-{theme}-{width}"
    state = {"page": route, "locale": locale, "theme": theme, "width": width}
    context = browser.new_context(locale="ar-PS" if locale == "ar" else "en-US",
                                  viewport={"width": width, "height": 900},
                                  color_scheme=theme, reduced_motion="reduce")
    try:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        response = page.goto(f"{base}/{locale}{suffix}")
        assert response and response.ok
        root = page.locator("html")
        expect(root).to_have_attribute("data-theme", theme)
        expect(root).to_have_attribute("lang", locale)
        expect(root).to_have_attribute("dir", "rtl" if locale == "ar" else "ltr")
        expect(page.locator("main h1")).to_have_count(1)
        expect(page.locator("header nav")).to_be_visible()
        expect(page.locator("footer nav")).to_be_visible()
        alt = "ar" if locale == "en" else "en"
        expect(page.locator(f'header a[lang="{alt}"]')).to_have_attribute("href", f"/{alt}{suffix}")
        toggle = page.locator("[data-theme-toggle]")
        expect(toggle).to_have_attribute("aria-pressed", str(theme == "dark").lower())
        assert toggle.evaluate("""n => {
            const r = n.getBoundingClientRect();
            return r.width >= 44 && r.height >= 44 && getComputedStyle(n).transitionDuration
                .split(',').every(d => parseFloat(d) <= .001);
        }"""), "Theme target size or reduced-motion transition"
        page.evaluate("document.fonts.ready")
        assert_reflow(page)
        if evidence:
            expect(page.locator("[data-public-evidence]")).to_contain_text("APPROVED_CANARY")
            assert "PRIVATE_CANARY" not in page.content() and "PENDING_CANARY" not in page.content()
        if route == "home":
            portrait = page.locator(".hero-portrait img")
            expect(portrait).to_be_visible()
            assert portrait.evaluate("n => n.complete && n.naturalWidth > 0")
        page.screenshot(path=output / f"{label}.png")
        page.add_script_tag(path=str(axe))
        state["axe"] = page.evaluate(AXE_AUDIT)
        assert state["axe"]["version"] == "4.14.1"
        if width == 320:
            original = page.locator("body").evaluate("n => parseFloat(getComputedStyle(n).fontSize)")
            page.add_style_tag(content="html { font-size: 200% !important; }")
            page.wait_for_function(
                "size => parseFloat(getComputedStyle(document.body).fontSize) >= size",
                arg=original * 1.99,
            )
            assert_reflow(page)
            state["textScale"] = 2
        if width == 768:
            keyboard_controls(page, theme)
            state["keyboardAndPreference"] = True
        assert not errors, errors
        assert not state["axe"]["violations"], [issue["rule"] for issue in state["axe"]["violations"]]
        state["status"] = "passed"
    except Exception as exc:
        state.update(status="failed", error=str(exc) or traceback.format_exc())
    finally:
        context.close()
    print(label, state["status"], state.get("error", ""), flush=True)
    return state


def write_index(output, rows):
    entries = []
    for row in rows:
        name = f"{row['page']}-{row['locale']}-{row['theme']}-{row['width']}"
        link = f'<a href="{name}.png">{name}</a>' if (output / f"{name}.png").is_file() else name
        details = html.escape(row.get("error", ""))
        entries.append(f"<tr><td>{link}</td><td>{row['status']}</td><td>{details}</td></tr>")
    passed = sum(row["status"] == "passed" for row in rows)
    markup = f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>M04 browser evidence</title><style>body{{font:1rem/1.6 system-ui;max-width:65rem;margin:2rem auto;padding:0 1rem}}
th,td{{text-align:left;padding:.3rem .7rem;border-bottom:1px solid #ccd5e0;overflow-wrap:anywhere}}table{{border-collapse:collapse}}</style>
<main><h1>M04 browser evidence</h1><p>{passed} of {len(rows)} states passed.
<a href="design-results.json">Detailed axe and layout results</a></p>
<table><thead><tr><th>Screenshot</th><th>Status</th><th>Failure</th></tr></thead><tbody>{''.join(entries)}</tbody></table></main></html>"""
    (output / "index.html").write_text(markup, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default=os.getenv("M04_FRONTEND", "http://127.0.0.1:3308"))
    parser.add_argument("--axe", type=Path, default=os.getenv("M04_AXE", "tmp/m04-tools/node_modules/axe-core/axe.min.js"))
    parser.add_argument("--out", type=Path, default=Path("tmp/m04-design"))
    parser.add_argument("--evidence", action="store_true", help="Audit the active synthetic PostgreSQL case")
    args = parser.parse_args()
    assert urlsplit(args.url).hostname in {"localhost", "127.0.0.1", "::1"}, "Use a local release build"
    assert hashlib.sha256(args.axe.read_bytes()).hexdigest() == AXE_SHA256, "Expected unmodified axe-core 4.14.1"
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        rows = [
            run_state(browser, args.url.rstrip("/"), args.out, args.axe, locale, theme, width, route, args.evidence)
            for locale in ("en", "ar") for theme in ("light", "dark")
            for width in ((390,) if args.evidence else WIDTHS)
            for route in (["case"] if args.evidence else ROUTES)
        ]
        result = {"browser": browser.version, "axe": "4.14.1", "syntheticEvidence": args.evidence, "states": rows}
        browser.close()
    (args.out / "design-results.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    write_index(args.out, rows)
    failed = [row for row in rows if row["status"] != "passed"]
    print(f"{len(rows) - len(failed)}/{len(rows)} rendered states passed. Report: {args.out / 'design-results.json'}")
    if failed:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
