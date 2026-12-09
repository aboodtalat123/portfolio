import os
import sys

from playwright.sync_api import expect, sync_playwright

BACKEND = os.getenv("M01B1_BACKEND", "http://127.0.0.1:5304")
FRONTEND = os.getenv("M01B1_FRONTEND", "http://127.0.0.1:3304")
MODE = sys.argv[1] if len(sys.argv) > 1 else "active"
ANCHOR = "evidence-verified-fixture"
FORBIDDEN = ("PRIVATE_CANARY", "PENDING_CANARY")

with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    page = browser.new_page(viewport={"width":390, "height":844})
    response = page.request.get(f"{BACKEND}/api/v1/knowledge") if MODE != "backend-offline" else None
    if MODE in ("active", "withdrawn", "fresh"):
        assert response.ok
        payload = response.json()
        assert all(canary not in response.text() for canary in FORBIDDEN)
        assert len(payload["en"]) == len(payload["ar"]) == 8
        assert len(payload["aliases"]) == 8 and len(payload["profile"]) == 2 and payload["skills"]
        assert bool(payload["evidence"]) == (MODE == "active")
        if MODE == "active":
            evidence = payload["evidence"]
            assert len(evidence) == 1
            item = evidence[0]
            project = next(project for project in payload["en"] if project["slug"] == item["projectSlug"])
            assert item["anchor"] == ANCHOR and item["projectId"] == project["id"]
            assert item["sourceUrl"] == "https://example.org/fixture" and item["sourceVersion"] == "v1"
            assert item["verifiedOn"] and item["claimEn"] and item["claimAr"] and item["limitEn"] and item["limitAr"]
            assert any(feature["id"] == "fixture-feature" for feature in payload["features"])
            assert payload["architecture"][0]["id"] == "fixture-architecture"
            rejected = page.request.post(
                f"{BACKEND}/api/v1/assistant/chat",
                data={"question": "APPROVED_CANARY", "language": "en", "path": "/work/siteaware-ai"},
                headers={"Origin": BACKEND, "X-Knowledge-Version": f"{payload['releaseId']}:{payload['digest']}"},
            )
            assert rejected.status == 403 and rejected.json()["error"] == "service_auth_required"
    if MODE == "database-offline":
        assert response.status == 503
        assert page.request.get(f"{BACKEND}/api/health").ok

    for locale in ("en", "ar"):
        assert page.goto(f"{FRONTEND}/{locale}").ok
        expect(page.locator("html")).to_have_attribute("lang", locale)
        expect(page.locator("html")).to_have_attribute("dir", "rtl" if locale == "ar" else "ltr")
        assert page.locator("article").count() == 8
        if MODE == "active":
            profile = payload["profile"][locale]
            expect(page.locator("h1")).to_have_text(profile["identity"])
            expect(page.locator(".profile-intro")).to_have_text(profile["bio"])
            for skill in payload["skills"]:
                expect(page.locator(".knowledge-skills")).to_contain_text(skill[locale])
            assert page.goto(f"{FRONTEND}/{locale}/cv").ok
            expect(page.locator("h1")).to_have_text(profile["identity"])
            for skill in payload["skills"]:
                expect(page.locator(".cv-skills")).to_contain_text(skill[locale])
        assert page.goto(f"{FRONTEND}/{locale}/work/siteaware-ai").ok
        assert all(canary not in page.content() for canary in FORBIDDEN)
        displayed = page.locator("#" + ANCHOR)
        if MODE == "fresh":
            expect(displayed).to_have_count(0)
            assert "APPROVED_CANARY" not in page.content()
            continue
        expect(displayed).to_be_visible()
        expect(displayed).to_contain_text("APPROVED_CANARY")
        expect(displayed.locator("a")).to_have_attribute("href", "https://example.org/fixture")
        assert page.locator("main").get_by_text("Synthetic feature" if locale == "en" else "ميزة اختبار").is_visible()

    assert page.goto(f"{FRONTEND}/en/work/siteaware-ai").ok
    page.locator("#question").fill("APPROVED_CANARY")
    with page.expect_response(lambda r: r.url.endswith("/api/v1/assistant")) as result:
        page.get_by_role("button", name="Send").click()
    if MODE == "active":
        assert result.value.ok, (result.value.status, result.value.text())
        reply = result.value.json()
        assert reply["sources"][0]["id"] == "verified-fixture", reply
        assert reply["sources"][0]["url"] == "/work/siteaware-ai#" + ANCHOR
        assert all(canary not in str(reply) for canary in FORBIDDEN)
        citation = page.locator(f'a[href="/en/work/siteaware-ai#{ANCHOR}"]')
        expect(citation).to_be_visible()
        citation.click()
        expect(page.locator("#" + ANCHOR)).to_be_in_viewport()
    elif MODE == "fresh":
        assert result.value.ok, (result.value.status, result.value.text())
        assert "APPROVED_CANARY" not in result.value.text()
        assert all(item["id"] != "verified-fixture" for item in result.value.json()["sources"])
    else:
        assert result.value.status == (409 if MODE == "withdrawn" else 503), result.value.status
        expect(page.get_by_role("status")).to_contain_text("out of date" if MODE == "withdrawn" else "unavailable")
        expect(page.locator(f'a[href="/en/work/siteaware-ai#{ANCHOR}"]')).to_have_count(0)
    browser.close()
    print(f"M01-B.1 evidence contract {MODE} PASS")
