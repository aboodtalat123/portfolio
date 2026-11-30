"""Exercise manual scroll feedback with trusted wheel, keyboard and touch input."""

import argparse
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check_pose(page, direction):
    actor = page.locator("#portfolio-scroll-companion")
    expect(actor).to_be_visible(timeout=2500)
    expect(actor).to_have_attribute("data-direction", direction)
    expect(actor.locator(".scroll-rope")).to_be_visible()
    expect(actor.locator(".guide-character")).to_be_visible()
    assert actor.evaluate("""node => {
        const rect = node.getBoundingClientRect();
        const header = document.querySelector('.site-header');
        return getComputedStyle(node).pointerEvents === 'none'
            && node.getAttribute('aria-hidden') === 'true'
            && rect.left >= 0 && rect.right <= document.documentElement.clientWidth + 1
            && rect.top >= (header?.getBoundingClientRect().bottom ?? 0)
            && rect.bottom <= innerHeight;
    }""")


def capture(page, output, name):
    assert page.evaluate("""() => {
        const companion = document.querySelector('#portfolio-scroll-companion').getBoundingClientRect();
        const overlaps = r => r.width && r.height && r.left < companion.right && r.right > companion.left
            && r.top < companion.bottom && r.bottom > companion.top;
        if ([...document.querySelectorAll('main img,main a,main button,[data-assistant-launcher]')]
            .some(e => overlaps(e.getBoundingClientRect()))) return false;
        const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (walker.nextNode()) {
            if (!walker.currentNode.textContent.trim()) continue;
            range.selectNodeContents(walker.currentNode);
            if ([...range.getClientRects()].some(overlaps)) return false;
        }
        return true;
    }"""), "The companion overlaps portfolio text or controls"
    page.screenshot(path=output / name)


def desktop(browser, base, output):
    page = browser.new_page(viewport={"width": 1440, "height": 920}, reduced_motion="no-preference")
    assert page.goto(base + "/").ok
    companion = page.locator("#portfolio-scroll-companion")
    expect(companion).to_be_hidden()
    page.mouse.move(700, 450)
    page.mouse.wheel(0, 360)
    check_pose(page, "down")
    capture(page, output, "scroll-companion-desktop.png")
    page.mouse.wheel(0, -155)
    check_pose(page, "up")
    expect(companion).to_be_hidden(timeout=2300)

    page.evaluate("scrollBy({top: 160, behavior: 'instant'})")
    expect(companion).to_be_hidden()
    assert page.goto(base + "/cv").ok
    page.keyboard.press("PageDown")
    check_pose(page, "down")
    page.locator("[data-assistant-launcher]").click()
    expect(companion).to_be_hidden()
    page.mouse.move(450, 550)
    page.mouse.wheel(0, 155)
    expect(companion).to_be_hidden()
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog")).to_be_hidden()
    assert page.goto(base + "/").ok
    page.evaluate("""async () => {
        window.companionTestTour = window.createPortfolioGuide(document.getElementById('portfolio-ai-host'));
        await window.companionTestTour.go('/#work');
    }""")
    expect(page.locator(".portfolio-guide:not([hidden])")).to_be_visible()
    page.mouse.wheel(0, -149)
    expect(companion).to_be_hidden()
    page.evaluate("companionTestTour.clear()")
    page.emulate_media(reduced_motion="reduce")
    page.mouse.wheel(0, -220)
    expect(companion).to_be_hidden()
    page.close()


def mobile(browser, base, output):
    context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                                  has_touch=True, reduced_motion="no-preference")
    page = context.new_page()
    assert page.goto(base + "/work/tebiha?lang=ar").ok
    expect(page.locator("html")).to_have_attribute("dir", "rtl")
    cdp = context.new_cdp_session(page)
    def touch(kind, y=None):
        points = [] if y is None else [{"x": 175, "y": y, "id": 1}]
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})

    touch("touchStart", 633)
    for y in [601, 565, 529, 493, 457]:
        touch("touchMove", y)
        page.wait_for_timeout(42)
    check_pose(page, "down")
    capture(page, output, "scroll-companion-mobile-ar.png")
    touch("touchEnd")
    assert page.evaluate("scrollY > 0")
    context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", "--URL", default=os.getenv("PORTFOLIO_TEST_URL", "http://127.0.0.1:5188"))
    args = parser.parse_args()
    out = Path(__file__).resolve().parents[2] / "tmp"
    out.mkdir(exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        desktop(browser, args.url.rstrip("/"), out)
        mobile(browser, args.url.rstrip("/"), out)
        browser.close()
    print("Manual scroll companion passed desktop wheel, keyboard, touch, RTL, reduced motion and chat suppression.")
