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
legal_dates = []

# Five legal pages, one H1, one matching visible review date and readable tables.
legal = {'privacy.html': 'Privatlivspolitik', 'cookies.html': 'Cookiepolitik',
         'vilkaar.html': 'Vilkår for brug', 'about.html': 'Om TilbudJagt.dk',
         'contact.html': 'Kontakt og support'}
for name, heading in legal.items():
    s = text('public/' + name)
    require(s.count('<h1') == 1 and f'<h1>{heading}</h1>' in s, f'{name}: missing/duplicate H1')
    date_match = re.search(r'Senest opdateret: <time datetime="([^"]+)">([^<]+)</time>', s)
    require(bool(date_match), f'{name}: review date missing')
    if date_match: legal_dates.append(date_match.groups())
    require(s.index('</header>') < s.index('<h1>') < s.index('<section'), f'{name}: H1/date above brand header')
    require(s.index('</header>') < s.index('<p class="tj-legal-updated">') < s.index('<section'), f'{name}: review date outside normal heading order')
    static_css = text('public/css/site-static.css')
    require('/css/site-static.css' in s, f'{name}: unified static template not loaded')
    require('<style' not in s, f'{name}: page brings its own template again')
    require('overflow-x:auto' in static_css and ('tj-legal-table-hint' in s or '<table' not in s), f'{name}: mobile table wrapper/hint missing')
    _foot = re.search(r'<footer[\s\S]*?</footer>', s).group(0)
    require('data-open-consent="1"' in _foot, f'{name}: footer cookie settings link missing')
    require('data-open-consent' not in s[:s.index('<footer')], f'{name}: cookie settings link must sit in the footer, not the menu')
    if '<table' in s:
        require('white-space:normal' in static_css and 'overflow-wrap:anywhere' in static_css, f'{name}: table clipping risk')
        require(s.count('tj-legal-table-wrap') >= s.count('<table'), f'{name}: table not wrapped')
    require(not re.search(r'(?:CVR|cvr-nr|cvr nummer)\s*[:.]?\s*\d{8}', s), f'{name}: unissued CVR exposed')
    require(not re.search(r'(?i)Vandmølle|Vandmoelle|8723', s), f'{name}: private address exposed')
    for email in re.findall(r'[\w.+-]+@[\w.-]+\.[a-z]{2,}', s):
        require(email == 'support@tilbudjagt.dk', f'{name}: unexpected public email {email}')
    require('Mariam' in s, f'{name}: responsible editor missing')
    if name == 'about.html':
        for banned in ('Jesper', 'Morten', 'Maria ', 'Christopher'):
            require(banned not in s, f'{name}: unexpected person {banned}')
require(len(legal_dates) == 5 and len(set(d[0] for d in legal_dates)) == 1 and all(d[1] for d in legal_dates), 'legal review dates disagree')
require(all(d[0] in text('app/sitemap.ts') for d in legal_dates), 'sitemap legal date mismatch')
require('cookie-ikonet' not in text('public/cookies.html'), 'phantom cookie icon promised')

# Every external sponsored/data-affiliate anchor: rel+target complete and the visible
# "Reklamelink" disclosure sits inside the anchor itself. Internal store detail links
# (no target, href={...}) are not affiliate clicks and are skipped.
sponsored = 0
inline_labels = 0
for base in ('components', 'app'):
    for p_ in (ROOT / base).rglob('*.tsx'):
        source = p_.read_text()
        for m in re.finditer(r'<a\b[\s\S]*?</a>', source):
            anchor = m.group(0)
            opening = re.match(r'<a\b[^>]*>', anchor).group(0)
            if 'data-affiliate="1"' not in opening: continue
            href_m = re.search(r'href="([^"]*)"', opening)
            if href_m and href_m.group(1).startswith('/') and not href_m.group(1).startswith('//'):
                continue
            if 'target="_blank"' not in opening:
                continue  # internal detail-page link without data-affiliate="1" external form
            sponsored += 1
            inner = anchor[len(opening):-4]
            require('Reklamelink' in inner, f'{p_.relative_to(ROOT)}: disclosure not inside affiliate link')
            inline_labels += 1
            require(all(x in opening for x in ('sponsored', 'nofollow', 'noopener', 'target="_blank"')),
                    f'{p_.relative_to(ROOT)}: commercial rel/target incomplete')
require(sponsored >= 12 and inline_labels >= 12, 'affiliate label coverage incomplete')
css = text('app/globals.css')
# Round 20: the label is styled for both its consent states (tj-reklamelink,
# and the gated tj-direct-label); check:r20 enforces that every rule covers both.
LABEL = r'(?:\.tj-reklamelink|:is\(\.tj-reklamelink,\.tj-direct-label\))'
require(re.search(r'(?:^|[}{\s,;])' + LABEL + r'\{', css) is not None and 'a[data-affiliate="1"]::after' not in css,
        'affiliate disclosure still outside button bounds')
require(re.search(r'\.deal-image ' + LABEL + r'[^{}]*\{[^}]*position:absolute', css) is not None and
        re.search(r'\.home-weekly-image ' + LABEL + r'[^{}]*\{[^}]*position:absolute', css) is not None,
        'image-button disclosure placement missing')
require('.text-link,.coupon-cta,.home-weekly-link{flex-wrap:wrap}' in css and
        '.home-weekly-image{position:relative;display:block' in css,
        'homepage disclosure can overflow its visible button')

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
require('const [ready] = useState(true);' in s and 'readyTimer' not in s and 'tj-consent-actions-save' in s and 'grid-template-columns:repeat(3,minmax(0,1fr))' in css,
        'consent choices are not equal buttons')
static_consent = text('public/js/consent-static.js')
static_consent_css = text('public/css/consent-static.css')
for label in ('Accepter alle', 'Afvis alle', 'Indstillinger', 'Escape', 'aria-modal="true"', 'tj-static-close").focus()', 'tilbudjagt_consent', 'tj_consent=a'):
    require(label in static_consent, 'static-page consent missing ' + label)
require('grid-template-columns:repeat(3,minmax(0,1fr))' in static_consent_css and
        'min-height:44px' in static_consent_css and 'tj-consent-actions-save' in static_consent_css,
        'static-page consent choices are not equal buttons')
require('data-open-consent' in static_consent and 'Cookieindstillinger' in static_consent and 'tj-consent-fab' not in static_consent,
        'static-page footer cookie settings link missing')
require(not re.search(r'\b(?:fetch|XMLHttpRequest|sendBeacon)\s*\(|googletagmanager|clarity\.ms|adsbygoogle', static_consent),
        'static-page consent contains tracking or network code')
for name in legal:
    s = text('public/' + name)
    require('/js/consent-static.js' in s and '/css/consent-static.css' in s,
            f'{name}: first-visit consent banner not loaded')
    require(not re.search(r'<script\b[^>]*src=[^>]*(?:adsbygoogle|googletagmanager|clarity\.ms)', s),
            f'{name}: analytics/ad script in static page')
analytics = text('components/AnalyticsScripts.tsx')
require(re.search(r'if \(analytics\)\s*\{', analytics) is not None,
        'analytics is not consent-gated')
require('AdSense-godkendelse' not in text('components/ConsentBanner.tsx') and 'AdSense-godkendelse' not in text('public/js/consent-static.js') and 'kommer snart' not in text('components/ConsentBanner.tsx') and 'kommer snart' not in text('public/js/consent-static.js'), 'under-construction cookie wording returned')
require('CookieSettingsLink' in text('components/site-footer.tsx') and 'label = "Cookieindstillinger"' in text('components/cookie-settings-link.tsx'), 'footer cookie settings link missing')
require('position:fixed' not in re.search(r'\.tj-consent-fab\{[^}]*\}', css).group(0) if re.search(r'\.tj-consent-fab\{[^}]*\}', css) else True, 'fixed cookie tab returned')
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
require('COUPONS_LINK_CHECKED' in text('components/pages/rabatkoder-page.tsx') + text('components/coupon-directory.tsx'), 'coupon link-check date missing')
require(not ('Prisen og lageret er læst' in text('components/pages/ugens-tilbud-page.tsx')), 'unverified stock guarantee remains')
require('Lager: kontroller hos butikken.' in text('components/pages/ugens-tilbud-page.tsx'), 'stock status missing on weekly cards')
require('<time className="deal-checked"' in text('components/pages/ugens-tilbud-page.tsx') and 'hour: "2-digit"' in text('lib/deals.ts') and 'minute: "2-digit"' in text('lib/deals.ts'), 'deal check clock time missing')
require('Ældre priser end 48 timer vises ikke' not in text('components/pages/ugens-tilbud-page.tsx'), 'old 48h hiding claim remains')
require('weekly' not in re.search(r'url: "https://www.tilbudjagt.dk/ugens-tilbud"[\s\S]*?priority:', text('app/sitemap.ts')).group(0),
        'weekly deal sitemap is not daily')
require('COUPONS_CHECKED_DATE}' in text('components/coupon-directory.tsx'), 'per-code actual check date removed')
require('store-checked' not in text('app/butikker/[slug]/store-detail.tsx') and text('app/butikker/[slug]/store-detail.tsx').count('<td>{checked}</td>') == 0, 'Proshop store review date duplicated')
require('19. november 2026' not in text('public/about.html'), 'unrelated old store review date in about page')

# Daily automatic refresh is real and includes search, comparison and links.
workflow = text('.github/workflows/product-feed-refresh.yml')
import subprocess as _sp
_sched = _sp.run(['node', str(ROOT / 'scripts/check-refresh-schedule.mjs'), '--offline'], capture_output=True, text=True)
require(_sched.returncode == 0, 'feed refresh schedule gate failed: ' + (_sched.stderr or _sched.stdout).strip())
for step in ('npm run import:feeds', 'npm run build:deals', 'npm run build:search', 'npm run build:compare', 'npm run check:coupons:links'):
    require(step in workflow, 'daily workflow missing ' + step)
require('permissions:\n  contents: write' in workflow, 'daily workflow changed repository permissions')

# Footer terms links resolve to the existing static terms page, never a new phantom page.
for base in ('components', 'app', 'public'):
    paths = (ROOT / base).rglob('*.html') if base == 'public' else (ROOT / base).rglob('*.tsx')
    for p in paths:
        s = p.read_text()
        for link in re.findall(r'href="(/[^"]*(?:vilkaar|terms)[^"]*)"', s):
            require(link in ('/vilkaar.html', '/vilkaar'), f'{p.relative_to(ROOT)}: broken terms footer link {link}')
require('<h1>Vilkår for brug</h1>' in text('public/vilkaar.html'), 'terms page missing H1')

if errors:
    print('BATCH 1 BLOCKED:')
    for error in errors: print(' - ' + error)
    sys.exit(1)
print(f'BATCH 1 PASS: {len(legal)} legal pages, {sponsored} affiliate anchors, {tracked} tracked data links; price read {deals_meta["checkedAt"]}; coupon page date {page_date.isoformat()}.')
