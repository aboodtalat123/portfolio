import json
import os
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("POC_FRONTEND", "http://127.0.0.1:3301")
snapshot = json.loads((Path(__file__).resolve().parents[2] / "poc/frontend/knowledge.json").read_text(encoding="utf-8"))
offline = "--offline" in sys.argv

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    for locale in ("en", "ar"):
        assert page.goto(f"{BASE}/{locale}").ok
        expect(page.locator("html")).to_have_attribute("lang", locale)
        expect(page.locator("html")).to_have_attribute("dir", "rtl" if locale == "ar" else "ltr")
        expect(page.locator("main")).to_have_attribute("dir", "rtl" if locale == "ar" else "ltr")
        for project in snapshot[locale]:
            assert page.goto(f"{BASE}/{locale}/work/{project['slug']}").ok
            expect(page.locator("h1")).to_have_text(project["title"])
            expect(page.locator("main").get_by_text(project["summary"], exact=True)).to_be_visible()

    assert page.goto(f"{BASE}/en/work/siteaware-ai").ok
    assert page.request.post(f"{BASE}/api/v1/assistant", headers={"Origin":"https://invalid.example"}, data={}).status == 403

    too_large = page.request.post(f"{BASE}/api/v1/assistant",
        headers={"Origin": BASE, "Content-Type": "application/json"},
        data={"question": "x" * (12 * 1024)})
    assert too_large.status == 413

    def ask(question):
        page.locator("#question").fill(question)
        with page.expect_response(lambda response: response.url.endswith("/api/v1/assistant")) as event:
            page.get_by_role("button", name="Send").click()
        return event.value

    response = ask("How does the architecture work?")
    if offline:
        assert response.status == 503, (response.status, response.text())
        expect(page.get_by_role("status")).to_contain_text("Assistant unavailable")
    else:
        assert response.ok, response.status
        first = response.json()
        assert any(item["id"].startswith("siteaware-ai-") for item in first["sources"])
        expect(page.locator("a[href^='/en/work/siteaware-ai']").first).to_be_visible()
        with page.expect_request(lambda request: request.url.endswith("/api/v1/assistant")) as request:
            second = ask("What are its limitations?")
        assert len(request.value.post_data_json["history"]) == 2
        assert second.ok
        assert any(item["id"].startswith("siteaware-ai-") for item in second.json()["sources"])
        assert ask("Open TEBIHA").ok
        link = page.locator("[data-navigation]")
        expect(link).to_have_attribute("href", "/en/work/tebiha")
        link.click()
        expect(page).to_have_url(f"{BASE}/en/work/tebiha")
    assert not errors, errors
    browser.close()
    print("M01-A offline PASS" if offline else "M01-A online PASS")
