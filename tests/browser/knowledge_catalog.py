import os

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get("PORTFOLIO_TEST_URL", "http://127.0.0.1:5298").rstrip("/")
SLUGS = {
    "dr-solution", "fairaid-gaza", "level-up-pos", "reusable-site-ai",
    "siteaware-ai", "tebiha", "video-goals-extractor", "wesal-mabrouk",
}

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    for lang in ("en", "ar"):
        cards_response = page.request.get(f"{BASE}/api/projects?lang={lang}")
        assert cards_response.ok
        cards = cards_response.json()
        assert len(cards) == len(SLUGS) and {card["slug"] for card in cards} == SLUGS

        for card in cards:
            slug = card["slug"]
            detail_response = page.request.get(f"{BASE}/api/projects/{slug}?lang={lang}")
            assert detail_response.ok, slug
            detail = detail_response.json()
            assert all(detail[key] == card[key] for key in ("id", "slug", "title", "summary")), slug
            assert page.goto(f"{BASE}/work/{slug}?lang={lang}").ok, slug
            expect(page.locator("html")).to_have_attribute("dir", "rtl" if lang == "ar" else "ltr")
            expect(page.locator('meta[name="description"]')).to_have_attribute("content", detail["summary"])
            expect(page.locator("h1")).to_contain_text(detail["title"])

        print(f"{lang}: all eight case studies match project API title and summary", flush=True)
    assert not errors, errors
    browser.close()
