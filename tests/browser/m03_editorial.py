import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

FRONTEND = os.getenv("M03_FRONTEND", "http://127.0.0.1:3306")
BACKEND = os.getenv("M03_BACKEND", "http://127.0.0.1:5306")
SLUGS = {"siteaware-ai","tebiha","dr-solution","level-up-pos","wesal-mabrouk","fairaid-gaza",
         "reusable-site-ai","video-goals-extractor"}
ROOT = Path(__file__).resolve().parents[2]

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    api = playwright.request.new_context()
    health = api.get(BACKEND + "/api/health")
    assert health.ok and health.json()["assistant"] == "not_configured"
    response = api.get(BACKEND + "/api/v1/knowledge")
    assert response.ok
    knowledge = response.json()
    assert not knowledge.get("evidence")
    for locale, width in (("en", 1440), ("ar", 390), ("ar", 320)):
        page = browser.new_page(viewport={"width":width,"height":900}, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        assert page.goto(f"{FRONTEND}/{locale}").ok
        profile = knowledge["profile"][locale]
        expect(page.locator("html")).to_have_attribute("lang", locale)
        expect(page.locator("html")).to_have_attribute("dir", "rtl" if locale == "ar" else "ltr")
        expect(page.locator("h1")).to_have_text(profile["identity"])
        expect(page.locator(".profile-intro")).to_have_text(profile["bio"])
        portrait = page.locator(".hero-portrait img")
        expect(portrait).to_be_visible()
        assert portrait.evaluate("element => element.naturalWidth > 0")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        if os.getenv("M03_SCREENSHOTS"):
            target = ROOT / "tmp" / f"m03-{locale}-{width}.png"
            target.parent.mkdir(exist_ok=True)
            page.screenshot(path=target, full_page=True)
        page.keyboard.press("Tab")
        expect(page.locator(".skip-link")).to_be_focused()
        page.keyboard.press("Enter")
        expect(page.locator("#content")).to_be_focused()
        links = {a.split("/")[-1] for a in page.locator('main a[href*="/work/"]').evaluate_all("links => links.map(link => link.getAttribute('href'))")}
        assert links == SLUGS
        assert page.locator("main article").count() == 8
        assert page.locator("main > section").count() == 8
        assert "APPROVED_CANARY" not in page.content()
        assert "site-ai-showcase.png" not in page.content()
        for project in knowledge[locale]:
            assert page.goto(f"{FRONTEND}/{locale}/work/{project['slug']}").ok
            expect(page.locator("h1")).to_have_text(project["title"])
        assert page.goto(f"{FRONTEND}/{locale}/cv").ok
        expect(page.locator("h1")).to_have_text(profile["identity"])
        pdf = page.request.get(FRONTEND + "/portfolio/technical-cv.pdf")
        assert pdf.ok and pdf.body() == (ROOT / "src/Portfolio.Web/wwwroot/files/Abdalrahman_Talat_Abu_Salem_CV.pdf").read_bytes()
        if width != 320:
            assert page.goto(f"{FRONTEND}/{locale}").ok
            page.locator("#question").fill("ما هو ملف عبد الرحمن المهني والسيرة الذاتية؟" if locale == "ar"
                                          else "What is your professional profile and CV?")
            page.locator("#representative button").click()
            expect(page.locator("#representative [role=status]")).to_contain_text("TalatAI")
            expect(page.locator(f'#representative a[href="/{locale}/cv"]')).to_be_visible()
            page.locator("#question").fill("افتح السيرة الذاتية" if locale == "ar" else "Open the technical CV")
            page.locator("#representative button").click()
            expect(page.locator("[data-navigation]")).to_have_attribute("href", f"/{locale}/cv")
            page.locator("[data-navigation]").click()
            expect(page.locator("h1")).to_have_text(profile["identity"])
        assert not errors, errors
        page.close()
        print(f"M03 {locale} {width}px homepage, eight routes, profile and CV PASS")
    browser.close()
