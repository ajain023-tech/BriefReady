"""Builds docs/BriefReady_Round2_Project.pdf from project.html.

Usage (from the repo root):
    python docs/pdf/build_pdf.py --live https://briefready.vercel.app --video https://youtu.be/...

Needs Python 3 and Playwright:  pip install playwright && playwright install chromium
"""
import argparse
import pathlib
import tempfile

from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "BriefReady_Round2_Project.pdf"

ap = argparse.ArgumentParser()
ap.add_argument("--live", default="(live link - add after deployment)")
ap.add_argument("--video", default="(optional)")
args = ap.parse_args()

html = (HERE / "project.html").read_text(encoding="utf-8")
html = html.replace("{{LIVE_URL}}", args.live).replace("{{VIDEO_URL}}", args.video)

# Write next to the template so the ../screenshots/ image paths still resolve.
with tempfile.NamedTemporaryFile("w", suffix=".html", dir=HERE, delete=False, encoding="utf-8") as f:
    f.write(html)
    tmp = pathlib.Path(f.name)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto(tmp.as_uri())
        page.wait_for_load_state("networkidle")
        page.pdf(path=str(OUT), width="1308px", height="924px", print_background=True)
        browser.close()
finally:
    tmp.unlink()
print(f"Wrote {OUT}")
