// Audio belongs to the open call. The portfolio receives only final question text.
window.createPortfolioVoiceCall = function ({ panel, words, ask, cancelAnswer, setState, prepare, showGreeting }) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const synthesis = window.speechSynthesis;
    const section = document.createElement("section");
    section.className = "voice-call";
    section.setAttribute("aria-label", words("Voice call", "مكالمة صوتية"));
    section.innerHTML = `
        <div class="voice-setup">
            <button type="button" data-voice-call aria-describedby="voice-notice">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3.5 5.5c0-1.1.9-2 2-2h2l2 5-2.1 1.7a14 14 0 0 0 6.4 6.4l1.7-2.1 5 2v2a2 2 0 0 1-2 2c-8.3 0-15-6.7-15-15Z"/></svg>
                ${words("Start voice call", "ابدأ مكالمة صوتية")}
            </button>
            <select data-voice-language aria-label="${words("Call language", "لغة المكالمة")}">
                <option value="ar-PS" lang="ar">العربية</option><option value="en-US" lang="en">English</option>
            </select>
            <select data-voice-output aria-label="${words("Assistant voice", "صوت المساعد")}" hidden></select>
            <p id="voice-notice">${words("Your browser’s speech service processes the microphone. Final questions go to the assistant.", "تعالج خدمة الصوت في متصفحك كلامك، ويُرسل نصّ سؤالك للمساعد عند انتهاء دورك.")}</p>
            <p data-cloud-notice hidden>${words("Arabic replies may be sent to Azure Speech for playback.", "قد يُرسل نصّ الرد العربي إلى Azure Speech لتشغيله صوتيًا.")}</p>
            <label class="guide-permission"><input type="checkbox" data-voice-tour>${words("Point out projects as we talk", "أشِر إلى المشاريع أثناء الشرح")}</label>
        </div>
        <div class="voice-stage" hidden>
            <img class="voice-portrait" src="/media/portrait.webp" alt="" width="64" height="64">
            <div class="voice-caption" data-voice-caption dir="auto"></div>
        </div>
        <p data-voice-status role="status"></p>
        <div class="voice-controls" hidden>
            <button type="button" data-voice-expand hidden>${words("Show chat", "عرض المحادثة")}</button>
            <button type="button" data-voice-interrupt hidden>${words("Interrupt and speak", "قاطع الرد واحكِ")}</button>
            <button type="button" data-voice-mute aria-pressed="false"></button>
            <button type="button" data-voice-end>${words("End call", "إنهاء المكالمة")}</button>
        </div>`;
    panel.querySelector(".assistant-panel__header").after(section);
    const optionsButton = document.createElement("button");
    optionsButton.type = "button";
    optionsButton.className = "call-options";
    optionsButton.dataset.callOptions = "";
    optionsButton.setAttribute("aria-label", words("Voice call options", "اتصال صوتي"));
    optionsButton.title = optionsButton.getAttribute("aria-label");
    optionsButton.setAttribute("aria-controls", "portfolio-call-options");
    optionsButton.setAttribute("aria-expanded", "false");
    optionsButton.innerHTML = section.querySelector("[data-voice-call] svg").outerHTML;
    panel.querySelector(".messenger-menu").before(optionsButton);
    section.id = "portfolio-call-options";
    section.hidden = true;
    optionsButton.addEventListener("click", () => {
        panel.querySelector(".messenger-menu").open = false;
        section.hidden = !section.hidden;
        optionsButton.setAttribute("aria-expanded", String(!section.hidden));
    });
    const find = selector => section.querySelector(selector);
    const setup = find(".voice-setup");
    const controls = find(".voice-controls");
    const stage = find(".voice-stage");
    const expand = find("[data-voice-expand]");
    const start = find("[data-voice-call]");
    const end = find("[data-voice-end]");
    const language = find("[data-voice-language]");
    const outputVoice = find("[data-voice-output]");
    const mute = find("[data-voice-mute]");
    const interrupt = find("[data-voice-interrupt]");
    const status = find("[data-voice-status]");
    const caption = find("[data-voice-caption]");
    let session = null;
    let recognizer = null;
    let utterance = null;
    let watchdog = 0;
    let busy = false;
    let cloudEnabled = false;
    let cloudPlayback;

    function useCloudVoice() {
        return cloudEnabled && language.value === "ar-PS" && !outputVoice.value;
    }

    function availableVoices() {
        const locale = language.value.toLowerCase();
        const prefix = locale.split("-")[0];
        const candidates = (synthesis?.getVoices() ?? []).filter(voice =>
            voice.lang.toLowerCase().replaceAll("_", "-").split("-")[0] === prefix);
        function score(voice) {
            const lang = voice.lang.toLowerCase().replaceAll("_", "-");
            const regionalMatch = lang === locale ? 8 : /^ar-(jo|lb|sy)$/.test(lang) ? 4 : 0;
            const enhanced = /natural|neural|enhanced|premium/i.test(voice.name);
            return regionalMatch
                + (enhanced ? (prefix === "ar" && regionalMatch ? 6 : 2) : 0)
                + (voice.localService ? 1 : 0);
        }
        return candidates.sort((a, b) => score(b) - score(a));
    }

    function selectedVoice() {
        const voices = availableVoices();
        return voices.find(voice => voice.voiceURI === outputVoice.value && outputVoice.value) ?? voices[0];
    }

    function updateVoiceChoices() {
        if (session) return;
        const selection = outputVoice.value;
        const voices = availableVoices().filter(voice => voice.voiceURI);
        outputVoice.replaceChildren(new Option(words("Automatic voice", "اختيار الصوت تلقائيًا"), ""),
            ...voices.map(voice => new Option(voice.name, voice.voiceURI)));
        outputVoice.value = voices.some(voice => voice.voiceURI === selection) ? selection : "";
        outputVoice.hidden = voices.length < 2;
    }

    function availability() {
        if (!window.isSecureContext || !Recognition || !synthesis || !window.SpeechSynthesisUtterance)
            return words("Voice calls are unavailable in this browser. You can type below.", "المكالمات الصوتية غير متاحة في هذا المتصفح. يمكنك الكتابة بالأسفل.");
        if (!useCloudVoice() && !selectedVoice())
            return words("Add a device voice for the selected language, or type below.", "أضِف صوتًا للغة المختارة من إعدادات جهازك، أو اكتب سؤالك بالأسفل.");
        return "";
    }

    function refresh(message = "") {
        if (session) return;
        const reason = availability();
        start.disabled = busy || !!reason;
        status.textContent = reason || message;
    }

    function mark(state, message) {
        session.phase = state;
        section.dataset.phase = state;
        setState(state);
        status.textContent = message;
        interrupt.hidden = state !== "speaking";
        mute.hidden = !["listening", "muted"].includes(state);
        mute.setAttribute("aria-pressed", String(state === "muted"));
        mute.textContent = state === "muted" ? words("Resume microphone", "شغّل الميكروفون") : words("Mute microphone", "اكتم الميكروفون");
    }

    function stopAudio() {
        clearTimeout(watchdog);
        cloudPlayback?.abort();
        cloudPlayback = undefined;
        const engine = recognizer;
        recognizer = null;
        if (engine) {
            engine.onstart = engine.onresult = engine.onerror = engine.onend = null;
            try { engine.abort(); } catch { /* already stopped */ }
        }
        if (utterance) {
            utterance.onstart = utterance.onend = utterance.onerror = null;
            utterance = null;
            synthesis.cancel();
        }
    }

    function hangUp(message = "", focus = false) {
        if (!session) return;
        const wasThinking = session.phase === "thinking";
        session = null;
        stopAudio();
        if (wasThinking) cancelAnswer();
        panel.classList.remove("in-voice-call", "voice-docked");
        expand.hidden = true;
        stage.hidden = controls.hidden = true;
        setup.hidden = false;
        caption.textContent = "";
        delete section.dataset.phase;
        setState("available");
        refresh(message);
        if (focus) (start.disabled ? panel.querySelector("[data-assistant-close]") : start).focus();
    }

    function listen(call) {
        if (session !== call) return;
        stopAudio();
        caption.textContent = "";
        mark("listening", words("Opening microphone…", "جارٍ تشغيل الميكروفون…"));
        let finalText = "";
        function retrySilence() {
            stopAudio();
            call.silentTurns = (call.silentTurns || 0) + 1;
            if (call.silentTurns >= 5) { pause(); return; }
            watchdog = setTimeout(() => { if (session === call && call.phase === "listening") listen(call); }, 350);
        }
        try {
            const engine = new Recognition();
            recognizer = engine;
            engine.lang = language.value;
            engine.interimResults = true;
            engine.continuous = false;
            engine.maxAlternatives = 1;
            engine.onstart = () => {
                if (recognizer === engine) status.textContent = words("Listening. Ask your question.", "أسمعك. تفضّل احكِ.");
            };
            engine.onresult = event => {
                if (recognizer !== engine) return;
                const results = Array.from(event.results);
                finalText = results.filter(result => result.isFinal).map(result => result[0].transcript.trim()).join(" ").trim();
                caption.textContent = results.map(result => result[0].transcript.trim()).join(" ");
            };
            engine.onerror = event => {
                if (recognizer !== engine) return;
                if (event.error === "no-speech") {
                    retrySilence();
                    return;
                }
                const denied = ["not-allowed", "service-not-allowed"].includes(event.error);
                hangUp(denied ? words("Microphone access was denied. Allow it in browser settings or type below.", "تعذّر الحصول على إذن الميكروفون. اسمح به من إعدادات المتصفح أو اكتب بالأسفل.")
                    : words("Speech recognition is unavailable right now. Try again or type below.", "تعذّر التعرّف على الكلام. أعد المحاولة أو اكتب سؤالك."), true);
            };
            engine.onend = () => {
                if (recognizer !== engine || session !== call) return;
                recognizer = null;
                clearTimeout(watchdog);
                if (!finalText) { retrySilence(); return; }
                call.silentTurns = 0;
                void answer(call, finalText);
            };
            engine.start();
            watchdog = setTimeout(() => { if (recognizer === engine) pause(); }, 60000);
        } catch {
            hangUp(words("Could not start the microphone. You can type below.", "تعذّر تشغيل الميكروفون. يمكنك كتابة سؤالك."), true);
        }
    }

    function pause() {
        if (!session) return;
        stopAudio();
        caption.textContent = "";
        mark("muted", words("Microphone paused.", "الميكروفون مكتوم."));
    }

    async function answer(call, text) {
        mark("thinking", words("Preparing a reply…", "المساعد يحضّر ردّه…"));
        caption.textContent = "";
        const result = await ask(text, language.value.split("-")[0]);
        if (session !== call) return;
        if (!result?.speech) {
            hangUp(result?.error || words("The answer is unavailable. Try again or type below.", "تعذّر الحصول على ردّ. جرّب مجددًا أو اكتب سؤالك."), true);
            return;
        }
        speak(call, result.speech);
    }

    async function speak(call, text) {
        const voice = selectedVoice();
        if (language.value === "ar-PS") {
            text = text.replace(/\b(?:SiteAware AI|SiteAware|TEBIHA\s*·\s*تبيها|TEBIHA|Dr\. Solution|LEVEL UP POS|FairAid Gaza|FairAid|OCR|RAG)(?![A-Za-z])/gi, name => ({
                "siteaware ai": "سايت أوير",
                siteaware: "سايت أوير",
                tebiha: "تبيها",
                "dr. solution": "دكتور سولوشن",
                "level up pos": "ليفل أب",
                "fairaid gaza": "فير إيد غزة",
                fairaid: "فير إيد",
                ocr: "التعرّف الضوئي على النص",
                rag: "توليد الإجابة بالاسترجاع"
            })[name.toLowerCase()] ?? "تبيها");
        }
        if (useCloudVoice() && text.trim().length <= 700) {
            mark("speaking", words("Preparing audio…", "جارٍ تحضير الصوت…"));
            const attempt = new AbortController();
            cloudPlayback = attempt;
            const timeout = setTimeout(() => attempt.abort(new DOMException("Audio timed out", "TimeoutError")),
                Math.max(16000, 8000 + text.length * 160));
            let url;
            let audio;
            try {
                const response = await fetch("/api/assistant/speech", {
                    method: "POST", headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ question: text.replace(/[\r\n\t]+/g, " ") }), signal: attempt.signal
                });
                if (!response.ok) throw new Error("Cloud speech unavailable");
                const sound = await response.blob();
                attempt.signal.throwIfAborted();
                url = URL.createObjectURL(sound);
                audio = new Audio(url);
                await new Promise((resolve, reject) => {
                    attempt.signal.addEventListener("abort", () => reject(attempt.signal.reason), { once: true });
                    audio.onended = resolve;
                    audio.onerror = reject;
                    audio.play().catch(reject);
                });
                if (session === call && cloudPlayback === attempt) listen(call);
                return;
            } catch {
                if (session !== call || cloudPlayback !== attempt) return;
                if (audio?.currentTime > 0) { listen(call); return; }
            } finally {
                clearTimeout(timeout);
                audio?.pause();
                if (url) URL.revokeObjectURL(url);
                if (cloudPlayback === attempt) cloudPlayback = undefined;
            }
        }
        if (!voice) {
            hangUp(words("Audio unavailable. The reply is in the chat.", "تعذّر تشغيل الصوت. الرد موجود في المحادثة."), true);
            return;
        }
        // Short utterances preserve sentence pauses and avoid long-text speech engine limits.
        const chunks = text.match(/[^.!?؟\n]+[.!?؟]*/gu)?.map(part => part.trim()).filter(Boolean) ?? [];
        let index = 0;
        mark("speaking", words("Assistant speaking", "المساعد يجيبك"));
        function next() {
            if (session !== call || call.phase !== "speaking") return;
            if (index >= chunks.length) { listen(call); return; }
            try {
                const part = new SpeechSynthesisUtterance(chunks[index++].trim());
                utterance = part;
                part.voice = voice;
                part.lang = voice.lang;
                part.rate = language.value === "ar-PS" ? 0.95 : 1;
                const failed = () => {
                    if (utterance === part) hangUp(words("Audio stopped. The reply is in the chat.", "توقّف الصوت. يمكنك قراءة الجواب في المحادثة."), true);
                };
                part.onend = () => {
                    if (utterance !== part) return;
                    clearTimeout(watchdog);
                    utterance = null;
                    next();
                };
                part.onerror = failed;
                watchdog = setTimeout(failed, Math.max(12000, part.text.length * 220));
                synthesis.speak(part);
            } catch {
                hangUp(words("Could not play the reply. You can read it below.", "تعذّر تشغيل الصوت. يمكنك قراءة الرد بالأسفل."), true);
            }
        }
        next();
    }

    start.addEventListener("click", () => {
        if (session || busy || availability()) { refresh(); return; }
        prepare();
        session = { phase: "starting" };
        setup.hidden = true;
        stage.hidden = controls.hidden = false;
        panel.classList.add("in-voice-call");
        end.focus();
        const greeting = language.value === "ar-PS"
            ? "السلام عليكم، معك مساعد عبد الرحمن الذكي. شو حاب تعرف عنه؟"
            : "Hello, you’re speaking with Abd Alrahman’s AI assistant. What would you like to know about him?";
        showGreeting(greeting);
        speak(session, greeting);
    });
    end.addEventListener("click", () => hangUp(words("Call ended.", "انتهت المكالمة."), true));
    mute.addEventListener("click", () => {
        if (session?.phase === "muted") { session.silentTurns = 0; listen(session); }
        else if (session?.phase === "listening") pause();
    });
    interrupt.addEventListener("click", () => { if (session?.phase === "speaking") listen(session); });
    expand.addEventListener("click", () => {
        panel.classList.remove("voice-docked");
        expand.hidden = true;
        end.focus();
    });
    const voicesChanged = () => { updateVoiceChoices(); refresh(); };
    const hidden = () => { if (document.hidden) hangUp(); };
    const leave = () => hangUp();
    language.addEventListener("change", voicesChanged);
    synthesis?.addEventListener("voiceschanged", voicesChanged);
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", leave);
    voicesChanged();
    fetch("/api/assistant/speech").then(response => response.ok ? response.json() : null)
        .then(status => {
            cloudEnabled = status?.enabled === true;
            find("[data-cloud-notice]").hidden = !cloudEnabled;
            refresh();
        }).catch(() => {});
    return {
        hangUp,
        get tourEnabled() { return !!session && find("[data-voice-tour]").checked; },
        dock() {
            if (!session) return;
            panel.classList.add("voice-docked");
            expand.hidden = false;
        },
        setBusy(value) { busy = value; if (!session) start.disabled = busy || !!availability(); },
        dispose() {
            hangUp();
            synthesis?.removeEventListener("voiceschanged", voicesChanged);
            document.removeEventListener("visibilitychange", hidden);
            window.removeEventListener("pagehide", leave);
        }
    };
};
