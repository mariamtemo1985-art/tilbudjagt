#!/usr/bin/env python3
"""Batch 1 legal/trust/refresh gate. Exit 1 blocks publication."""
from pathlib import Path
from datetime import datetime, timezone, timedelta
from urllib.parse import unquote, urlparse
import json, re, sys

ROOT = Path(__file__).resolve().parent.parent
errors = []
def require(ok, message):
    if not ok: errors.append(message)
def text(name): return (ROOT / name).read_text(encoding='utf-8')
def load(name): return json.loads(text(name))
now = datetime.now(timezone.utc)
DATE = '17. december 2026'

# Five legal pages, one H1, one matching visible review date and readable tables.
legal = {'privacy.html': 'Privatlivspolitik', 'cookies.html': 'Cookiepolitik',
         'vilkaar.html': 'Vilkår for brug', 'about.html': 'Om TilbudJagt.dk',
         'contact.html': 'Kontakt og support'}
for name, heading in legal.items():
    s = text('public/' + name)
    require(s.count('<h1') == 1 and f'<h1>{heading}</h1>' in s, f'{name}: missing/duplicate H1')
    require(f'Senest opdateret: <time datetime="2026-12-17">{DATE}</time>' in s, f'{name}: review date missing')
    require('overflow-x:auto' in s and 'tj-legal-table-hint' in s, f'{name}: mobile table wrapper/hint missing')
    if '<table' in s:
        require('white-space:normal!important' in s and 'overflow-wrap:anywhere' in s, f'{name}: table clipping risk')
        require(s.count('tj-legal-table-wrap') >= s.count('<table'), f'{name}: table not wrapped')
    require(not re.search(r'(?:CVR|cvr-nr|cvr nummer)\s*[:.]?\s*\d{8}', s), f'{name}: unissued CVR exposed')
    require(not re.search(r'(?i)Vandmølle|Vandmoelle|8723', s), f'{name}: private address exposed')
    for email in re.findall(r'[\w.+-]+@[\w.-]+\.[a-z]{2,}', s):
        require(email == 'support@tilbudjagt.dk', f'{name}: unexpected public email {email}')
    require('Mariam' in s, f'{name}: responsible editor missing')
    if name == 'about.html':
        for banned in ('Jesper', 'Morten', 'Maria ', 'Christopher'):
            require(banned not in s, f'{name}: unexpected person {banned}')
require('const LEGAL_DATE = new Date("2026-12-17T00:00:00+01:00");' in text('app/sitemap.ts'), 'sitemap legal date mismatch')

# All affiliate anchors must carry rel=sponsored and a link-local disclosure.
sponsored = 0
for base in ('components', 'app'):
    for p in (ROOT / base).rglob('*.tsx'):
        s = p.read_text()
        for m in re.finditer(r'<a\b[^>]*>', s, re.S):
            tag = m.group(0)
            if 'rel="sponsored' not in tag: continue
            sponsored += 1
            require('data-affiliate="1"' in tag or 'data-affiliate={partner' in tag or 'data-affiliate={store.status' in tag,
                    f'{p.relative_to(ROOT)}: sponsored anchor missing disclosure marker')
            require('sponsored' in tag and 'nofollow' in tag and 'noopener' in tag,
                    f'{p.relative_to(ROOT)}: commercial rel incomplete')
            require('target="_blank"' in tag, f'{p.relative_to(ROOT)}: commercial link missing safe new tab')
require(sponsored >= 14, 'affiliate link coverage unexpectedly incomplete')
css = text('app/globals.css')
require('content:"Reklamelink"' in css and 'a[data-affiliate="1"]::after' in css,
        'affiliate disclosure is not visibly attached to link')
for name in ('components/pages/home-page.tsx', 'components/pages/price-search.tsx',
             'components/pages/ugens-tilbud-page.tsx', 'components/pages/rabatkoder-page.tsx',
             'app/butikker/[slug]/store-detail.tsx', 'app/tilbud/[slug]/page.tsx'):
    s = text(name)
    for m in re.finditer(r'<a\b[^>]*>', s, re.S):
        tag = m.group(0)
        if re.search(r'href=\{(?:deal|coupon|product|r|row)\.url\}', tag):
            require('sponsored' in tag and 'nofollow' in tag and 'data-affiliate' in tag,
                    f'{name}: commercial link not labelled/noindexed')

# Tracking is one network redirect, not a redirect inside a redirect.
URL_RE = re.compile(r'https?://[^\s"<>]+')
def urls(obj):
    if isinstance(obj, dict):
        if isinstance(obj.get('url'), str): yield obj['url']
        for v in obj.values():
            if isinstance(v, list): yield from urls(v)
    elif isinstance(obj, list):
        for v in obj: yield from urls(v)
tracked = 0
for file in ('content/stores.json', 'content/deals.json', 'content/coupons.json',
             'content/price-search.json', 'content/price-comparisons.json'):
    path = ROOT / file
    if not path.exists(): continue
    for url in urls(load(file)):
        hosts = [x for x in re.findall(r'(?:partner-ads\.com|awin1\.com|adtraction\.com)', unquote(url), re.I)]
        if not hosts: continue
        tracked += 1
        require(len(hosts) == 1, f'{file}: double tracking redirect in {url[:100]}')
        require('partner-ads.com' not in unquote(url).lower() or 'partnerid=58143' in url,
                f'{file}: publisher tracking ID missing')
require(tracked > 0, 'no tracked affiliate data found')
for store in load('content/stores.json'):
    if store.get('status') == 'partner':
        require(bool(store.get('affiliateUrl')), f"{store['slug']}: approved store lacks tracking link")

# Cookie choice: equal controls, close button, Escape, focus containment and honest wording.
s = text('components/ConsentBanner.tsx')
for label in ('Accepter alle', 'Afvis alle', 'Indstillinger', 'Luk cookiebanner', 'Escape', 'aria-modal="true"', 'closeRef.current?.focus()'):
    require(label in s, 'cookie consent missing ' + label)
require('tj-consent-actions-save' in s and 'grid-template-columns:repeat(3,minmax(0,1fr))' in css,
        'consent choices are not equal buttons')
for name in legal:
    s = text('public/' + name)
    require(not re.search(r'<script\b[^>]*src=[^>]*(?:adsbygoogle|googletagmanager|clarity\.ms)', s),
            f'{name}: analytics/ad script in static page')
analytics = text('components/AnalyticsScripts.tsx')
require(re.search(r'if \(analytics\)\s*\{', analytics) is not None,
        'analytics is not consent-gated')
require('before AdSense approval' in text('components/ConsentBanner.tsx'), 'AdSense activation wording missing')
require('AdSense' in text('public/cookies.html') and 'AdSense' in text('public/privacy.html'),
        'AdSense policy wording missing')

# Displayed dates agree with actual content; no stale price data shown as current.
deals_meta = load('content/deals-meta.json')
deals = load('content/deals.json')
checked = datetime.fromisoformat(deals_meta['checkedAt'].replace('Z', '+00:00'))
require(timedelta(0) <= now - checked <= timedelta(hours=48), 'price-read data older than 48h or future-dated')
for deal in deals:
    require(deal.get('checkedAt') == deals_meta['checkedAt'], 'deal timestamp differs from metadata')
coupons_meta = load('content/coupons-meta.json')
coupon_date = datetime.fromisoformat(coupons_meta['checkedAt'].replace('Z', '+00:00'))
page_date = max(coupon_date, checked)
require('COUPONS_PAGE_UPDATED' in text('components/pages/rabatkoder-page.tsx'), 'coupon page date is not unified')
require('COUPONS_LINK_CHECKED' in text('components/pages/rabatkoder-page.tsx'), 'coupon link-check date missing')
require(not ('Prisen og lageret er læst' in text('components/pages/ugens-tilbud-page.tsx')), 'unverified stock guarantee remains')
require('Lager: kontroller hos butikken.' in text('components/pages/ugens-tilbud-page.tsx'), 'stock status missing on weekly cards')
require('<time className="deal-checked"' in text('components/pages/ugens-tilbud-page.tsx'), 'deal check time missing')
require('weekly' not in re.search(r'url: "https://www.tilbudjagt.dk/ugens-tilbud"[\s\S]*?priority:', text('app/sitemap.ts')).group(0),
        'weekly deal sitemap is not daily')
require('COUPONS_CHECKED_DATE}' in text('components/pages/rabatkoder-page.tsx'), 'per-code actual check date removed')
require('store-checked' not in text('app/butikker/[slug]/store-detail.tsx') and text('app/butikker/[slug]/store-detail.tsx').count('<td>{checked}</td>') == 0, 'Proshop store review date duplicated')
require('19. november 2026' not in text('public/about.html'), 'unrelated old store review date in about page')

# Daily automatic refresh is real and includes search, comparison and links.
workflow = text('.github/workflows/product-feed-refresh.yml')
require('cron: "0 3,15 * * *"' in workflow, 'feed refresh is not daily')
for step in ('npm run import:feeds', 'npm run build:deals', 'npm run build:search', 'npm run build:compare', 'npm run check:coupons:links'):
    require(step in workflow, 'daily workflow missing ' + step)
require('permissions:\n  contents: write' in workflow, 'daily workflow changed repository permissions')

# Footer terms links resolve to the existing static terms page, never a new phantom page.
for base in ('components', 'app', 'public'):
    paths = (ROOT / base).rglob('*.html') if base == 'public' else (ROOT / base).rglob('*.tsx')
    for p in paths:
        s = p.read_text()
        for link in re.findall(r'href="(/[^"]*(?:vilkaar|terms)[^"]*)"', s):
            require(link == '/vilkaar.html', f'{p.relative_to(ROOT)}: broken terms footer link {link}')
require('<h1>Vilkår for brug</h1>' in text('public/vilkaar.html'), 'terms page missing H1')

if errors:
    print('BATCH 1 BLOCKED:')
    for error in errors: print(' - ' + error)
    sys.exit(1)
print(f'BATCH 1 PASS: {len(legal)} legal pages, {sponsored} affiliate anchors, {tracked} tracked data links; price read {deals_meta["checkedAt"]}; coupon page date {page_date.isoformat()}.')
