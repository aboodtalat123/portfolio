from pathlib import Path
from time import monotonic
from playwright.sync_api import sync_playwright, expect
import argparse
import fitz
cli=argparse.ArgumentParser()
cli.add_argument("--url", default="http://127.0.0.1:5188")
cli.add_argument("--engine", choices=["firefox", "webkit"])
args=cli.parse_args()
base=args.url
root=Path("tmp")
root.mkdir(exist_ok=True)


def check_pdf_download(page, engine, route, filename, page_count):
    assert page.goto(base + route).ok
    link = page.locator("a[download]")
    response = page.request.get(base + link.get_attribute("href"))
    assert response.ok and response.headers["content-disposition"].startswith("attachment;")
    assert response.headers["content-type"] == "application/pdf"

    started = monotonic()
    # Firefox on Windows can take around 45 seconds to dispatch a native PDF download.
    with page.expect_download(timeout=75000) as download_event:
        link.click(no_wait_after=True)
    download = download_event.value
    assert download.suggested_filename == filename
    saved_path = root / f"{engine}-{filename}"
    download.save_as(saved_path)
    assert saved_path.read_bytes() == response.body()
    with fitz.open(saved_path) as doc:
        assert len(doc) == page_count and all(sheet.get_text().strip() for sheet in doc)
        if page_count == 2:
            assert all(len(sheet.get_links()) == 4 for sheet in doc)
    print(f"{engine} {filename} saved and verified, {page_count} pages, {monotonic() - started:.1f}s", flush=True)


with sync_playwright() as p:
    for engine in ([args.engine] if args.engine else ["firefox", "webkit"]):
        b=getattr(p,engine).launch()
        page=b.new_page(viewport={"width":390,"height":844},reduced_motion="reduce")
        failures=[]
        page.on("pageerror", lambda e: failures.append(str(e)))
        assert page.goto(base + "/?lang=ar").ok
        expect(page.locator("html")).to_have_attribute("dir","rtl")
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.locator("[data-open-portfolio-assistant]").press("Enter")
        expect(page.get_by_role("dialog")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.get_by_role("dialog")).to_be_hidden()
        assert page.goto(base + "/pitch?lang=ar").ok
        page.locator('.v2-pitch-nav a[href$="#slide-5"]').click()
        expect(page.locator("#slide-5")).to_be_in_viewport()
        page.screenshot(path=root / f"{engine}-mobile-pitch.png")
        print(engine, "Arabic mobile, portrait and pitch PASS", flush=True)
        check_pdf_download(page, engine, "/cv?lang=ar", "Abd_Alrahman_Talat_Abu_Salem_Technical_CV.pdf", 2)
        check_pdf_download(page, engine, "/pitch?lang=ar", "SiteAware_AI_Pitch_AR.pdf", 14)
        check_pdf_download(page, engine, "/pitch", "SiteAware_AI_Pitch_EN.pdf", 14)
        assert not failures, failures
        b.close()
