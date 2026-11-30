(() => {
    const host = document.getElementById("portfolio-scroll-companion");
    if (!host || host.childElementCount || !window.createPortfolioCharacter) return;

    const rig = document.createElement("div");
    rig.className = "scroll-rig";
    const rope = document.createElement("i");
    rope.className = "scroll-rope";
    rig.append(rope, window.createPortfolioCharacter());
    host.append(rig);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const scrollKeys = new Set(["PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End", " "]);
    let lastY = scrollY;
    let manualUntil = 0;
    let nextLayout = 0;
    let idleTimer;
    let lastDirection;

    function hide() {
        clearTimeout(idleTimer);
        manualUntil = 0;
        nextLayout = 0;
        host.hidden = true;
        lastY = scrollY;
    }

    function busy() {
        return reduced.matches || document.hidden ||
            Boolean(document.querySelector("[data-assistant-panel]:not([hidden]),.portfolio-guide:not([hidden]),.voice-docked,html.guide-lifting"));
    }

    function markManual(event) {
        if (!event.isTrusted || event.defaultPrevented || busy()) return;
        if (event.type === "wheel" && (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX))) return;
        if (event.type === "touchmove" && event.touches.length !== 1) return;
        if (event.type === "keydown" && (!scrollKeys.has(event.key) || event.ctrlKey || event.metaKey ||
            event.altKey || event.target.closest?.("input,textarea,select,[contenteditable=true]"))) return;
        // Wait for an actual change in page offset. A wheel over a nested panel or a key at the page edge does nothing.
        manualUntil = performance.now() + 600;
    }

    function findSpace(width, height) {
        const main = document.querySelector("main");
        if (!main) return null;
        const edge = 3;
        const right = document.documentElement.clientWidth - width - edge;
        const low = Math.max(75, (document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0) + 5);
        const high = innerHeight - height - 16;
        if (high < low || right <= edge) return null;
        const sides = document.documentElement.dir === "rtl" ? [right, edge] : [edge, right];
        const middle = Math.max(low, Math.min(high, innerHeight * .56 - height / 2));
        const candidates = [];
        for (let offset = 0; middle - offset >= low || middle + offset <= high; offset += 18) {
            const positions = offset ? [middle - offset, middle + offset] : [middle];
            for (const top of positions.filter(y => y >= low && y <= high)) {
                for (const left of sides) candidates.push({ left, top, right: left + width, bottom: top + height });
            }
        }

        // Measure only artwork, controls and the printed lines of text. Full-width paragraphs have usable whitespace.
        const obstacles = [];
        function add(rect) {
            if (rect.width && rect.height && rect.bottom >= low && rect.top <= high + height &&
                (rect.left <= edge + width + 2 || rect.right >= right - 2)) obstacles.push(rect);
        }
        document.querySelectorAll("main img, main svg, main video, main canvas, main iframe, .site-header, main a[href], main button, footer a, [data-assistant-launcher]")
            .forEach(element => add(element.getBoundingClientRect()));
        const range = document.createRange();
        for (const content of [main, document.querySelector("footer")].filter(Boolean)) {
            const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                if (!walker.currentNode.textContent.trim()) continue;
                range.selectNodeContents(walker.currentNode);
                for (const rect of range.getClientRects()) add(rect);
            }
        }
        return candidates.find(box => obstacles.every(rect =>
            box.right + 2 <= rect.left || box.left >= rect.right + 2 ||
            box.bottom + 2 <= rect.top || box.top >= rect.bottom + 2));
    }

    function scrolled() {
        const now = performance.now();
        const offset = scrollY - lastY;
        lastY = scrollY;
        if (!offset || now > manualUntil) return;
        if (busy()) { hide(); return; }
        const direction = offset > 0 ? "down" : "up";
        if (now >= nextLayout || direction !== lastDirection) {
            nextLayout = now + 80;
            lastDirection = direction;
            const scale = innerWidth < 600 ? .7 : innerWidth < 1100 ? .9 : 1.08;
            const spot = findSpace(66 * scale, 112 * scale);
            host.hidden = !spot;
            if (spot) {
                host.dataset.direction = direction;
                host.style.setProperty("--rig-scale", scale);
                host.style.left = Math.round(spot.left) + "px";
                host.style.top = Math.round(spot.top) + "px";
            }
        }
        clearTimeout(idleTimer);
        idleTimer = setTimeout(hide, 690);
    }

    window.addEventListener("wheel", markManual, { passive: true });
    window.addEventListener("touchmove", markManual, { passive: true });
    window.addEventListener("keydown", markManual);
    window.addEventListener("scroll", scrolled, { passive: true });
    window.addEventListener("pointerdown", hide, { passive: true });
    window.addEventListener("resize", hide);
    window.addEventListener("pagehide", hide);
    window.addEventListener("hashchange", hide);
    document.addEventListener("visibilitychange", hide);
    reduced.addEventListener("change", hide);
    const assistantHost = document.getElementById("portfolio-ai-host");
    if (assistantHost) new MutationObserver(() => { if (!host.hidden && busy()) hide(); })
        .observe(assistantHost, { attributes: true, subtree: true, attributeFilter: ["class", "hidden"] });
})();
