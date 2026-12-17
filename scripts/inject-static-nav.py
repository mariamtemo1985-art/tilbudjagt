#!/usr/bin/env python3
"""Inject the one site navigation + footer into static HTML pages in /public.

The static policy pages (about, contact, privacy, cookies, terms, method) are
plain HTML served by Next from /public, so they cannot import the React
header. This script keeps them on the same navigation and footer as the rest
of the site. Run after editing them: python3 scripts/inject-static-nav.py
"""
import re, pathlib

NAV = [("/rabatkoder","Rabatkoder"),("/ugens-tilbud","Ugens tilbud"),("/#prissammenligning","Prissammenligning"),("/butikker","Se butikker"),("/guides","Guides"),("/about.html","Om os"),("/contact.html","Kontakt")]
FOOT = [("/rabatkoder","Rabatkoder"),("/ugens-tilbud","Ugens tilbud"),("/#prissammenligning","Prissammenligning"),("/guides","Guides"),("/butikker","Butikker"),("/about.html","Om os"),("/saadan-vaelger-vi-tilbud.html","Sådan vælger vi tilbud"),("/redaktion","Redaktion"),("/annoncering","Annoncering"),("/contact.html","Kontakt"),("/privacy.html","Privatlivspolitik"),("/vilkaar.html","Vilkår"),("/cookies.html","Cookies"),("/sitemap.xml","Sitemap")]

HEADER = ('<header class="header wrap" data-site-header="1">'
 '<a class="brand" href="/"><span class="brand-mark">◆</span><span>Tilbud<span class="brand-accent">Jagt</span><small>.dk</small></span></a>'
 '<nav class="nav" aria-label="Hovedmenu" data-site-nav="1">' + ''.join(f'<a href="{h}">{t}</a>' for h,t in NAV) + '<span><a href="/sitemap.xml">Sitemap</a></span></nav>'
 '<div class="header-actions"><a class="vip-btn" href="/vip">Tilbudsbrev</a>'
 '<button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false" onclick="var n=document.querySelector(\'.site-static .nav\');var o=n.classList.toggle(\'nav-open\');this.setAttribute(\'aria-expanded\',o)">Menu</button></div></header>')
FOOTER = ('<footer class="footer" data-site-footer="1"><div class="wrap footer-inner">'
 '<a class="brand footer-brand" href="/"><span class="brand-mark">◆</span><span>Tilbud<span class="brand-accent">Jagt</span><small>.dk</small></span></a>'
 '<p>TilbudJagt gør det lettere at finde butikker og tilbud. Links kan give os provision. Din pris ændres ikke. Tjek altid pris og vilkår hos butikken.</p>'
 '<nav aria-label="Footerlinks" data-site-footer-links="1">' + ''.join(f'<span><a href="{h}">{t}</a> · </span>' for h,t in FOOT) + '<a href="#" onclick="window.dispatchEvent(new Event(\'tilbudjagt:openconsent\'));return false;">Cookieindstillinger</a></nav>'
 '<span>Ansvarlig redaktør: Mariam · <a href="mailto:support@tilbudjagt.dk">support@tilbudjagt.dk</a></span><span>© 2026 TilbudJagt.dk</span></div></footer>')
CSS = ('<style>.site-static .header{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:14px 0}'
 '.site-static .brand{display:inline-flex;align-items:center;gap:10px;font-weight:800;font-size:20px;color:#0b3d2e;text-decoration:none}.site-static .brand-mark{width:34px;height:34px;border-radius:10px;background:#0b3d2e;color:#d8f36a;display:grid;place-items:center;font-size:15px}.site-static .brand-accent{color:#176b45}.site-static .brand small{font-weight:600;color:#5d6b61}'
 '.site-static .nav{display:flex;gap:18px;flex-wrap:wrap}.site-static .nav a{color:#18251e;font-weight:700;text-decoration:none;padding:10px 2px}.site-static .header-actions{display:flex;gap:10px;align-items:center}'
 '.site-static .vip-btn{background:#0b3d2e;color:#fff;padding:10px 14px;border-radius:999px;text-decoration:none;font-weight:700}.site-static .menu-btn{display:none;min-width:44px;min-height:44px;border:2px solid #18251e;border-radius:10px;background:#fff;color:#18251e;font-size:20px}'
 '.site-static .footer{background:#0b3d2e;color:#e8f0e9;padding:28px 0;margin-top:32px}.site-static .footer-inner{display:grid;gap:12px;max-width:1100px;margin:0 auto;padding:0 16px}.site-static .footer .brand{color:#fff}.site-static .footer a{color:#fff}.site-static .footer nav{display:flex;flex-wrap:wrap;gap:6px 4px;font-size:14px}'
 '@media (max-width:820px){.site-static .menu-btn{display:inline-flex;align-items:center;justify-content:center}.site-static .nav{display:none;width:100%;flex-direction:column;gap:2px;padding:8px 0}.site-static .nav.nav-open{display:flex}.site-static .nav a{padding:12px 4px;border-bottom:1px solid #e3e9e2}}'
 '@media (prefers-color-scheme:dark){.site-static .nav a{color:#e8f0e9;border-color:#2a3a30}.site-static .brand{color:#e8f0e9}.site-static .brand small{color:#a7b6ac}.site-static .menu-btn{background:#17211b;color:#e8f0e9;border-color:#a7b6ac}}</style>')

root = pathlib.Path(__file__).resolve().parent.parent / "public"
files = ["about.html","contact.html","privacy.html","cookies.html","vilkaar.html","saadan-vaelger-vi-tilbud.html"]
for f in files:
    p = root / f
    if not p.exists(): print("skip", f); continue
    s = p.read_text(encoding="utf8")
    if not re.search(r'<header[\s>]', s) or '<footer' not in s:
        print("no header/footer", f); continue
    s = re.sub(r'<header[\s\S]*?</header>', HEADER, s, count=1)
    s = re.sub(r'<footer[\s\S]*?</footer>', FOOTER, s, count=1)
    # Idempotent: repeated runs must not stack duplicate class attributes.
    s = re.sub(r'<body[^>]*>', '<body class="site-static">', s, count=1)
    s = re.sub(r'<style>\.site-static \.header[\s\S]*?</style>', CSS, s, count=1)
    # The .html file is the served URL; its canonical must point to itself,
    # not to the /privacy -> /privacy.html redirect.
    s = re.sub(r'<link rel="canonical" href="https://www.tilbudjagt.dk/[^"]+">', f'<link rel="canonical" href="https://www.tilbudjagt.dk/{f}">', s, count=1)
    p.write_text(s, encoding="utf8"); print("ok", f)
