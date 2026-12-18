#!/usr/bin/env python3
"""Render a 1200x630 Open Graph PNG for every editorial guide.

Uses the guide's own original SVG cover plus its title, so a shared Facebook /
Messenger link shows an image specific to that guide instead of the generic
site image. Output: public/guides/og-<slug>.png. Run: python3 scripts/make-guide-og.py
"""
import asyncio, html, json, re, sys
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "guides"

OG_TITLES = {
    "indeklima-om-vinteren-paa-budget": "Indeklima om vinteren: fugt, skimmel og radon",
}

COVER_BY_SLUG = {
    "gennemskue-et-godt-tilbud": "forbrug", "sammenlign-dagligvarepriser": "dagligvarer",
    "elektroniktilbud-tjekliste": "elektronik", "affiliate-links-forklaret": "forbrug",
    "fortrydelsesret-og-retur": "forbrug", "saadan-bruger-du-en-rabatkode": "forbrug",
    "mobilabonnement-sammenlign": "elektronik", "brugt-elektronik-sikkert": "elektronik",
    "energibesparelse-derhjemme": "bolig", "hjemmekontor-paa-budget": "bolig",
    "sportstoej-og-sko": "sport", "hudpleje-rutine": "pleje",
    "legetoej-i-hverdagen": "mode", "baeredygtig-mode": "mode",
    "indretning-af-lille-lejlighed": "bolig", "hundefoder-og-kaeledyr": "kaeledyr",
    "julemad-uden-overforbrug": "dagligvarer", "julegaver-under-300-kroner": "gave", "vask-og-toerring-paa-budget": "bolig", "indeklima-om-vinteren-paa-budget": "bolig",
}

def tpl(cover: str, kicker: str, title: str, date: str) -> str:
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@600;800&display=swap');
*{{box-sizing:border-box;margin:0}}body{{width:1200px;height:630px;font-family:Inter,Arial,sans-serif;background:#0b3d2e;display:flex;color:#fff}}
.art{{width:520px;height:630px;flex:none}}.art svg{{width:100%;height:100%;display:block}}
.txt{{flex:1;padding:64px 60px 52px;display:flex;flex-direction:column;justify-content:space-between}}
.brand{{font-size:30px;font-weight:800;color:#d7ff4f}}.brand small{{color:#fff;font-weight:600;opacity:.85;margin-left:14px;font-size:22px}}
.kick{{display:inline-block;margin-top:10px;padding:8px 16px;border-radius:999px;background:#d7ff4f;color:#0b3d2e;font-size:22px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}}
h1{{font-size:52px;line-height:1.12;font-weight:800;margin-top:22px;max-height:240px;overflow:hidden}}
.foot{{font-size:22px;color:#e8f5ee;border-top:2px solid rgba(255,255,255,.25);padding-top:18px}}
</style></head><body><div class="art">{cover}</div><div class="txt">
<div><div class="brand">TilbudJagt<small>tilbudjagt.dk</small></div><span class="kick">{html.escape(kicker)}</span><h1>{html.escape(title)}</h1></div>
<div class="foot">Af Mariam, redaktør · opdateret {html.escape(date)} · guides med kilder</div></div></body></html>"""

async def main():
    guides = json.loads((ROOT / "content" / "guides-2026-q4.json").read_text())
    only = sys.argv[1:] or None
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1200, "height": 630})
        for g in guides:
            slug = g["slug"]
            if only and slug not in only:
                continue
            svg = (ROOT / "public" / "guides" / f"cover-{COVER_BY_SLUG.get(slug, 'forbrug')}.svg").read_text()
            svg = re.sub(r"<\?xml[^>]*>|<!DOCTYPE[^>]*>", "", svg).strip()
            await pg.set_content(tpl(svg, g.get("kicker", "Guide"), OG_TITLES.get(slug, g["title"]), g.get("updated", "")), wait_until="networkidle")
            await pg.screenshot(path=str(OUT / f"og-{slug}.png"))
            print("ok", slug)
        await b.close()

asyncio.run(main())
