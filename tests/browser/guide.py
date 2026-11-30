"""Check voice-guided navigation using the published app and its local reference mode."""

import json
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from voice_call import BASE, SPEECH_FIXTURE, finish_pickup, listening


HOME = BASE + "/?lang=ar"
CASE = BASE + "/work/tebiha?lang=ar"
COMMAND = "ورّيني مشروع تبيها"
PROJECT_QUESTION = "كيف بيشتغل مشروع تبيها؟"

OBSERVE_TRANSITIONS = """
(() => {
    window.guideProbe = {transitions: 0, finished: 0};
    const fetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
        const response = await fetch(...args);
        if (new URL(response.url).pathname === "/api/assistant/chat")
            guideProbe.lastBody = response.clone().text();
        return response;
    };
    const start = document.startViewTransition?.bind(document);
    if (!start) return;
    document.startViewTransition = (...args) => {
        guideProbe.transitions++;
        const transition = start(...args);
        transition.finished.then(() => guideProbe.finished++);
        return transition;
    };
})();
"""


def open_call(browser, *, tour=False, reduced=False, mobile=False):
    context = browser.new_context(
        locale="ar-PS", reduced_motion="reduce" if reduced else "no-preference",
        viewport={"width": 390, "height": 844} if mobile else {"width": 1365, "height": 900},
    )
    page = context.new_page()
    page.add_init_script(SPEECH_FIXTURE)
    page.add_init_script(OBSERVE_TRANSITIONS)
    assert page.goto(HOME).ok
    # These scenarios intentionally test the real, credential-free reference path.
    assert page.request.get(BASE + "/api/health").json()["assistant"] == "not_configured"
    page.locator("[data-open-portfolio-assistant]").click()
    page.locator("[data-call-options]").click()
    permission = page.locator("[data-voice-tour]")
    expect(permission).not_to_be_checked()
    if tour:
        permission.check()
    page.locator("[data-voice-call]").click()
    finish_pickup(page)
    page.locator(".portfolio-guide").evaluate("""guide => {
        guideProbe.poses = [];
        new MutationObserver(() => {
            if (!guide.hidden) guideProbe.poses.push(guide.dataset.pose);
        }).observe(guide, {attributes: true, attributeFilter: ['hidden', 'data-pose']});
    }""")
    return context, page


def speak(page, question):
    page.evaluate("delete guideProbe.lastBody")
    with page.expect_response(lambda response: urlsplit(response.url).path == "/api/assistant/chat") as pending:
        page.evaluate("text => speechTest.say(text, true)", question)
    response = pending.value
    assert response.status == 200, response.status
    page.wait_for_function("Boolean(guideProbe.lastBody)")
    body = page.evaluate("guideProbe.lastBody")
    frames = [json.loads(line) for line in body.splitlines() if line]
    reply = next(frame["reply"] for frame in frames if frame["stage"] == "complete")
    data = response.request.post_data_json
    assert data["voiceCall"] is True and data["question"] == question and data["language"] == "ar"
    return data, reply


def finish_speech(page):
    page.wait_for_function("Boolean(speechTest.speaking)")
    page.evaluate("""() => {
        while (speechTest.speaking) speechTest.finishReply();
    }""")
    listening(page)


def direct_and_continue(browser, *, reduced=False):
    context, page = open_call(browser, reduced=reduced, mobile=reduced)
    page.evaluate("window.beforeGuide = document")
    _, reply = speak(page, COMMAND)
    assert reply["navigation"]["target"] == "/work/tebiha?lang=ar" and reply["confidence"] == "navigation"
    page.wait_for_url(CASE)
    heading = page.locator("main h1.guide-focus")
    expect(heading).to_contain_text("TEBIHA", ignore_case=True)
    expect(page.locator(".voice-docked [data-voice-end]")).to_be_visible()
    assert page.evaluate("window.beforeGuide === document")
    if reduced:
        assert page.evaluate("guideProbe.transitions") == 0
        expect(page.locator(".portfolio-guide")).to_be_hidden()
        assert page.evaluate("guideProbe.poses") == []
    else:
        if page.evaluate("Boolean(document.startViewTransition)"):
            page.wait_for_function("guideProbe.transitions === 1 && guideProbe.finished === 1")
            assert "lift" in page.evaluate("guideProbe.poses")
        expect(page.locator(".portfolio-guide[data-pose=point]")).to_be_visible()
    finish_speech(page)
    if not reduced:
        data, followup = speak(page, "شو تقنياته؟")
        assert data["path"] == "/work/tebiha"
        assert any(source["url"].startswith("/work/tebiha") for source in followup["sources"])
        assert followup["confidence"] == "reference"
        finish_speech(page)
        page.locator("[data-voice-expand]").click()
        expect(page.locator(".assistant-message--user p").last).to_have_text("شو تقنياته؟")
    page.locator("[data-voice-end]").click()
    assert page.evaluate("!speechTest.listening && !speechTest.speaking")
    context.close()


def explain_project(browser, *, tour, mobile=False):
    context, page = open_call(browser, tour=tour, mobile=mobile)
    _, reply = speak(page, PROJECT_QUESTION)
    assert reply["confidence"] == "reference" and reply["sources"][0]["url"].startswith("/work/tebiha")
    finish_speech(page)
    assert page.url == HOME
    if tour:
        project_title = page.locator('[data-guide-project="tebiha"] .guide-focus')
        expect(project_title).to_be_in_viewport()
        expect(page.locator(".portfolio-guide[data-pose=point]")).to_be_in_viewport()
        assert "walk" in page.evaluate("guideProbe.poses")
        expect(page.locator(".voice-docked [data-voice-end]")).to_be_visible()
        page.wait_for_function("""() => {
            const stable = guideProbe.scrollY === scrollY ? (guideProbe.stableFrames || 0) + 1 : 0;
            Object.assign(guideProbe, {scrollY, stableFrames: stable});
            return stable >= 4;
        }""")
        out = Path(__file__).resolve().parents[2] / "tmp"
        out.mkdir(exist_ok=True)
        page.screenshot(path=out / ("guide-tebiha-mobile.png" if mobile else "guide-tebiha.png"))
        covered_titles = page.evaluate("""() => {
            const avatar = document.querySelector('.guide-character').getBoundingClientRect();
            return [...document.querySelectorAll('.v2-work-row strong')].filter(title => {
                const range = document.createRange();
                range.selectNodeContents(title);
                const text = range.getBoundingClientRect();
                return text.left < avatar.right && text.right > avatar.left &&
                    text.top < avatar.bottom && text.bottom > avatar.top;
            }).map(title => title.textContent.trim());
        }""")
        assert not covered_titles, f"Guide obscures project titles: {covered_titles}"
    else:
        expect(page.locator(".guide-focus,.voice-docked")).to_have_count(0)
        expect(page.locator(".portfolio-guide")).to_be_hidden()
    assert page.evaluate("guideProbe.transitions") == 0
    page.locator("[data-voice-end]").click()
    context.close()


if __name__ == "__main__":
    assert urlsplit(BASE).hostname in {"localhost", "127.0.0.1", "::1"}, "Use a loopback reference-mode preview"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        direct_and_continue(browser)
        explain_project(browser, tour=False)
        explain_project(browser, tour=True)
        explain_project(browser, tour=True, mobile=True)
        direct_and_continue(browser, reduced=True)
        browser.close()
    print("Voice command navigation, same-document follow-up, opt-in project guide and reduced motion passed. "
          "The local assistant endpoint handled each turn. Speech devices were simulated.")
