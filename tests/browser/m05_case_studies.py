"""Audit rendered case studies in a loopback production build."""

import argparse
import hashlib
import html
import json
import re
import traceback
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from m04_design import AXE_AUDIT, AXE_SHA256, assert_reflow


SLUGS = (
    "siteaware-ai", "tebiha", "dr-solution", "level-up-pos",
    "wesal-mabrouk", "fairaid-gaza", "reusable-site-ai", "video-goals-extractor",
)
PILOTS = {"siteaware-ai": "retrieval", "tebiha": "pipeline"}
SECTIONS = {"overview", "challenge", "engineering", "contribution", "stack", "status", "assistant"}
NOTE_SECTIONS = {
    "audience": "challenge", "team": "contribution", "decision": "decisions",
    "test": "verification", "limit": "limitations", "roadmap": "roadmap",
}
EVIDENCE_ANCHOR = "evidence-verified-fixture"
FORBIDDEN = ("PRIVATE_CANARY", "PENDING_CANARY", "site-ai-showcase.png")
WIDTHS = (320, 390, 768, 1440, 1920)


def assert_locale(page, locale, theme):
    root = page.locator("html")
    expect(root).to_have_attribute("lang", locale)
    expect(root).to_have_attribute("dir", "rtl" if locale == "ar" else "ltr")
    expect(root).to_have_attribute("data-theme", theme)


def fixture_note(group, locale):
    return f"ملاحظة اختبار {group}" if locale == "ar" else f"Synthetic {group} note"


def check_case_details(page, slug, locale, fixture):
    diagrams = page.locator("#architecture [data-diagram-kind]")
    if slug == "fairaid-gaza":
        expect(diagrams).to_have_count(0)
    else:
        assert diagrams.count() >= 1, f"Missing diagram for {slug}"
        for diagram in diagrams.all():
            expect(diagram.locator("figcaption")).not_to_be_empty()
            assert diagram.locator("li").count() >= 1, f"Empty diagram for {slug}"
    if slug in PILOTS:
        expect(page.locator(f'#architecture [data-diagram-kind="{PILOTS[slug]}"]')).to_have_count(1)
    if fixture:
        expect(diagrams.locator('li').get_by_text(
            "معمارية اختبار" if locale == "ar" else "Synthetic architecture", exact=True,
        )).to_have_count(1)
        expect(page.locator("#capabilities")).to_contain_text("ميزة اختبار" if locale == "ar" else "Synthetic feature")
    for group, section in NOTE_SECTIONS.items():
        note = fixture_note(group, locale)
        if fixture:
            expect(page.locator(f"#{section}")).to_contain_text(note)
        else:
            expect(page.locator("main").get_by_text(note, exact=True)).to_have_count(0)
    if not fixture:
        expect(page.locator("#evidence, #decisions, #verification, #limitations, #roadmap")).to_have_count(0)


def audit_scroll(page):
    rail = page.locator(".case-contents")
    expect(rail).to_be_visible()
    links = rail.locator('a[href^="#"]')
    fragments = links.evaluate_all("links => links.map(link => link.hash.slice(1))")
    assert len(set(fragments)) == len(fragments), fragments
    assert SECTIONS <= set(fragments), fragments
    assert page.evaluate("""() => {
        const ids = Array.from(document.querySelectorAll('main [id]'), node => node.id);
        return new Set(ids).size === ids.length;
    }"""), "Duplicate IDs in the case study"
    for fragment in fragments:
        target = page.locator(f"#{fragment}")
        expect(target).to_have_count(1)
        target.locator("h1, h2").first.scroll_into_view_if_needed()
        expect(target.locator("h1, h2").first).to_be_in_viewport()
        assert_reflow(page)
    page.evaluate("window.scrollTo({ top: document.scrollingElement.scrollHeight, behavior: 'instant' })")
    expect(page.locator("footer nav")).to_be_in_viewport()
    page.evaluate("window.scrollTo({ top: 0, behavior: 'instant' })")
    expect(page.locator("main h1")).to_be_in_viewport()
    return fragments


def keyboard_jump(page, fragment):
    page.keyboard.press("Tab")
    skip = page.locator('a[href="#content"]')
    expect(skip).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("main")).to_be_focused()
    target = page.locator(f'.case-contents a[href="#{fragment}"]')
    for _ in range(30):
        page.keyboard.press("Tab")
        if target.evaluate("node => node === document.activeElement"):
            break
    expect(target).to_be_focused()
    assert target.evaluate("""node => node.matches(':focus-visible') &&
        getComputedStyle(node).outlineStyle !== 'none'"""), "Rail keyboard focus is not visible"
    page.keyboard.press("Enter")
    assert urlsplit(page.url).fragment == fragment
    expect(page.locator(f"#{fragment} h2")).to_be_in_viewport()


def verify_locale_roundtrip(page, base, path, locale, theme, fragment):
    other = "ar" if locale == "en" else "en"
    for target in (other, locale):
        switch = page.locator(f'header a[lang="{target}"]')
        expect(switch).to_have_attribute("href", f"/{target}{path}#{fragment}")
        switch.click()
        expect(page).to_have_url(f"{base}/{target}{path}#{fragment}")
        assert_locale(page, target, theme)
        expect(page.locator(f"#{fragment}")).to_be_in_viewport()


def check_pilot_interactions(page, locale):
    rail = page.locator(".case-contents")
    rail.locator('a[href="#architecture"]').click()
    expect(page).to_have_url(re.compile(r"#architecture$"))
    expect(page.locator("#architecture h2")).to_be_in_viewport()
    rail.locator('a[href="#assistant"]').click()
    expect(page).to_have_url(re.compile(r"#assistant$"))
    question = page.locator("#question")
    expect(question).to_be_in_viewport()
    question.fill("كيف يعمل هذا المشروع؟" if locale == "ar" else "How does this project work?")
    with page.expect_response(lambda response: urlsplit(response.url).path == "/api/v1/assistant") as result:
        question.press("Enter")
    assert result.value.ok, result.value.status
    assert result.value.request.post_data_json["path"] == urlsplit(page.url).path[3:]
    expect(page.locator("#assistant [role=status]")).not_to_be_empty()


def run_state(browser, base, axe, output, slug, locale, theme, width, publication):
    label = f"{slug}-{locale}-{theme}-{width}"
    row = {"case": slug, "locale": locale, "theme": theme, "width": width}
    context = browser.new_context(
        locale="ar-PS" if locale == "ar" else "en-US", color_scheme=theme,
        viewport={"width": width, "height": 900}, reduced_motion="reduce",
    )
    try:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        path = f"/work/{slug}"
        route = f"{base}/{locale}{path}"
        response = page.goto(route)
        assert response and response.status == 200
        assert_locale(page, locale, theme)
        expect(page.locator("main h1")).to_have_count(1)
        page.evaluate("document.fonts.ready")
        assert_reflow(page)
        markup = page.content()
        assert all(marker not in markup for marker in FORBIDDEN)
        has_evidence = publication and slug == "siteaware-ai"
        evidence = page.locator("[data-public-evidence]")
        expect(evidence).to_have_count(int(has_evidence))
        if has_evidence:
            expect(evidence).to_contain_text("APPROVED_CANARY")
            expect(evidence.locator('a[href="https://example.org/fixture"]')).to_have_count(1)
        else:
            assert "APPROVED_CANARY" not in markup
            expect(page.locator("#evidence")).to_have_count(0)
        check_case_details(page, slug, locale, has_evidence)
        image = f"{label}.png"
        page.screenshot(path=output / image, full_page=True, animations="disabled")
        row["screenshot"] = image
        page.add_script_tag(path=str(axe))
        row["axe"] = page.evaluate(AXE_AUDIT)
        assert row["axe"]["version"] == "4.14.1"
        row["sections"] = audit_scroll(page)
        keyboard_jump(page, "engineering")
        verify_locale_roundtrip(page, base, path, locale, theme, "engineering")
        if has_evidence:
            response = page.goto(f"{route}#{EVIDENCE_ANCHOR}")
            assert response is None or response.status == 200
            expect(page.locator(f"#{EVIDENCE_ANCHOR}")).to_be_in_viewport()
            verify_locale_roundtrip(page, base, path, locale, theme, EVIDENCE_ANCHOR)
        if slug in PILOTS and width == 390 and theme == "light":
            check_pilot_interactions(page, locale)
            row["pilotInteractions"] = True
        assert not errors, errors
        assert not row["axe"]["violations"], [issue["rule"] for issue in row["axe"]["violations"]]
        row["status"] = "passed"
    except Exception as exc:
        row.update(status="failed", error=traceback.format_exc())
    finally:
        context.close()
    print(label, row["status"], row.get("error", ""), flush=True)
    return row


def check_unknown_routes(browser, base):
    page = browser.new_page()
    rows = []
    try:
        for locale in ("en", "ar"):
            response = page.goto(f"{base}/{locale}/work/missing-project-fixture")
            status = response.status if response else None
            rows.append({"locale": locale, "httpStatus": status, "passed": status == 404})
    finally:
        page.close()
    return rows


def write_report(output, result):
    (output / "case-study-results.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8",
    )
    entries = []
    for row in result["states"]:
        label = f"{row['case']} / {row['locale']} / {row['theme']} / {row['width']} px"
        if "screenshot" in row:
            label = f'<a href="{row["screenshot"]}">{label}</a>'
        entries.append(f"<tr><td>{label}</td><td>{row['status']}</td>"
                       f"<td>{html.escape(row.get('error', ''))}</td></tr>")
    routes = ", ".join(f"{row['locale']} {row['httpStatus']}" for row in result["unknownRoutes"])
    passed = sum(row["status"] == "passed" for row in result["states"])
    title = "M06 case studies with synthetic PostgreSQL evidence" if result["syntheticEvidence"] else "M06 public case studies"
    (output / "index.html").write_text(f"""<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>{title}</title>
<style>body{{font:1rem/1.6 system-ui;max-width:70rem;margin:2rem auto;padding:0 1rem}}
table{{border-collapse:collapse}} th,td{{text-align:left;padding:.3rem .6rem;border-bottom:1px solid #ccd5e0;overflow-wrap:anywhere}}</style>
<main><h1>{title}</h1><p>{passed} of {len(entries)} rendered states passed.
Unknown project HTTP responses: {routes}.</p>
<p><a href="case-study-results.json">Detailed browser and axe results</a></p>
<table><thead><tr><th>Case and full-page screenshot</th><th>Status</th><th>Failure</th></tr></thead>
<tbody>{''.join(entries)}</tbody></table></main></html>""", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", required=True)
    parser.add_argument("--axe", type=Path, default=Path("tmp/m04-tools/node_modules/axe-core/axe.min.js"))
    parser.add_argument("--out", type=Path, default=Path("tmp/m06-case-studies/reference"))
    parser.add_argument("--publication", action="store_true", help="Use the disposable synthetic PostgreSQL publication")
    args = parser.parse_args()
    assert urlsplit(args.url).hostname in {"localhost", "127.0.0.1", "::1"}, "Use a loopback release build"
    assert hashlib.sha256(args.axe.read_bytes()).hexdigest() == AXE_SHA256, "Expected unmodified axe-core 4.14.1"
    args.out.mkdir(parents=True, exist_ok=True)
    base = args.url.rstrip("/")
    widths = (390,) if args.publication else WIDTHS
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        result = {
            "browser": browser.version, "axe": "4.14.1", "syntheticEvidence": args.publication,
            "unknownRoutes": check_unknown_routes(browser, base),
            "states": [
                run_state(browser, base, args.axe, args.out, slug, locale, theme, width, args.publication)
                for slug in SLUGS for locale in ("en", "ar") for theme in ("light", "dark") for width in widths
            ],
        }
        browser.close()
    write_report(args.out, result)
    failed = sum(row["status"] != "passed" for row in result["states"])
    print(f"{len(result['states']) - failed}/{len(result['states'])} states passed. Report: {args.out / 'index.html'}")
    if failed or any(not row["passed"] for row in result["unknownRoutes"]):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
