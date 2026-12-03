"""Exercise the real call UI with deterministic browser speech and chat fixtures."""

import json
import os
import re

from playwright.sync_api import expect, sync_playwright


BASE = os.environ.get("PORTFOLIO_TEST_URL", "http://127.0.0.1:5188").rstrip("/")
FIRST_QUESTION = "شو فكرة مشروع سايت أوير؟"
FIRST_REPLY = "يساعد الزائر على فهم الصفحة الحالية."
SECOND_QUESTION = "كيف بستفيد منه؟"
SECOND_REPLY = "يمكنك سؤاله عن خطوات التنقل."

SPEECH_FIXTURE = """
(() => {
    const state = window.speechTest = {
        starts: [], spoken: [], listening: null, speaking: null, cancelled: 0
    };
    class Recognition {
        start() {
            if (state.listening || state.speaking) throw Error("Overlapping speech devices");
            state.starts.push(this.lang);
            state.listening = this;
            queueMicrotask(() => this.onstart?.());
        }
        stop() {
            if (state.listening !== this) return;
            state.listening = null;
            queueMicrotask(() => this.onend?.());
        }
        abort() { this.stop(); }
    }
    function result(transcript, isFinal) {
        const item = [{transcript, confidence: 1}];
        item.isFinal = isFinal;
        return {resultIndex: 0, results: [item]};
    }
    state.say = (transcript, isFinal) => {
        const recognizer = state.listening;
        if (!recognizer) throw Error("Microphone is closed");
        recognizer.onresult?.(result(transcript, isFinal));
        if (isFinal) recognizer.stop();
    };
    state.deny = () => {
        const recognizer = state.listening;
        recognizer.onerror?.({error: "not-allowed"});
        recognizer.stop();
    };
    state.finishReply = () => {
        const utterance = state.speaking;
        if (!utterance) throw Error("Speaker is idle");
        state.speaking = null;
        utterance.onend?.({utterance});
    };
    state.voices = [
        {name: "Default English", lang: "en-US", localService: true, default: true},
        {name: "Arabic fixture", lang: "ar-SA", localService: true, default: false}
    ];
    class Synthesis extends EventTarget {
        get speaking() { return !!state.speaking; }
        getVoices() { return state.voices; }
        speak(utterance) {
            if (state.listening || this.speaking) throw Error("Overlapping speech devices");
            state.speaking = utterance;
            state.spoken.push({text: utterance.text, language: utterance.lang, voice: utterance.voice?.lang});
            queueMicrotask(() => utterance.onstart?.({utterance}));
        }
        cancel() {
            const utterance = state.speaking;
            if (!utterance) return;
            state.speaking = null;
            state.cancelled++;
            queueMicrotask(() => utterance.onerror?.({error: "interrupted", utterance}));
        }
    }
    Object.defineProperty(window, "speechSynthesis", {configurable: true, value: new Synthesis()});
    window.SpeechSynthesisUtterance = class {constructor(text) { this.text = text; }};
    window.SpeechRecognition = Recognition;
    window.webkitSpeechRecognition = undefined;
})();
"""


def open_assistant(browser, *, supported=True):
    context = browser.new_context(locale="ar-PS", viewport={"width": 390, "height": 844})
    page = context.new_page()
    if supported:
        page.add_init_script(SPEECH_FIXTURE)
    else:
        page.add_init_script("window.SpeechRecognition = window.webkitSpeechRecognition = undefined;")
    page.on("dialog", lambda dialog: dialog.accept())
    requests = []
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def answer(route):
        question = route.request.post_data_json
        requests.append(question)
        reply = FIRST_REPLY if question["question"] == FIRST_QUESTION else SECOND_REPLY
        frames = [
            {"stage": "reading"},
            {"stage": "complete", "reply": {"answer": reply, "confidence": "grounded", "sources": []}},
        ]
        route.fulfill(
            content_type="application/x-ndjson",
            body="".join(json.dumps(frame, ensure_ascii=False) + "\n" for frame in frames),
        )

    page.route("**/api/assistant/chat", answer)
    assert page.goto(BASE + "/work/siteaware-ai?lang=ar").ok
    page.locator("[data-assistant-launcher]").click()
    expect(page.get_by_role("dialog")).to_be_visible()
    page.locator("[data-call-options]").click()
    return context, page, requests, errors


def listening(page):
    page.wait_for_function("Boolean(speechTest.listening)")
    assert page.evaluate("speechTest.listening.lang.split('-')[0]") == "ar"


def finish_pickup(page):
    page.wait_for_function("Boolean(speechTest.speaking)")
    assert page.evaluate("!speechTest.listening && speechTest.spoken[0].voice === 'ar-SA'")
    page.evaluate("() => { while (speechTest.speaking) speechTest.finishReply(); }")
    pickup = page.evaluate("speechTest.spoken.map(part => part.text).join(' ')")
    assert pickup == "السلام عليكم، معك مساعد عبد الرحمن الذكي. شو حاب تعرف عنه؟"
    page.evaluate("speechTest.spoken = []")
    listening(page)


def hear_reply(page, reply):
    page.wait_for_function("Boolean(speechTest.speaking)")
    expect(page.get_by_text(reply, exact=True)).to_be_visible()
    spoken = page.evaluate("speechTest.spoken.at(-1)")
    assert spoken["text"] == reply
    assert spoken["language"].split("-")[0] == "ar"
    assert spoken["voice"] == "ar-SA"


def turns_and_hangup(browser):
    context, page, requests, errors = open_assistant(browser)
    assert page.evaluate("speechTest.starts.length === 0 && speechTest.spoken.length === 0")
    call = page.locator("[data-voice-call]")
    expect(page.locator("[data-voice-language]")).to_have_value("ar-PS")
    call.click()
    finish_pickup(page)
    page.evaluate("text => speechTest.say(text, false)", "شو فكرة")
    expect(page.locator("[data-voice-caption]")).to_have_text("شو فكرة")
    assert requests == []
    page.evaluate("text => speechTest.say(text, true)", FIRST_QUESTION)
    hear_reply(page, FIRST_REPLY)
    page.evaluate("speechTest.finishReply()")
    listening(page)
    page.evaluate("text => speechTest.say(text, true)", SECOND_QUESTION)
    hear_reply(page, SECOND_REPLY)
    assert [request["question"] for request in requests] == [FIRST_QUESTION, SECOND_QUESTION]
    assert all(request["language"] == "ar" and request["path"] == "/work/siteaware-ai" for request in requests)
    assert all(request.get("voiceCall") is True for request in requests)
    assert requests[1]["history"] == [
        {"role": "user", "content": FIRST_QUESTION},
        {"role": "assistant", "content": FIRST_REPLY},
    ]
    page.locator("[data-voice-interrupt]").click()
    listening(page)
    assert page.evaluate("speechTest.cancelled") == 1
    page.evaluate("""() => {
        const { onresult, onend } = speechTest.listening;
        window.queuedRecognitionEvents = () => {
            const item = [{transcript: 'كلام بعد إغلاق المكالمة'}];
            item.isFinal = true;
            onresult({resultIndex: 0, results: [item]});
            onend();
        };
    }""")
    page.locator("[data-voice-end]").click()
    page.wait_for_function("!speechTest.listening && !speechTest.speaking")
    starts = page.evaluate("speechTest.starts.length")
    page.evaluate("window.queuedRecognitionEvents()")
    expect(page.locator("[data-assistant-input]")).to_be_enabled()
    assert len(requests) == 2 and page.evaluate("speechTest.starts.length") == starts
    assert errors == [], errors
    context.close()


def unavailable_or_denied(browser):
    context, page, requests, errors = open_assistant(browser, supported=False)
    expect(page.locator("[data-voice-call]")).to_be_disabled()
    expect(page.locator("[data-voice-status]")).to_have_text(re.compile(r"[\u0600-\u06ff]"))
    expect(page.locator("[data-assistant-input]")).to_be_editable()
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert not requests and not errors
    context.close()

    context, page, requests, errors = open_assistant(browser)
    page.locator("[data-voice-call]").click()
    finish_pickup(page)
    page.evaluate("speechTest.deny()")
    expect(page.locator("[data-voice-end]")).to_be_hidden()
    expect(page.locator("[data-voice-status]")).to_have_text(re.compile(r"إذن|ميكروفون|الميكروفون|السماح"))
    expect(page.locator("[data-assistant-input]")).to_be_editable()
    assert page.evaluate("speechTest.starts.length === 1 && !speechTest.listening && !speechTest.speaking")
    assert not requests and not errors
    context.close()


def close_and_missing_arabic_voice(browser):
    context, page, requests, errors = open_assistant(browser)
    page.locator("[data-voice-call]").click()
    finish_pickup(page)
    page.evaluate("text => speechTest.say(text, true)", FIRST_QUESTION)
    hear_reply(page, FIRST_REPLY)
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog")).to_be_hidden()
    assert page.evaluate("speechTest.cancelled === 1 && !speechTest.listening && !speechTest.speaking")
    page.locator("[data-assistant-launcher]").click()
    expect(page.locator("[data-voice-call]")).to_be_enabled()
    assert page.evaluate("speechTest.starts.length") == 1
    assert len(requests) == 1 and not errors
    context.close()

    context, page, requests, errors = open_assistant(browser)
    page.evaluate("""() => {
        speechTest.voices = speechTest.voices.filter(voice => voice.lang === 'en-US');
        speechSynthesis.dispatchEvent(new Event('voiceschanged'));
        speechSynthesis.onvoiceschanged?.();
    }""")
    expect(page.locator("[data-voice-call]")).to_be_disabled()
    expect(page.locator("[data-voice-status]")).to_have_text(re.compile(r"صوت|أصوات"))
    assert page.evaluate("!speechTest.listening && speechTest.spoken.length === 0")
    expect(page.locator("[data-assistant-input]")).to_be_editable()
    assert not requests and not errors
    context.close()


def hangup_during_answer(browser):
    context, page, requests, errors = open_assistant(browser)
    # Deliberately deliver a response even if its signal is aborted to exercise
    # callbacks racing with a hangup, device disconnect, or a subsequent call.
    page.evaluate("""() => {
        const original = window.fetch;
        window.fetch = function(url, options) {
            if (url !== '/api/assistant/chat') return original.apply(this, arguments);
            window.fetch = original;
            window.delayedSignal = options.signal;
            return new Promise(resolve => {
                window.deliverLateReply = answer => resolve(Response.json({answer, sources: []}));
            });
        };
    }""")
    page.locator("[data-voice-call]").click()
    finish_pickup(page)
    page.evaluate("text => speechTest.say(text, true)", FIRST_QUESTION)
    page.wait_for_function("!!window.deliverLateReply")
    page.locator("[data-voice-end]").click()
    assert page.evaluate("window.delayedSignal.aborted")
    page.evaluate("""async answer => {
        window.deliverLateReply(answer);
        await new Promise(resolve => setTimeout(resolve, 0));
    }""", FIRST_REPLY)
    expect(page.get_by_text(FIRST_REPLY, exact=True)).to_have_count(0)
    assert page.evaluate("!speechTest.listening && !speechTest.speaking && speechTest.spoken.length === 0")
    expect(page.locator("[data-assistant-input]")).to_be_editable()
    assert not requests and not errors
    context.close()


def hidden_page(browser):
    context, page, requests, errors = open_assistant(browser)
    page.locator("[data-voice-call]").click()
    finish_pickup(page)
    page.evaluate("""() => {
        Object.defineProperty(document, "hidden", {configurable: true, value: true});
        Object.defineProperty(document, "visibilityState", {configurable: true, value: "hidden"});
        document.dispatchEvent(new Event("visibilitychange"));
    }""")
    page.wait_for_function("!speechTest.listening && !speechTest.speaking")
    page.evaluate("""() => {
        delete document.hidden;
        delete document.visibilityState;
        document.dispatchEvent(new Event("visibilitychange"));
    }""")
    expect(page.locator("[data-voice-end]")).to_be_hidden()
    assert page.evaluate("speechTest.starts.length") == 1
    assert not requests and not errors
    context.close()


def pause_and_resume(browser):
    context, page, requests, errors = open_assistant(browser)
    page.locator("[data-voice-call]").click()
    finish_pickup(page)
    mute = page.locator("[data-voice-mute]")
    mute.click()
    page.wait_for_function("!speechTest.listening && !speechTest.speaking")
    expect(page.locator(".voice-call")).to_have_attribute("data-phase", "muted")
    mute.click()
    listening(page)
    expect(page.locator(".voice-call")).to_have_attribute("data-phase", "listening")
    assert page.evaluate("speechTest.starts.length") == 2
    page.evaluate("speechTest.listening.onerror({error: 'no-speech'})")
    page.wait_for_function("speechTest.listening && speechTest.starts.length === 3")
    expect(page.locator(".voice-call")).to_have_attribute("data-phase", "listening")
    page.locator("[data-voice-end]").click()
    assert not requests and not errors
    context.close()


def service_outcomes(browser):
    context, page, _, errors = open_assistant(browser)
    page.route("**/api/assistant/chat", lambda route: route.fulfill(status=429, json={"error": "rate_limited"}))
    page.locator("[data-voice-call]").click()
    finish_pickup(page)
    page.evaluate("text => speechTest.say(text, true)", FIRST_QUESTION)
    expect(page.locator(".assistant-message--assistant").last).to_contain_text(re.compile(r"حد|انتظر"))
    expect(page.locator("[data-voice-end]")).to_be_hidden()
    assert page.evaluate("!speechTest.listening && !speechTest.speaking")
    expect(page.locator("[data-assistant-input]")).to_be_editable()
    assert not errors, errors
    context.close()

    context, page, _, errors = open_assistant(browser)
    page.route("**/api/assistant/chat", lambda route: route.fulfill(json={
        "answer": FIRST_REPLY, "confidence": "reference", "sources": [],
    }))
    page.locator("[data-voice-call]").click()
    finish_pickup(page)
    page.evaluate("text => speechTest.say(text, true)", FIRST_QUESTION)
    expect(page.locator(".assistant-message--assistant").last).to_contain_text(FIRST_REPLY)
    page.wait_for_function("speechTest.spoken.length > 0")
    spoken = page.evaluate("speechTest.spoken[0].text")
    assert re.search(r"مقتطف|مرجع|غير متاح", spoken), spoken
    for index in range(1, 4):
        if FIRST_REPLY in spoken:
            break
        page.evaluate("speechTest.finishReply()")
        page.wait_for_function("count => speechTest.spoken.length > count", arg=index)
        spoken += page.evaluate("speechTest.spoken.at(-1).text")
    assert FIRST_REPLY in spoken
    assert page.evaluate("speechTest.spoken.every(item => item.voice === 'ar-SA')")
    page.locator("[data-voice-end]").click()
    assert not errors, errors
    context.close()


def hangup_during_cloud_audio(browser):
    context, page, requests, errors = open_assistant(browser)
    # Reinitialize so the capability check uses the controlled transport.
    context.add_init_script("""(() => {
        const nativeFetch = window.fetch.bind(window);
        window.fetch = (url, options) => {
            if (url !== '/api/assistant/speech') return nativeFetch(url, options);
            if (!options) return Promise.resolve(Response.json({ enabled: true }));
            window.cloudSignal = options.signal;
            return new Promise(resolve => { window.finishCloud = resolve; });
        };
    })();""")
    page.reload()
    page.locator("[data-assistant-launcher]").click()
    page.locator("[data-call-options]").click()
    expect(page.locator("[data-cloud-notice]")).to_be_visible()
    page.locator("[data-voice-call]").click()
    page.wait_for_function("Boolean(window.finishCloud)")
    page.locator("[data-voice-end]").click()
    assert page.evaluate("window.cloudSignal.aborted")
    page.evaluate("""async () => {
        window.finishCloud(new Response('late audio', { headers: { 'Content-Type': 'audio/mpeg' } }));
        await new Promise(resolve => setTimeout(resolve, 0));
    }""")
    assert page.evaluate("!speechTest.listening && !speechTest.speaking")
    assert not requests and not errors
    context.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        turns_and_hangup(browser)
        unavailable_or_denied(browser)
        close_and_missing_arabic_voice(browser)
        hangup_during_cloud_audio(browser)
        hangup_during_answer(browser)
        hidden_page(browser)
        pause_and_resume(browser)
        service_outcomes(browser)
        browser.close()
    print("Arabic voice call, interruption, cleanup, permission and capability fallbacks passed "
          "(simulated microphone, voices and assistant responses).")
