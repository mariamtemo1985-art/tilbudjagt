#!/usr/bin/env python3
"""Batch 2 regression gate. Fail closed before publication; no network calls unless BASE_URL is set
(built pages are then checked for stale catalogue rows)."""
import os
import urllib.request
from pathlib import Path
from datetime import datetime, timezone, timedelta
from urllib.parse import unquote
import hashlib, json, re, sys, subprocess

ROOT = Path(__file__).resolve().parent.parent
errors = []
def require(ok, msg):
    if not ok: errors.append(msg)
def text(name): return (ROOT / name).read_text(encoding='utf-8')
def load(name): return json.loads(text(name))
now = datetime.now(timezone.utc)

css = text('app/globals.css')
for base in ('components', 'app'):
    for p in (ROOT / base).rglob('*.tsx'):
        src = p.read_text()
        for m in re.finditer(r'<a\b[\s\S]*?</a>', src):
            a = m.group(0)
            opening = re.match(r'<a\b[^>]*>', a).group(0)
            if 'data-affiliate' not in opening: continue
            href_m = re.search(r'href="([^"]*)"', opening)
            if 'href={' in opening or (href_m and href_m.group(1).startswith('/') and not href_m.group(1).startswith('//')):
                continue  # internal store detail page link, not an affiliate click
            require('className="' in opening and ('tj-affiliate-cta' in opening or 'deal-image' in opening or 'home-weekly-image' in opening or 'store-card-main' in opening or 'product-card' in opening),
                    f'{p.relative_to(ROOT)}: sponsored link lacks one visible control class')
require('a.tj-affiliate-cta{' in css and 'min-height:44px' in css and 'background:#edf4e9' in css and 'border:1px solid #a8c1ad' in css,
        'affiliate CTA is not visibly bounded or touch-sized')
static = text('public/css/consent-static.css')
for c in (css, static):
    require('.tj-consent-btn-primary{background:#f4f8f2;border-color:#cfdccd;color:#176b45}' in c,
            'Accept consent button differs from the equal choices')

products = load('content/products.json')
index = load('content/price-search.json')
deals = load('content/deals.json')
require(subprocess.run([sys.executable,str(ROOT/'scripts/preflight-batch1.py')],capture_output=True).returncode == 0, 'batch 1 regression gate failed')
policy = subprocess.run(['node', str(ROOT/'scripts/check-product-policy.mjs')], capture_output=True, text=True)
require(policy.returncode == 0, 'shared product/category policy failed: ' + policy.stderr[:400])
# Catalogue rows (content/products.json) older than 48 h are never shown as
# current: lib/products.ts (isSafeProduct) filters them out of PRODUCTS, and the
# scheduled import:feeds drops expired preserved rows. Rows that left the
# merchant feed expire this way between two scheduled refreshes (round 13,
# 30 Dec 2026: 11 gucca rows from 28 Dec). The gate therefore fails when the
# hiding policy is missing, when a row carries a future timestamp, or when a
# stale row is still rendered on a built page (BASE_URL set).
require('Date.now() - read > 48 * 60 * 60 * 1000) return false' in text('lib/products.ts'),
        'stale catalogue hiding policy missing from lib/products.ts')
stale_names = []
for row in products:
    if row.get('checkedAt'):
        delta = (now - datetime.fromisoformat(row['checkedAt'].replace('Z','+00:00'))).total_seconds()
        require(delta >= 0, 'catalogue row carries a future timestamp')
        if delta > 172800 and row.get('name'):
            stale_names.append(row['name'])
_base = os.environ.get('BASE_URL')
if _base and stale_names:
    for path in ('/', '/butikker', '/ugens-tilbud'):
        page = urllib.request.urlopen(_base + path, timeout=30).read().decode('utf-8', 'replace')
        for name in stale_names:
            require(name not in page, f'stale catalogue row «{name}» shown on {path}')
for row in index['items']:
    delta = (now - datetime.fromisoformat(row[4].replace('Z','+00:00'))).total_seconds()
    require(0 <= delta <= 172800, 'stale search row')
for deal in deals:
    require(deal['oldPrice'] > deal['price'], 'invalid deal before-price pair')
    tracked = len(re.findall(r'(?:partner-ads\.com|awin1\.com|adtraction\.com)', unquote(deal['url']), re.I))
    require(tracked == 1 and 'partnerid=58143' in deal['url'], 'deal tracking is duplicated or unowned')

for coupon in load('content/coupons.json'):
    require(bool(coupon.get('conditions')) and bool(coupon.get('exclusions')), f'{coupon["code"]}: per-code terms missing')
    require('25' not in coupon['code'] or '5 %' in coupon['conditions'], 'Matrivo25 discount ambiguity')
    expiry = re.search(r'(\d{1,2})\. (januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december) (\d{4})', coupon['expires'])
    if expiry:
        months = ['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december']
        end = datetime(int(expiry[3]), months.index(expiry[2])+1, int(expiry[1]), 23, 59, 59, tzinfo=timezone(timedelta(hours=1)))  # valid through the stated day, like the site
        require(end >= now, f'{coupon["code"]}: expired coupon remains published')

search = text('components/pages/price-search.tsx')
for c in ('setData(null)', 'id === seq.current', 'setData(null);', 'URLSearchParams', 'searchParams.set("q"', 'groups.length === 0', 'ps-controls', 'Pris før fragt'):
    require(c in search, 'search regression: '+c)
require('ps-name ps-variant' in search and 'normalize(row.name) !== normalize(group.title)' in search, 'mismatching secondary product titles are not gated')
dealslib = text('lib/deals.ts')
require('(b.oldPrice - b.price) - (a.oldPrice - a.price)' in dealslib and 'getDealsBySaving' in dealslib, 'weekly selection still discount-only')
require('getDealsBySaving(' in text('components/pages/ugens-tilbud-page.tsx'), 'weekly page no longer uses saving-sorted selection')
weekly = text('components/pages/ugens-tilbud-page.tsx')
require('99–999' not in weekly and 'mode/sport' not in weekly and 'sport-/modetest' in weekly, 'weekly criteria do not match data')
require('Lager: kontroller hos butikken.' in weekly and 'hour: "2-digit"' in dealslib, 'weekly stock/clock disclosure missing')

require('3 euro' not in text('content/guides-2026-q4.json') and '2 euro' not in text('content/guides-2026-q4.json'), 'unverified customs rate claim returned')
require('16. december 2026' not in text('content/guides-2026-q4.json'), 'hardcoded stale guide-price date returned')
require('op til 300 kroner' in text('content/guides-2026-q4.json'), 'price-bound wording excludes or overclaims the limit')
guide = text('components/pages/guide-page.tsx')
require('rel="noopener noreferrer"' in guide and 'ekstern kilde' in guide and 'dateModified: published' not in guide, 'external source or date provenance missing')
require('Article.image' not in guide and 'image: `https://www.tilbudjagt.dk${cover.src}`' in guide, 'Article image does not match unique OG cover')
# Twelve real, distinct social images: no unperformed Facebook test is claimed.
ogs = sorted((ROOT/'public/guides').glob('og-*.png'))
require(len(ogs) >= 12 and len({hashlib.sha256(p.read_bytes()).hexdigest() for p in ogs}) == len(ogs), 'guide OG images are missing or not unique')

for f in ('about.html','contact.html','privacy.html','cookies.html','vilkaar.html','saadan-vaelger-vi-tilbud.html'):
    s = text('public/'+f)
    require('mailto:support@tilbudjagt.dk' in s and re.search(r'<span>© (?:<span data-tj-year>\d{4}</span>|20\d{2}) TilbudJagt.dk</span>', s), f+': footer contact/copyright missing')
    footer = re.search(r'<footer[\s\S]*?</footer>', s)
    require(footer is not None and 'href="/sitemap.xml"' in footer[0] and re.search(r'href="/privacy(\.html)?"', footer[0]) is not None, f+': footer clean policy/sitemap link missing')
    require('aria-label="Menu"' in s and '☰' not in s and '<a href="mailto:<' not in s and '>Menu</span></button>' in s, f+': unlabeled menu or malformed mailto')
    require(re.search(r'<link rel="canonical" href="https://www.tilbudjagt.dk/[^"]+">', s) is not None, f+': canonical missing')
    require('Mariam' in s, f+': editor/address inconsistency')
    require('data-open-consent' not in s or ('/js/consent-static.js' in s and '/css/consent-static.css' in s), f+': footer cookie button without consent script')
footer_react = text('components/site-footer.tsx')
require('href="/sitemap.xml"' in footer_react and 'mailto:support@tilbudjagt.dk' in footer_react, 'React footer sitemap/contact missing')
require('/privatliv' in text('next.config.ts') and 'destination: "/privacy.html"' in text('next.config.ts'), 'old privacy URL is not redirected')
require('dateModified' not in text('app/sitemap.ts') or 'UPDATED_GUIDES' not in text('app/sitemap.ts'), 'sitemap still uses unrelated guide modification date')
require('home.newsletter' not in text('components/pages/home-page.tsx'), 'invalid newsletter token returned')
require('url || !key' in text('app/api/newsletter/route.ts') and 'subscriptionSaved: true' in text('app/api/newsletter/route.ts'), 'newsletter can claim a saved subscription without storage')
require(re.search(r'<a href="/privacy(\.html)?">Privatlivspolitik</a>', text('components/pages/home-page.tsx')) is not None, 'newsletter privacy link missing')

wf = text('.github/workflows/product-feed-refresh.yml')
require('cancel-in-progress: false' in wf, 'refresh workflow serialization (cancel-in-progress: false) missing')
require('refresh-window.mjs' in wf, 'refresh workflow no longer runs the Copenhagen window gate')
require('older than 48 h' in text('scripts/import-partner-feeds.mjs') and 'catalogueFresh' in text('scripts/import-partner-feeds.mjs'), 'feed import no longer drops expired preserved rows (they block every publication after 48 h)')
require('errors.length === FEEDS.length' in text('scripts/build-deals-from-feeds.mjs') and 'errors.length === FEEDS.length' in text('scripts/import-partner-feeds.mjs') and 'errors.length === FEEDS.length' in text('scripts/build-price-search-index.mjs'), 'refresh can publish with zero successful feeds')
require('permissions:\n  contents: write' in wf, 'refresh workflow scope was broadened')
sec = text('.github/workflows/security-monitor.yml')
require("steps.monitor.outputs.critical == 'true'" in sec and 'id: monitor' in sec and 'criticalFailure' in sec, 'monitor does not isolate genuine core outage')
require('steps.gate.outputs.refresh' not in wf.split('Copenhagen 04 or 16 local-time gate')[0].split('\n')[-3:], 'time gate may be skipped')

# Search-result pages with a query are noindex,follow; canonical stays "/".
srch = text('components/pages/price-search.tsx')
require('data-search-robots' in srch and '"noindex, follow"' in srch, 'search results with a query are not noindex,follow')
require('canonical: "/"' in text('app/layout.tsx'), 'homepage canonical changed')

# Scheduled refresh: fail-closed verify, window gate, status file, single alert.
import json as _json, os as _os, subprocess as _sp
for f in ('scripts/refresh-window.mjs', 'scripts/refresh-verify.mjs', 'scripts/refresh-status.mjs',
          'scripts/refresh-alert.mjs', 'scripts/check-refresh-schedule.mjs', 'scripts/link-gate.mjs'):
    require(_os.path.exists(_os.path.join(ROOT, f)), f + ' missing')
wf = text('.github/workflows/product-feed-refresh.yml')
require('Build the site for the whole-site gates' in wf and wf.index('Build the site for the whole-site gates') < wf.index('name: Site pages gate') and '7,37 3-4,10-16 * * *' in wf and '37 9,21-23,0-2 * * *' in wf and 'workflows: ["Security & DNS Monitor"]' in wf and 'timeout-minutes: 350' in wf and 'refresh=wait' in wf and 'refresh-verify.mjs' in wf and 'refresh-alert.mjs' in wf and 'refresh-window.mjs' in wf, 'refresh workflow gate incomplete')
require('refresh-watchdog.mjs' in text('.github/workflows/security-monitor.yml'), 'missed-window watchdog missing from Security & DNS Monitor')
require(not any(x != 'GITHUB_TOKEN' for x in re.findall(r'secrets\.([A-Z_]+)', wf)), 'refresh workflow uses a stored secret other than GITHUB_TOKEN')
status = _json.load(open(_os.path.join(ROOT, 'content/refresh-status.json')))
require('lastSuccessAt' in status and 'source' in status, 'refresh-status.json malformed')
weekly = text('components/pages/ugens-tilbud-page.tsx')
require('seneste læsning var' in weekly and 'data-weekly-status' in weekly, 'stale price-read time is shown as current on /ugens-tilbud')
gate = _sp.run(['node', 'scripts/link-gate.mjs'], cwd=str(ROOT), capture_output=True, text=True)
require(gate.returncode == 0, 'internal link gate fails: ' + gate.stderr[-400:])
gate2 = _sp.run(['node', 'scripts/check-refresh-schedule.mjs', '--offline'], cwd=str(ROOT), capture_output=True, text=True)
require(gate2.returncode == 0, 'refresh schedule gate fails: ' + gate2.stderr[-400:])

if errors:
    print('BATCH 2 BLOCKED:')
    for e in errors: print(' - '+e)
    sys.exit(1)
print(f'BATCH 2 PASS: {len(products)} catalogue rows, {len(index["items"])} dated search rows, {len(deals)} deals, {len(ogs)} distinct OG images; source files and source/read timestamps checked.')
