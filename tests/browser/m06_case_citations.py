"""Follow exact section citations for the approved synthetic SiteAware publication."""

import os
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from m05_case_studies import NOTE_SECTIONS, fixture_note


QUESTIONS = (
    ("en", "Who are the intended users?", "audience"),
    ("ar", "ما مساهمات الفريق؟", "team"),
    ("en", "What are the published engineering decisions?", "decision"),
    ("ar", "ما الاختبارات المنشورة؟", "test"),
    ("ar", "ما القيود المعروفة؟", "limit"),
    ("ar", "ما خارطة الطريق؟", "roadmap"),
)


def check_citation(page, base, locale, question, fragment, claim):
    path = "/work/siteaware-ai"
    route = f"/{locale}{path}"
    response = page.goto(base + route)
    assert response and response.ok
    field = page.locator("#question")
    field.fill(question)
    with page.expect_response(lambda response: urlsplit(response.url).path == "/api/v1/assistant") as result:
        field.press("Enter")
    assert result.value.ok, (question, result.value.status, result.value.text())
    reply = result.value.json()
    assert claim in reply["answer"], (question, reply)
    assert reply["sources"][0]["url"] == f"{path}{'?lang=ar' if locale == 'ar' else ''}#{fragment}", (question, reply)
    citation = page.locator(f'.assistant-citations a[href="{route}#{fragment}"]')
    expect(citation).to_be_visible()
    citation.click()
    expect(page).to_have_url(f"{base}{route}#{fragment}")
    target = page.locator(f"#{fragment}")
    expect(target).to_contain_text(claim)
    expect(target).to_be_in_viewport()
    print(f"{locale} {fragment} citation PASS", flush=True)


def main():
    base = os.environ.get("M01B1_FRONTEND", "http://127.0.0.1:3307").rstrip("/")
    assert urlsplit(base).hostname in {"localhost", "127.0.0.1", "::1"}, "Use a loopback release build"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 390, "height": 900}, reduced_motion="reduce")
        for locale, question, group in QUESTIONS:
            check_citation(page, base, locale, question, NOTE_SECTIONS[group], fixture_note(group, locale))
        check_citation(page, base, "en", "What are the capabilities?", "capabilities", "Synthetic feature")
        check_citation(page, base, "en", "What is the system architecture?", "architecture", "Synthetic architecture")
        browser.close()


if __name__ == "__main__":
    main()
