window.createPortfolioCharacter = function () {
    const actor = document.createElement("div");
    actor.className = "guide-character";
    actor.innerHTML = '<i class="guide-shadow"></i><i class="guide-leg"></i><i class="guide-leg"></i><i class="guide-jacket"></i><i class="guide-arm"></i><i class="guide-arm"></i><i class="guide-face"></i>';
    return actor;
};

// A tour can only point to canonical public routes and known section anchors.
window.createPortfolioGuide = function (host) {
    const projectSlugs = host.closest("#portfolio-ai-host")?.dataset.projectSlugs ?? "";
    const projects = new Set(projectSlugs.split(" ").filter(Boolean));
    const homeSections = new Set(["#work", "#about", "#lab", "#contact"]);
    const projectSections = new Set(["#engineering", "#challenge", "#status", "#stack"]);
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const guide = document.createElement("div");
    guide.className = "portfolio-guide";
    guide.hidden = true;
    guide.setAttribute("aria-hidden", "true");
    const pointer = document.createElement("span");
    pointer.className = "guide-pointer";
    guide.append(window.createPortfolioCharacter(), pointer);
    host.append(guide);
    let turn = 0;
    let target = null;
    let timer;
    let arrivalTimer;
    let offset = { x: 0, y: 0 };
    let transition;

    function destination(raw) {
        if (typeof raw !== "string") return null;
        try {
            const url = new URL(raw, location.origin);
            if (url.origin !== location.origin || url.username || url.password || !["", "?lang=ar"].includes(url.search)) return null;
            if (url.pathname === "/") return homeSections.has(url.hash) ? url : null;
            if (["/cv", "/pitch"].includes(url.pathname)) return url.hash ? null : url;
            const slug = url.pathname.slice(6);
            return url.pathname.startsWith("/work/") && projects.has(slug) && (!url.hash || projectSections.has(url.hash)) ? url : null;
        } catch { return null; }
    }

    function clear() {
        turn++;
        clearTimeout(timer);
        clearTimeout(arrivalTimer);
        target?.classList.remove("guide-focus");
        target = null;
        guide.hidden = true;
        delete guide.dataset.size;
        transition?.skipTransition();
        transition = null;
        document.documentElement.classList.remove("guide-lifting", "guide-project-door");
        window.removeEventListener("resize", reposition);
        window.removeEventListener("scroll", position);
    }

    function position() {
        if (!target?.isConnected) return;
        const box = target.getBoundingClientRect();
        guide.style.left = Math.round(Math.max(4, Math.min(innerWidth - (guide.offsetWidth + 4), box.left + offset.x))) + "px";
        const y = box.top + offset.y;
        guide.style.top = Math.round(guide.dataset.pose === "walk" ? Math.max(74, Math.min(innerHeight - 102, y)) : y) + "px";
    }

    function choosePosition() {
        // Align with the actual words, including inline titles inside a whole grid column.
        const heading = target.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(target);
        const text = range.getBoundingClientRect();
        const candidates = [];
        for (const [width,height] of [[86,115],[66,88]]) {
            for (const x of [text.left - width - 2, text.right + 2, text.left, text.right - width, (text.left + text.right - width) / 2, 8, innerWidth - width - 8]) {
                for (const y of [text.top + (text.height - height) / 2, text.top - height - 3, text.bottom + 4]) {
                    const left = Math.max(4, Math.min(innerWidth - width - 4, x));
                    candidates.push({ left, top: y, right: left + width, bottom: y + height, width });
                }
            }
        }
        const obstacles = [];
        const walker = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            if (!walker.currentNode.textContent.trim()) continue;
            range.selectNodeContents(walker.currentNode);
            for (const rect of range.getClientRects()) {
                if (rect.bottom >= text.top - 120 && rect.top <= text.bottom + 120) obstacles.push(rect);
            }
        }
        document.querySelectorAll("main img").forEach(img => obstacles.push(img.getBoundingClientRect()));
        function score(box) {
            let covered = 0;
            for (const rect of obstacles) {
                covered += Math.max(0, Math.min(box.right, rect.right) - Math.max(box.left, rect.left)) *
                    Math.max(0, Math.min(box.bottom, rect.bottom) - Math.max(box.top, rect.top));
            }
            const dx = Math.max(text.left - box.right, box.left - text.right, 0);
            const dy = Math.max(text.top - box.bottom, box.top - text.bottom, 0);
            return covered * 100 + Math.hypot(dx, dy);
        }
        candidates.sort((a,b) => score(a) - score(b));
        const best = candidates[0];
        guide.dataset.size = best.width === 86 ? "large" : "normal";
        offset = { x: best.left - heading.left, y: best.top - heading.top };
        guide.dataset.aim = best.bottom <= text.top ? "down" : best.top >= text.bottom ? "up" : best.left < text.left ? "right" : "left";
    }

    function reposition() {
        if (target?.isConnected) { choosePosition(); position(); }
    }

    function point(element, focus) {
        target = element;
        const block = element.getBoundingClientRect();
        const travelling = block.top < 75 || block.bottom > innerHeight * .68;
        if (travelling)
            element.scrollIntoView({ block: "center", behavior: reducedMotion.matches ? "instant" : "smooth" });
        element.classList.add("guide-focus");
        if (focus) {
            if (!element.matches("a,button,[tabindex]")) element.setAttribute("tabindex", "-1");
            element.focus({ preventScroll: true });
        }
        if (!reducedMotion.matches) {
            choosePosition();
            guide.dataset.pose = travelling ? "walk" : "point";
            guide.hidden = false;
            position();
            if (travelling) arrivalTimer = setTimeout(() => { guide.dataset.pose = "point"; position(); }, 580);
            window.addEventListener("resize", reposition);
            window.addEventListener("scroll", position, { passive: true });
        }
        timer = setTimeout(clear, 3600);
    }

    function navigate(url) {
        const currentPage = url.pathname === location.pathname && url.search === location.search;
        if (currentPage) {
            if (url.href !== location.href) history.pushState(history.state, "", url.href);
            return Promise.resolve();
        }
        const blazor = window.Blazor;
        if (!blazor?.addEventListener) { location.assign(url.href); return Promise.resolve(); }
        return new Promise(resolve => {
            const done = () => {
                clearTimeout(timeout);
                blazor.removeEventListener("enhancedload", done);
                resolve();
            };
            const timeout = setTimeout(done, 3500);
            blazor.addEventListener("enhancedload", done);
            const link = document.createElement("a");
            link.href = url.href;
            link.hidden = true;
            host.append(link);
            link.click();
            link.remove();
        });
    }

    async function go(raw, { overview = false, focus = false } = {}) {
        const url = destination(raw);
        if (!url) return;
        clear();
        const id = turn;
        const slug = url.pathname.slice(6);
        if (overview && location.pathname === "/" && projects.has(slug)) {
            const row = document.querySelector(`[data-guide-project="${slug}"]`);
            if (row) { point(row.querySelector("h2,strong") ?? row, focus); return; }
        }
        const changesPage = location.pathname !== url.pathname || location.search !== url.search;
        const arrive = async () => {
            await navigate(url);
            if (id !== turn || location.pathname !== url.pathname || location.search !== url.search) return;
            const section = url.hash ? document.getElementById(url.hash.slice(1)) : null;
            const heading = section?.querySelector("h2,h1") ?? section ?? document.querySelector("main h1");
            if (heading) point(heading, focus);
        };
        if (changesPage && !reducedMotion.matches && document.startViewTransition) {
            guide.dataset.pose = "lift";
            guide.dataset.size = "arrival";
            guide.hidden = false;
            guide.style.left = Math.round((innerWidth - guide.offsetWidth) / 2) + "px";
            const dock = host.querySelector(".voice-docked:not([hidden])");
            const floor = dock?.getBoundingClientRect().top ?? innerHeight;
            guide.style.top = Math.round(Math.max(0, floor - guide.offsetHeight - 14)) + "px";
            document.documentElement.classList.add("guide-lifting");
            document.documentElement.classList.toggle("guide-project-door", projects.has(slug));
            const animation = document.startViewTransition(arrive);
            transition = animation;
            await animation.finished.catch(() => {});
            if (transition === animation) {
                document.documentElement.classList.remove("guide-lifting", "guide-project-door");
                transition = null;
                if (!target) clear();
            }
        } else await arrive();
    }
    return { go, clear, destination };
};
