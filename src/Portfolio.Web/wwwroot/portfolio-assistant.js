(() => {
    const translations = {
        en: {
            launcher: "Ask AI",
            eyebrow: "AI REPRESENTATIVE",
            title: "Abd Alrahman’s assistant",
            close: "Close assistant",
            context: "Using this page as context",
            noStorage: "Chat stays in this page",
            inputLabel: "Ask a question about Abd Alrahman's work",
            placeholder: "Ask about a project, skill, or service...",
            send: "Send",
            disclaimer: "Configured AI providers (Gemini or Groq) may process your question and recent chat. Avoid sensitive details.",
            welcome: "Hi \u2014 I can explain Abd Alrahman's projects, .NET work, and site-aware AI system. What would you like to know?",
            sources: "Portfolio sources",
            loading: "Reading the portfolio...",
            error: "I could not answer right now. Please try again in a moment.",
            unavailable: "The live assistant is being configured. You can still explore the project case studies.",
            rateLimit: "You have reached the short usage limit. Please wait a minute and try again.",
            tooLong: "Please keep the question under 500 characters.",
            suggestions: {
                "site-ai": "How does SiteAware work?",
                security: "What projects has he built?",
                dotnet: "Show my CV"
            }
        },
        ar: {
            launcher: "\u0627\u0633\u0623\u0644 \u0627\u0644\u0645\u0633\u0627\u0639\u062f",
            eyebrow: "\u062f\u0644\u064a\u0644 \u0627\u0644\u0628\u0648\u0631\u062a\u0641\u0648\u0644\u064a\u0648",
            title: "\u0627\u0633\u0623\u0644 \u0639\u0646 \u0623\u0639\u0645\u0627\u0644\u064a",
            close: "\u0625\u063a\u0644\u0627\u0642 \u0627\u0644\u0645\u0633\u0627\u0639\u062f",
            context: "\u064a\u0633\u062a\u062e\u062f\u0645 \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062d\u0629 \u0643\u0633\u064a\u0627\u0642",
            noStorage: "\u064a\u064f\u0631\u0633\u0644 \u0625\u0644\u0649 Gemini \u00b7 \u0644\u0627 \u064a\u064f\u062d\u0641\u0638 \u0647\u0646\u0627",
            inputLabel: "\u0627\u0643\u062a\u0628 \u0633\u0624\u0627\u0644\u064b\u0627 \u0639\u0646 \u0623\u0639\u0645\u0627\u0644 \u0639\u0628\u062f \u0627\u0644\u0631\u062d\u0645\u0646",
            placeholder: "\u0627\u0633\u0623\u0644 \u0639\u0646 \u0645\u0634\u0631\u0648\u0639 \u0623\u0648 \u0645\u0647\u0627\u0631\u0629 \u0623\u0648 \u062e\u062f\u0645\u0629...",
            send: "\u0625\u0631\u0633\u0627\u0644",
            disclaimer: "\u064a\u064f\u0631\u0633\u0644 \u0633\u0624\u0627\u0644\u0643 \u0625\u0644\u0649 Gemini. \u0644\u0627 \u062a\u0643\u062a\u0628 \u0645\u0639\u0644\u0648\u0645\u0627\u062a \u062d\u0633\u0627\u0633\u0629.",
            welcome: "\u0623\u0647\u0644\u064b\u0627 \u2014 \u0623\u0633\u062a\u0637\u064a\u0639 \u0634\u0631\u062d \u0645\u0634\u0627\u0631\u064a\u0639 \u0639\u0628\u062f \u0627\u0644\u0631\u062d\u0645\u0646 \u0648\u0623\u0639\u0645\u0627\u0644\u0647 \u0628\u0640.NET \u0648\u0646\u0638\u0627\u0645 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0645\u062f\u0631\u0643 \u0644\u0644\u0645\u0648\u0627\u0642\u0639. \u0645\u0627\u0630\u0627 \u062a\u0631\u064a\u062f \u0623\u0646 \u062a\u0639\u0631\u0641\u061f",
            sources: "\u0645\u0635\u0627\u062f\u0631 \u0645\u0646 \u0627\u0644\u0628\u0648\u0631\u062a\u0641\u0648\u0644\u064a\u0648",
            loading: "\u0623\u0631\u0627\u062c\u0639 \u0645\u062d\u062a\u0648\u0649 \u0627\u0644\u0628\u0648\u0631\u062a\u0641\u0648\u0644\u064a\u0648...",
            error: "\u062a\u0639\u0630\u0631 \u062a\u0643\u0648\u064a\u0646 \u0625\u062c\u0627\u0628\u0629 \u0627\u0644\u0622\u0646. \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649 \u0628\u0639\u062f \u0642\u0644\u064a\u0644.",
            unavailable: "\u064a\u062c\u0631\u064a \u0627\u0644\u0622\u0646 \u062a\u062c\u0647\u064a\u0632 \u0627\u0644\u0645\u0633\u0627\u0639\u062f \u0627\u0644\u062d\u064a. \u064a\u0645\u0643\u0646\u0643 \u062a\u0635\u0641\u062d \u062f\u0631\u0627\u0633\u0627\u062a \u062d\u0627\u0644\u0629 \u0627\u0644\u0645\u0634\u0627\u0631\u064a\u0639 \u0641\u064a \u0627\u0644\u0645\u0648\u0642\u0639.",
            rateLimit: "\u0648\u0635\u0644\u062a \u0625\u0644\u0649 \u062d\u062f \u0627\u0644\u0627\u0633\u062a\u062e\u062f\u0627\u0645 \u0627\u0644\u0642\u0635\u064a\u0631. \u0627\u0646\u062a\u0638\u0631 \u062f\u0642\u064a\u0642\u0629 \u062b\u0645 \u062d\u0627\u0648\u0644 \u0645\u062c\u062f\u062f\u064b\u0627.",
            tooLong: "\u0627\u062c\u0639\u0644 \u0627\u0644\u0633\u0624\u0627\u0644 \u0623\u0642\u0644 \u0645\u0646 500 \u062d\u0631\u0641.",
            suggestions: {
                "site-ai": "\u0643\u064a\u0641 \u062f\u0645\u062c\u062a \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064a \u0641\u064a \u0645\u0648\u0627\u0642\u0639 \u0642\u0627\u0626\u0645\u0629\u061f",
                security: "\u0644\u0645\u0627\u0630\u0627 \u064a\u064f\u0639\u062f \u0627\u0644\u0645\u0633\u0627\u0639\u062f \u0627\u0644\u0645\u062f\u0631\u0643 \u0644\u0644\u0645\u0648\u0642\u0639 \u0622\u0645\u0646\u064b\u0627\u061f",
                dotnet: "\u0623\u064a \u0645\u0634\u0631\u0648\u0639 \u064a\u0648\u0636\u062d \u062e\u0628\u0631\u062a\u0643 \u0641\u064a Backend \u0628\u0640.NET\u061f"
            }
        }
    };
    let initializedRoot = null;
    let disposeActiveContext = null;

    function detectQuestionLanguage(text) {
        return /[\u0600-\u06FF]/.test(text) ? "ar" : null;
    }

    function buildDOM(language) {
        const copy = translations[language];
        const root = document.createElement("aside");
        root.className = "portfolio-assistant";
        root.dataset.portfolioAssistant = "";
        root.dataset.position = "right";
        root.setAttribute("aria-label", "AI assistant");
        root.hidden = false;

        root.innerHTML =
            '<button class="assistant-launcher" type="button" data-assistant-launcher aria-controls="portfolio-assistant-panel" aria-expanded="false" title="Toggle AI assistant (Ctrl+Shift+A)">' +
            '<span class="assistant-launcher__icon" aria-hidden="true"><img src="/media/portrait.webp" width="36" height="36" alt=""></span>' +
            '<span class="assistant-launcher__label" data-assistant-launcher-label>' + copy.launcher + '</span>' +
            '<i aria-hidden="true"></i></button>' +
            '<section class="assistant-panel" id="portfolio-assistant-panel" data-assistant-panel role="dialog" aria-modal="false" aria-labelledby="portfolio-assistant-title" hidden>' +
            '<header class="assistant-panel__header">' +
            '<div>' +
            '<span class="assistant-panel__eyebrow" data-assistant-eyebrow>' + copy.eyebrow + '</span>' +
            '<h2 id="portfolio-assistant-title" data-assistant-title>' + copy.title + '</h2>' +
            '</div>' +
            '<button class="assistant-close" type="button" data-assistant-close aria-label="' + copy.close + '">\u00d7</button>' +
            '</header>' +
            '<div class="assistant-context">' +
            '<span><i aria-hidden="true"></i><span data-assistant-context-label>' + copy.context + '</span></span>' +
            '<small data-assistant-no-storage>' + copy.noStorage + '</small>' +
            '</div>' +
            '<div class="assistant-messages" data-assistant-messages role="log" aria-live="polite" aria-relevant="additions text"></div>' +
            '<div class="assistant-suggestions" data-assistant-suggestions>' +
            '<button type="button" data-assistant-suggestion="site-ai">' + copy.suggestions["site-ai"] + '</button>' +
            '<button type="button" data-assistant-suggestion="security">' + copy.suggestions.security + '</button>' +
            '<button type="button" data-assistant-suggestion="dotnet">' + copy.suggestions.dotnet + '</button>' +
            '</div>' +
            '<form class="assistant-form" data-assistant-form>' +
            '<label class="visually-hidden" for="portfolio-assistant-question" data-assistant-input-label>' + copy.inputLabel + '</label>' +
            '<textarea id="portfolio-assistant-question" data-assistant-input rows="2" maxlength="500" enterkeyhint="send" autocomplete="off" placeholder="' + copy.placeholder + '"></textarea>' +
            '<button type="submit" data-assistant-send>' +
            '<span data-assistant-send-label>' + copy.send + '</span>' +
            '<span aria-hidden="true">\u2197</span></button>' +
            '</form>' +
            '<p class="assistant-disclaimer" data-assistant-disclaimer>' + copy.disclaimer + '</p>' +
            '</section>';

        (document.getElementById("portfolio-ai-host") ?? document.body).append(root);

        root.openAssistant = () => {};
        root.closeAssistant = () => {};
        root.refreshAssistantContext = () => {};

        return root;
    }

    function initialize() {
        const language = document.documentElement.dataset.language === "ar" ? "ar" : "en";

        let root = document.querySelector("[data-portfolio-assistant]");
        if (root) {
            if (root.dataset.initialized === "true") {
                root.refreshAssistantContext?.();
                return;
            }
            if (initializedRoot && initializedRoot !== root) {
                disposeActiveContext?.();
            }
            root.dataset.initialized = "true";
            initializedRoot = root;
        } else {
            root = buildDOM(language);
            root.dataset.initialized = "true";
            initializedRoot = root;
        }

        const copy = translations[language];
        const launcher = root.querySelector("[data-assistant-launcher]");
        if (language === "ar") {
            copy.title = "مساعد عبد الرحمن";
            copy.suggestions = { "site-ai": "كيف يعمل SiteAware؟", security: "شو عنده مشاريع؟", dotnet: "ورّيني السيرة" };
        }
        const launcherLabel = root.querySelector("[data-assistant-launcher-label]");
        const panel = root.querySelector("[data-assistant-panel]");
        const closeButton = root.querySelector("[data-assistant-close]");
        const messages = root.querySelector("[data-assistant-messages]");
        const suggestions = root.querySelector("[data-assistant-suggestions]");
        const form = root.querySelector("[data-assistant-form]");
        const input = root.querySelector("[data-assistant-input]");
        const sendButton = root.querySelector("[data-assistant-send]");
        const conversation = [];
        let pending = false;
        let activeSection = window.location.hash.replace("#", "");
        let sectionObserver = null;
        let lastFocusedElement = null;

        launcherLabel.textContent = copy.launcher;
        launcher.setAttribute("aria-label", copy.title);
        root.querySelector("[data-assistant-eyebrow]").textContent = copy.eyebrow;
        root.querySelector("[data-assistant-title]").textContent = copy.title;
        closeButton.setAttribute("aria-label", copy.close);
        root.querySelector("[data-assistant-context-label]").textContent = copy.context;
        root.querySelector("[data-assistant-no-storage]").textContent = copy.noStorage;
        root.querySelector("[data-assistant-input-label]").textContent = copy.inputLabel;
        root.querySelector("[data-assistant-send-label]").textContent = copy.send;
        root.querySelector("[data-assistant-disclaimer]").textContent = copy.disclaimer;
        input.placeholder = copy.placeholder;

        root.querySelectorAll("[data-assistant-suggestion]").forEach((button) => {
            const suggestionKey = button.dataset.assistantSuggestion;
            button.textContent = copy.suggestions[suggestionKey];
            button.addEventListener("click", () => {
                input.value = copy.suggestions[suggestionKey];
                submitQuestion();
            });
        });


        const ar = language === "ar";
        copy.welcome = ar ? "هلا! أنا مساعد عبد الرحمن الذكي. شو حاب تعرف عنه؟ فينا نحكي عن مشاريعه أو أفرجيك كيف اشتغل على واحد منها." :
            "Hi, I’m Abd Alrahman’s AI assistant. What would you like to know about him? We can talk through his projects or take a look at how he built one.";
        if (ar) {
            root.querySelector("[data-assistant-eyebrow]").textContent = "ممثل بالذكاء الاصطناعي";
            root.querySelector("[data-assistant-no-storage]").textContent = "المحادثة ضمن هذه الصفحة";
            root.querySelector("[data-assistant-disclaimer]").textContent = "قد يعالج Gemini أو Groq سؤالك وسياق المحادثة حسب الإعدادات. تجنّب المعلومات الحسّاسة.";
        }
        const words = (en, arabic) => ar ? arabic : en;
        const icons = {
            back: '<path d="m14.5 5-7 7 7 7"/>',
            more: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
            mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3m-3 0h6"/>',
            send: '<path d="m3.5 10 16-6.5c.7-.3 1.2.2 1 1L17 20l-5.4-4.5-2.6 2v-4.4l7.7-6.4L7.1 12Z" fill="currentColor" stroke="none"/>'
        };
        function icon(key) {
            return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[key] + '</svg>';
        }
        const header = panel.querySelector(".assistant-panel__header");
        const portrait = document.createElement("span");
        portrait.className = "messenger-avatar";
        portrait.setAttribute("aria-hidden", "true");
        closeButton.innerHTML = icon("back");
        header.prepend(closeButton, portrait);
        header.querySelector("div").classList.add("messenger-identity");
        const menu = document.createElement("details");
        menu.className = "messenger-menu";
        const menuToggle = document.createElement("summary");
        menuToggle.setAttribute("aria-label", words("Chat options", "خيارات المحادثة"));
        menuToggle.title = menuToggle.getAttribute("aria-label");
        menuToggle.innerHTML = icon("more");
        menu.append(menuToggle);
        header.append(menu);
        const toolbar = document.createElement("div");
        toolbar.className = "assistant-tools";
        menu.append(toolbar);
        toolbar.append(panel.querySelector(".assistant-context"), panel.querySelector(".assistant-disclaimer"));
        const feedback = document.createElement("div");
        feedback.className = "messenger-feedback";
        form.before(feedback);
        const privacy = document.createElement("a");
        privacy.className = "messenger-privacy";
        privacy.href = ar ? "/privacy?lang=ar" : "/privacy";
        privacy.textContent = words("How the assistant uses your messages", "كيف يستخدم المساعد رسائلك؟");
        form.after(privacy);
        input.rows = 1;
        input.placeholder = words("Message", "اكتب رسالة");
        sendButton.innerHTML = icon("send");
        sendButton.setAttribute("aria-label", copy.send);
        sendButton.title = copy.send;
        const dateLabel = document.createElement("time");
        dateLabel.className = "chat-day";
        dateLabel.dateTime = new Date().toISOString();
        dateLabel.textContent = new Intl.DateTimeFormat(ar ? "ar-PS" : "en", { month: "long", day: "numeric" }).format(new Date());
        messages.append(dateLabel);

        function tool(label, action) {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = label;
            button.addEventListener("click", () => { menu.open = false; action(); });
            toolbar.append(button);
            return button;
        }

        let recognition;
        let requestController;
        let cancelled = false;
        let lastQuestion = "";
        let lastAnswer = "";
        let lastLanguage = language;
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const voiceStatus = document.createElement("span");
        voiceStatus.setAttribute("role", "status");

        function setState(state) {
            root.dataset.assistantState = state;
            root.querySelector("[data-assistant-eyebrow]").textContent = ({
                listening: words("Listening…", "أسمعك…"),
                thinking: words("Preparing a reply…", "يحضّر الرد…"),
                speaking: words("Speaking…", "يتحدّث…")
            })[state] || words("AI representative", "ممثل بالذكاء الاصطناعي");
            document.querySelector("[data-open-portfolio-assistant]")?.setAttribute("data-assistant-state", state);
        }

        function stopVoice() {
            recognition?.abort();
            if ("speechSynthesis" in window) window.speechSynthesis.cancel();
            voiceStatus.textContent = "";
            setState(pending ? "thinking" : "available");
        }

        if (SpeechRecognition) {
            const microphone = tool(words("Microphone", "الميكروفون"), () => {
                if (pending || recognition) return;
                if (!window.confirm(words("Allow your browser speech service to process your microphone input?", "هل تسمح لخدمة التعرف على الكلام في متصفحك بمعالجة صوت الميكروفون؟"))) return;
                const engine = new SpeechRecognition();
                engine.lang = ar ? "ar-PS" : "en-US";
                engine.maxAlternatives = 1;
                engine.onresult = (event) => {
                    input.value = event.results[0][0].transcript.slice(0, 500);
                    input.focus();
                };
                engine.onerror = (event) => {
                    if (event.error === "aborted") return;
                    setState("error");
                    voiceStatus.textContent = words("Microphone unavailable. You can type your question.", "الميكروفون غير متاح. يمكنك كتابة سؤالك.");
                };
                engine.onend = () => {
                    recognition = undefined;
                    if (root.dataset.assistantState === "listening") {
                        voiceStatus.textContent = "";
                        setState("available");
                    }
                };
                try {
                    engine.start();
                    recognition = engine;
                    voiceStatus.textContent = words("Listening…", "أستمع الآن…");
                    setState("listening");
                } catch {
                    engine.onerror({ error: "unavailable" });
                }
            });
            microphone.className = "composer-mic";
            microphone.setAttribute("aria-label", words("Microphone", "الميكروفون"));
            microphone.title = words("Dictate a message", "إملاء رسالة");
            microphone.innerHTML = icon("mic");
            form.insertBefore(microphone, sendButton);
        }

        if ("speechSynthesis" in window && "SpeechSynthesisUtterance" in window) {
            tool(words("Read reply", "اقرأ الرد"), () => {
                if (!lastAnswer || pending) return;
                stopVoice();
                const utterance = new SpeechSynthesisUtterance(lastAnswer);
                utterance.lang = lastLanguage === "ar" ? "ar" : "en-US";
                utterance.onend = () => setState("completed");
                utterance.onerror = () => setState("available");
                setState("speaking");
                window.speechSynthesis.speak(utterance);
            });
        }

        if (SpeechRecognition || "speechSynthesis" in window) {
            tool(words("Stop voice", "أوقف الصوت"), stopVoice);
        }

        const cancelButton = tool(words("Cancel answer", "ألغِ الإجابة"), () => {
            cancelled = true;
            requestController?.abort();
        });
        cancelButton.hidden = true;
        const retryButton = tool(words("Retry", "أعد المحاولة"), () => {
            if (!lastQuestion || pending) return;
            input.value = lastQuestion;
            submitQuestion();
        });
        retryButton.hidden = true;
        tool(words("Clear chat", "امسح المحادثة"), () => {
            if (pending) return;
            stopVoice();
            conversation.length = 0;
            lastAnswer = "";
            lastQuestion = "";
            retryButton.hidden = true;
            messages.replaceChildren(dateLabel);
            suggestions.hidden = false;
            addMessage("assistant", copy.welcome);
            input.focus();
        });
        feedback.append(cancelButton, retryButton, voiceStatus);

        const guide = window.createPortfolioGuide(root);
        const call = window.createPortfolioVoiceCall({
            panel, words, setState,
            prepare: stopVoice,
            showGreeting: text => addMessage("assistant", text),
            cancelAnswer() { cancelled = true; requestController?.abort(); },
            ask: (question, locale) => submitQuestion(question, locale)
        });
        addMessage("assistant", copy.welcome);

        function openPanel() {
            if (root.hidden) return;
            lastFocusedElement = document.activeElement;
            document.querySelector("[data-open-portfolio-assistant]")?.setAttribute("aria-expanded", "true");
            if (!pending) setState("available");
            panel.hidden = false;
            launcher.setAttribute("aria-expanded", "true");
            root.classList.add("is-open");
            if (matchMedia("(pointer:fine)").matches) input.focus({ preventScroll: true });
        }

        function closePanel({ restoreFocus = true } = {}) {
            menu.open = false;
            call.hangUp();
            guide.clear();
            stopVoice();
            document.querySelector("[data-open-portfolio-assistant]")?.setAttribute("aria-expanded", "false");
            panel.hidden = true;
            launcher.setAttribute("aria-expanded", "false");
            root.classList.remove("is-open");
            if (restoreFocus) {
                const focusTarget = lastFocusedElement?.isConnected
                    ? lastFocusedElement
                    : launcher;
                focusTarget.focus();
            }
        }

        function togglePanel() {
            if (panel.hidden) openPanel();
            else closePanel();
        }

        function addMessage(role, text, sources = [], navigation = null) {
            const message = document.createElement("article");
            message.className = "assistant-message assistant-message--" + role;
            message.setAttribute("dir", "auto");

            const body = document.createElement("p");
            body.textContent = text;
            message.append(body);

            const trustedSources = sources.filter((source) => {
                if (!source || !source.url || !source.title) return false;
                try {
                    const target = new URL(source.url, window.location.origin);
                    const projectSlugs = root.closest("#portfolio-ai-host")?.dataset.projectSlugs ?? "";
                    const paths = new Set(["/", "/cv", "/pitch", ...projectSlugs.split(" ").filter(Boolean).map(slug => "/work/" + slug)]);
                    const anchors = new Set(["", "#work", "#contact", "#lab", "#challenge", "#engineering", "#status", "#stack", "#skills", "#experience", "#education", "#story-title", "#stack-title"]);
                    return target.origin === window.location.origin && paths.has(target.pathname) &&
                        anchors.has(target.hash) && ["", "?lang=ar"].includes(target.search);
                } catch {
                    return false;
                }
            });

            if (trustedSources.length > 0) {
                const sourceGroup = document.createElement("nav");
                sourceGroup.className = "assistant-sources";
                sourceGroup.setAttribute("aria-label", copy.sources);

                const label = document.createElement("span");
                label.textContent = copy.sources;
                sourceGroup.append(label);

                trustedSources.forEach((source) => {
                    const link = document.createElement("a");
                    link.href = new URL(source.url, window.location.origin).href;
                    link.textContent = source.title;
                    bindGuideLink(link);
                    sourceGroup.append(link);
                });

                message.append(sourceGroup);
            }

            if (navigation && typeof navigation.label === "string" && navigation.label.length <= 100) {
                const targets = {
                    openCv: ["/cv"],
                    openPitch: ["/pitch"],
                    openProject: ["/work/siteaware-ai", "/work/tebiha", "/work/dr-solution", "/work/level-up-pos", "/work/wesal-mabrouk", "/work/fairaid-gaza"],
                    scrollToSection: ["/#work", "/#contact", "/#lab", "/#about"]
                };
                const destination = navigation.target;
                if (typeof destination === "string" && Object.hasOwn(targets, navigation.kind) &&
                    targets[navigation.kind].some((path) => destination === path ||
                        destination === path.replace(/(#.*)?$/, "?lang=ar$1"))) {
                    const link = document.createElement("a");
                    link.className = "assistant-action";
                    link.href = destination;
                    link.textContent = navigation.label;
                    bindGuideLink(link);
                    message.append(link);
                }
            }
            const stamp = document.createElement("time");
            const now = new Date();
            stamp.className = "message-time";
            stamp.dateTime = now.toISOString();
            stamp.textContent = new Intl.DateTimeFormat(ar ? "ar-PS" : "en", { hour: "numeric", minute: "2-digit" }).format(now);
            message.append(stamp);
            messages.append(message);
            messages.scrollTop = messages.scrollHeight;
            return message;
        }

        function bindGuideLink(link) {
            link.addEventListener("click", event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                if (!guide.destination(link.href)) { closePanel({ restoreFocus: false }); return; }
                event.preventDefault();
                if (panel.classList.contains("in-voice-call")) call.dock();
                else closePanel({ restoreFocus: false });
                void guide.go(link.href, { focus: true });
            });
        }

        function addLoadingMessage() {
            const message = document.createElement("article");
            message.className = "assistant-message assistant-message--assistant assistant-message--loading";
            message.setAttribute("role", "status");

            const indicator = document.createElement("i");
            indicator.setAttribute("aria-hidden", "true");
            const label = document.createElement("span");
            label.textContent = copy.loading;
            message.append(indicator, label);
            messages.append(message);
            messages.scrollTop = messages.scrollHeight;
            return message;
        }

        async function submitQuestion(spokenQuestion, callLanguage) {
            if (pending) return;
            const voiceTurn = typeof spokenQuestion === "string";
            const question = (voiceTurn ? spokenQuestion : input.value).replace(/\s+/g, " ").trim();
            if (!question) {
                input.focus();
                return;
            }

            if (question.length > 500) {
                addMessage("assistant", copy.tooLong);
                return { error: copy.tooLong };
            }

            if (!voiceTurn) stopVoice();
            pending = true;
            call.setBusy(true);
            lastQuestion = question;
            lastLanguage = callLanguage ?? detectQuestionLanguage(question) ?? (/\p{Script=Latin}/u.test(question) ? "en" : language);
            cancelled = false;
            cancelButton.hidden = false;
            retryButton.hidden = true;
            setState("thinking");
            if (!voiceTurn) input.value = "";
            input.disabled = true;
            sendButton.disabled = true;
            suggestions.hidden = true;
            addMessage("user", question);
            const loadingMessage = addLoadingMessage();
            const priorHistory = conversation.slice(-6);
            const controller = new AbortController();
            requestController = controller;
            const timeout = window.setTimeout(() => controller.abort(), 30000);

            try {
                const response = await fetch("/api/assistant/chat", {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/x-ndjson"
                    },
                    body: JSON.stringify({
                        question,
                        language: lastLanguage,
                        voiceCall: voiceTurn,
                        path: window.location.pathname,
                        section: activeSection,
                        history: priorHistory
                    }),
                    signal: controller.signal
                });

                let streamed = "";
                const payload = response.ok ? await readAssistantReply(response, delta => {
                    controller.signal.throwIfAborted();
                    streamed += delta;
                    loadingMessage.querySelector("span").textContent = streamed;
                    messages.scrollTop = messages.scrollHeight;
                }) : {};
                controller.signal.throwIfAborted();

                loadingMessage.remove();

                if (response.status === 429) {
                    addMessage("assistant", copy.rateLimit);
                    return { error: copy.rateLimit };
                }

                if (response.status === 503) {
                    addMessage("assistant", copy.unavailable);
                    return { error: copy.unavailable };
                }

                if (payload.unavailable) {
                    retryButton.hidden = false;
                    setState("error");
                    addMessage("assistant", copy.unavailable);
                    return { error: copy.unavailable };
                }

                if (!response.ok || typeof payload.answer !== "string") {
                    retryButton.hidden = false;
                    setState("error");
                    addMessage("assistant", copy.error);
                    return { error: copy.error };
                }

                lastAnswer = payload.answer;
                const display = payload.confidence === "reference"
                    ? words("Portfolio excerpt · AI unavailable", "مقتطف من الملف · الذكاء الاصطناعي غير متاح") + "\n\n" + payload.answer
                    : payload.answer;
                const reply = addMessage("assistant", display, Array.isArray(payload.sources) ? payload.sources : [], payload.navigation);
                if (["general", "guide"].includes(payload.confidence)) {
                    const label = document.createElement("small");
                    label.className = "assistant-reply-kind";
                    label.textContent = payload.confidence === "general" ? words("General technical knowledge", "معلومة تقنية عامة") : words("Portfolio guide", "دليل الملف");
                    reply.prepend(label);
                }
                if (voiceTurn) {
                    // Only a validated command moves to another page automatically. Explanations
                    // point to a cited project when the listener has enabled the tour.
                    const command = payload.confidence === "navigation" && reply.querySelector(".assistant-action");
                    const cited = call.tourEnabled && reply.querySelector('.assistant-sources a[href*="/work/"]');
                    const url = guide.destination((command || cited)?.href);
                    if (url) {
                        url.search = ar ? "?lang=ar" : "";
                        call.dock();
                        void guide.go(url.href, { overview: !command });
                    }
                }
                if (payload.confidence !== "navigation") {
                    conversation.push(
                        { role: "user", content: question },
                        { role: "assistant", content: payload.answer, ...historySources(payload.sources) }
                    );
                    if (conversation.length > 6) conversation.splice(0, conversation.length - 6);
                }
                setState("completed");
                const spokenPrefix = lastLanguage === "ar" ? "المساعد الحي غير متاح. أقرأ من الملف المنشور. " : "Live AI is unavailable. From the published portfolio. ";
                return { speech: (payload.confidence === "reference" ? spokenPrefix : "") + payload.answer };
            } catch {
                loadingMessage.remove();
                setState(cancelled ? "available" : "error");
                retryButton.hidden = false;
                addMessage("assistant", cancelled ? words("Answer cancelled.", "أُلغيت الإجابة.") : copy.error);
            } finally {
                window.clearTimeout(timeout);
                pending = false;
                call.setBusy(false);
                requestController = undefined;
                cancelButton.hidden = true;
                input.disabled = false;
                sendButton.disabled = false;
                if (!panel.hidden && !voiceTurn) input.focus();
            }
        }

        function historySources(sources) {
            const ids = Array.isArray(sources) ? sources.map(s => s?.id).filter(id => typeof id === "string").slice(0, 3) : [];
            return ids.length ? { sourceIds: ids } : {};
        }

        launcher.addEventListener("click", () => togglePanel());
        closeButton.addEventListener("click", () => closePanel());
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            submitQuestion();
        });
        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
                event.preventDefault();
                submitQuestion();
            }
        });

        panel.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                if (menu.open) { menu.open = false; menuToggle.focus(); return; }
                closePanel();
            }
        });

        function refreshAssistantContext() {
            activeSection = window.location.hash.replace("#", "");
            sectionObserver?.disconnect();
            sectionObserver = null;
            const trackedSections = Array.from(document.querySelectorAll("main section[id]"))
                .filter((section) => ["system", "work", "about", "contact"].includes(section.id));
            if ("IntersectionObserver" in window && trackedSections.length > 0) {
                sectionObserver = new IntersectionObserver((entries) => {
                    const visible = entries
                        .filter((entry) => entry.isIntersecting)
                        .sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
                    if (visible) activeSection = visible.target.id;
                }, {
                    rootMargin: "-25% 0px -55% 0px",
                    threshold: [0, 0.1, 0.35, 0.6]
                });
                trackedSections.forEach((section) => sectionObserver.observe(section));
            }
        }

        root.openAssistant = openPanel;
        root.closeAssistant = closePanel;
        root.refreshAssistantContext = refreshAssistantContext;
        disposeActiveContext = () => { sectionObserver?.disconnect(); call.dispose(); guide.clear(); stopVoice(); };
        refreshAssistantContext();
    }

    async function readAssistantReply(response, onDelta) {
        if (!response.headers.get("content-type")?.startsWith("application/x-ndjson")) {
            return response.json();
        }

        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = "";
        let textLength = 0;
        try {
            for (;;) {
                const { value, done } = await reader.read();
                if (done) throw new Error("Assistant stream ended early");
                buffer += value;
                if (buffer.length > 24_000) throw new Error("Assistant response exceeded its limit");
                let end;
                while ((end = buffer.indexOf("\n")) >= 0) {
                    const event = JSON.parse(buffer.slice(0, end));
                    buffer = buffer.slice(end + 1);
                    if (event.stage === "delta" && typeof event.text === "string") {
                        textLength += event.text.length;
                        if (textLength > 12000) throw new Error("Assistant text exceeded its limit");
                        onDelta(event.text);
                    }
                    if (event.stage === "complete" && event.reply) return event.reply;
                    if (event.stage === "unavailable") return { unavailable: true };
                }
            }
        } finally {
            await reader.cancel().catch(() => {});
            reader.releaseLock();
        }
    }

    document.addEventListener("click", (event) => {
        const trigger = event.target.closest("[data-open-portfolio-assistant]");
        if (!trigger) return;
        document.querySelector("[data-portfolio-assistant]")?.openAssistant?.();
    });

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        const root = document.querySelector("[data-portfolio-assistant]");
        const panel = root?.querySelector("[data-assistant-panel]");
        if (panel && !panel.hidden) {
            event.preventDefault();
            root.closeAssistant?.();
        }
    });

    document.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && event.shiftKey && (event.key === "a" || event.key === "A")) {
            event.preventDefault();
            const root = document.querySelector("[data-portfolio-assistant]");
            if (!root) return;
            const panel = root.querySelector("[data-assistant-panel]");
            if (panel?.hidden) {
                root.openAssistant?.();
            } else {
                root.closeAssistant?.();
            }
        }
    });

    function start() {
        initialize();
        if (window.Blazor?.addEventListener && !window.__portfolioAssistantEnhancedLoad) {
            window.__portfolioAssistantEnhancedLoad = true;
            window.Blazor.addEventListener("enhancedload", initialize);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
        start();
    }
})();
