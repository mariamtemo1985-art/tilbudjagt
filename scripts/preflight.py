#!/usr/bin/env python3
"""Pre-publish gate for TilbudJagt.

Checks a running build (default http://localhost:3300) before anything is
pushed live. The gate fails on broken internal links, pages that are not 200,
missing or multiple H1s, duplicate titles/descriptions, missing canonicals,
noindex pages inside the sitemap, broken local images and ad scripts that
must not load before consent.

Usage: python3 scripts/preflight.py [base_url]
Exit code 0 = safe to publish, 1 = stop and fix.
"""
import json
import os
import re
import socket
import subprocess
import sys
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3300").rstrip("/")
ORIGIN = "https://www.tilbudjagt.dk"
UA = {"User-Agent": "TilbudJagt-Preflight/1.0"}
ROOT = Path(__file__).resolve().parent.parent
FAST = os.environ.get("PREFLIGHT_FAST") == "1"

# A stalled TLS read can ignore the per-request timeout; bound every socket
# so the live gate can never hang on one unresponsive response.
socket.setdefaulttimeout(30)

stores_data = json.loads((ROOT / "content/stores.json").read_text(encoding="utf-8"))
deals_data = json.loads((ROOT / "content/deals.json").read_text(encoding="utf-8"))
deals_meta = json.loads((ROOT / "content/deals-meta.json").read_text(encoding="utf-8"))
coupons_data = json.loads((ROOT / "content/coupons.json").read_text(encoding="utf-8"))
STORE_NAMES = {s["slug"]: s["name"] for s in stores_data}
DEAL_SLUGS = {d.get("storeSlug") for d in deals_data if d.get("storeSlug")}
COUPON_SLUGS = {c.get("slug") for c in coupons_data if c.get("slug")}
INDEXABLE_SLUGS = set(
    re.findall(
        r'"([a-z0-9-]+)"',
        (ROOT / "lib/indexable-stores.ts").read_text(encoding="utf-8").split(
            "new Set(["
        )[-1],
    )
)
_declared_source = (ROOT / "lib/declared-stores.ts").read_text(encoding="utf-8")
_declared_block = _declared_source.split("DECLARED_EXTRA_SLUGS = new Set([", 1)[-1].split(
    "]);", 1
)[0]
DECLARED_SLUGS = set(re.findall(r'"([a-z0-9-]+)"', _declared_block))
VISIBLE_PARTNER_SLUGS = DEAL_SLUGS | COUPON_SLUGS


def rgb_parts(value):
    nums = re.findall(r"[\d.]+", value or "")
    if len(nums) < 3:
        return None
    return tuple(float(n) for n in nums[:3])


def contrast_ratio(fg, bg):
    def luminance(rgb):
        channels = []
        for n in rgb:
            c = n / 255
            channels.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
        return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]

    a, b = luminance(fg), luminance(bg)
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)

CATEGORY_KEYWORDS = {
    "mobiltelefoner": r"mobil|telefon|iphone|galaxy|pixel|oneplus|realme|xiaomi|nokia|sony|smartphone",
    "printere-og-blaek": r"blæk|bleek|toner|patron|printer|etikett|papir|ink|foto|photo|laser",
    "luftrensere": r"luftrenser|hepa|filter|luftfugter|ion|renser|allergi|aroma|diffuser",
    "headset": r"høretelefon|hoereboen|headset|earbud|øresnegl|airpods|buds|hovedtelefon|headphone|højttaler|speaker",
    "spil-og-gaming": r"spil|game|playstation|xbox|nintendo|switch|pc|dlc|kode|wii|psp|ps[2-5]|360|ds|3ds|vita|move",
}

CORE_PATHS = [
    "/", "/butikker", "/tilbud", "/tilbud/mobiltelefoner", "/tilbud/printere-og-blaek",
    "/tilbud/luftrensere", "/tilbud/headset", "/tilbud/spil-og-gaming", "/guides",
    "/guides/gennemskue-et-godt-tilbud", "/guides/elektroniktilbud-tjekliste",
    "/guides/sammenlign-dagligvarepriser", "/rabatkoder", "/ugens-tilbud", "/vip", "/annoncering",
]
REDIRECTS = ["/produkter", "/partnere", "/en/produkter", "/en/partnere", "/ar/produkter", "/ar/partnere", "/tilbud/hoereboen"]

failures = []
warnings = []
pages = {}


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = 0
        self.title = ""
        self.description = ""
        self.canonical = ""
        self.robots = ""
        self.hrefs = []
        self.imgs = []
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "h1":
            self.h1 += 1
        elif tag == "title":
            self._in_title = True
        elif tag == "meta" and a.get("name") == "description":
            self.description = a.get("content", "")
        elif tag == "meta" and a.get("name") == "robots":
            self.robots = a.get("content", "")
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href", "")
        elif tag == "a" and a.get("href"):
            self.hrefs.append(a["href"])
        elif tag == "img" and a.get("src"):
            self.imgs.append(a["src"])

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.title += data


def fetch(path, method="GET"):
    last = (0, BASE + path, "", {})
    for attempt in range(3):
        try:
            marker = "\n__TJ_CURL_META__"
            proc = subprocess.run(
                ["curl", "-sS", "-4", "-L", "--max-time", "25", "-A", UA["User-Agent"],
                 "-X", method, "-w", marker + "%{http_code} %{url_effective}", BASE + path],
                capture_output=True, text=True, timeout=35,
            )
            out = proc.stdout
            if marker in out:
                body, meta = out.rsplit(marker, 1)
                code, final = meta.strip().split(" ", 1)
                return int(code), final.strip(), body, {}
            raise RuntimeError((proc.stderr or "curl returned no metadata").strip()[:160])
        except Exception as e:
            last = (0, BASE + path, "", {"error": str(e)})
            if attempt < 2:
                time.sleep(3)
    return last


def fetch_no_redirect(path):
    for attempt in range(3):
        try:
            proc = subprocess.run(
                ["curl", "-sS", "-4", "--max-time", "25", "-A", UA["User-Agent"],
                 "-o", "/dev/null", "-w", "%{http_code}\n%{redirect_url}", BASE + path],
                capture_output=True, text=True, timeout=35,
            )
            code, location = (proc.stdout.strip().splitlines() + [""])[:2]
            return int(code), {"Location": location}
        except Exception:
            if attempt < 2:
                time.sleep(3)
    return 0, {}


def parse(html):
    p = Page()
    p.feed(html)
    return p


# 1. Removed pages must redirect permanently to /butikker.
REDIRECT_TARGETS = {"/tilbud/hoereboen": "/tilbud/headset"}
for path in REDIRECTS:
    status, headers = fetch_no_redirect(path)
    location = next((v for k, v in headers.items() if k.lower() == "location"), "")
    expected_target = (
        "/" if path.startswith(("/en", "/ar")) else REDIRECT_TARGETS.get(path, "/butikker")
    )
    ok = status in (301, 308) and expected_target in location
    if not ok:
        failures.append(f"redirect {path}: HTTP {status} -> {location} (expected 301/308 to {expected_target})")

# 1b. Danish 404 page: an unknown store slug must not fall back to the
# bare English Next.js error page.
status_404, _, html_404, _ = fetch("/butikker/hydrolife")
if status_404 != 404:
    failures.append(f"Danish 404 check: /butikker/hydrolife returned HTTP {status_404} (expected 404)")
else:
    text_404 = re.sub(r"<[^>]+>", " ", html_404)
    for marker in ("Siden findes ikke", "Til forsiden", "Se alle butikker", "Læs guides"):
        if marker not in text_404:
            failures.append(f"Danish 404 page is missing '{marker}'")
    if "This page could not be found" in html_404:
        failures.append("Danish 404 page still contains the English Next.js fallback")

# 2. Sitemap URLs: status, one H1, canonical, no noindex.
status, _, sitemap_xml, _ = fetch("/sitemap.xml")
if status != 200:
    failures.append(f"sitemap: HTTP {status}")
sitemap_paths = []
for loc in re.findall(r"<loc>\s*([^<]+?)\s*</loc>", sitemap_xml):
    u = urlparse(loc)
    sitemap_paths.append(u.path or "/")
sitemap_paths = list(dict.fromkeys(sitemap_paths))
if not (40 <= len(sitemap_paths) <= 60):
    warnings.append(f"sitemap has {len(sitemap_paths)} URLs (expected 40-60 after removals)")

to_check = list(dict.fromkeys(CORE_PATHS + sitemap_paths))
for path in to_check:
    st, final, html, _ = fetch(path)
    p = parse(html)
    pages[path] = {"status": st, "title": p.title.strip(), "description": p.description.strip(),
                   "canonical": p.canonical, "h1": p.h1, "hrefs": p.hrefs, "imgs": p.imgs}
    if st != 200:
        failures.append(f"page {path}: HTTP {st}")
        continue
    if p.h1 != 1:
        failures.append(f"page {path}: {p.h1} H1 elements (expected 1)")
    if not p.canonical:
        failures.append(f"page {path}: missing canonical")
    if "noindex" in p.robots.lower():
        failures.append(f"page {path}: noindex but present in sitemap/core list")
    if "adsbygoogle.js" in html:
        failures.append(f"page {path}: AdSense script loaded before approval")
    # Danish only: no language selector may be rendered anywhere.
    if re.search(r'<select[^>]*class="language"', html, re.I):
        failures.append(f"page {path}: language selector still rendered")
    if "OmElgiganten" in html:
        failures.append(f"page {path}: missing space in 'Om Elgiganten' heading")
    if path.startswith("/guides/") or path.startswith("/butikker/"):
        text = re.sub(r"<[^>]+>", " ", html)
        if "Af Mariam Sabri Temo, redaktør" not in text:
            failures.append(f"page {path}: byline is not the named editor")
        for stale in ("Af TilbudJagt redaktionen", "TilbudJagt-redaktionen", "stifter"):
            if stale in text:
                failures.append(f"page {path}: stale author label '{stale}'")
    # Price freshness: a category page may only use "aktuel" language when
    # its product data is at most 48 hours old. Older data must be presented
    # as a dated snapshot (the single-store template does this).
    if path.startswith("/tilbud/"):
        import datetime
        m = re.search(r"Priserne blev sidst hentet (\d{1,2})\. (\w+) (\d{4})", html)
        months = {name: i for i, name in enumerate(
            ["januar", "februar", "marts", "april", "maj", "juni", "juli",
             "august", "september", "oktober", "november", "december"], 1)}
        if m:
            day, month, year = int(m.group(1)), months.get(m.group(2).lower(), 0), int(m.group(3))
            try:
                fetched = datetime.date(year, month, day)
                age_hours = (datetime.date.today() - fetched).days * 24
                text = re.sub(r"<[^>]+>", " ", html)
                if age_hours > 48 and re.search(r"\baktuel(le)?\b", text, re.I):
                    failures.append(
                        f"page {path}: prices are {age_hours}h old but the copy says 'aktuel'. "
                        "Remove the claim or refresh the product feed."
                    )
            except ValueError:
                pass

    # Affiliate disclosure: any page with real affiliate links (not mere
    # directory links to /butikker) must label them near the first link.
    affiliate_href = re.search(
        r'href="[^"]*(?:partner-ads\.com|adtraction\.com|awin1\.com|/go/)', html, re.I
    )
    if affiliate_href and not re.search(r"affiliate|reklamelinks|reklame:", html, re.I):
        failures.append(f"page {path}: affiliate links without a visible disclosure")

    # Category honesty: a comparison badge needs at least two stores, and no
    # product may belong to a different category (feed misclassification).
    if path.startswith("/tilbud/") and path != "/tilbud":
        import html as html_mod
        names = [html_mod.unescape(x).strip() for x in re.findall(r'class="product-name"[^>]*>([^<]*)<', html)]
        stores = [html_mod.unescape(x).strip() for x in re.findall(r'class="product-store"[^>]*>([^<]*)<', html)]
        if "Sammenlign priser" in html and len(set(stores)) < 2:
            failures.append(f"page {path}: comparison badge but products come from {len(set(stores))} store(s)")
        slug = path.split("/")[-1]
        keyword = CATEGORY_KEYWORDS.get(slug)
        if keyword:
            off = [name for name in names if not re.search(keyword, name, re.I)]
            if off:
                failures.append(f"page {path}: off-category products: {', '.join(off[:3])}")

    # Computed counts must match the rendered list (no hand-written numbers).
    if path == "/guides":
        m = re.search(r"(\d+) redaktionelle guides", html)
        cards = html.count('class="guide-card"')
        if m and int(m.group(1)) != cards:
            failures.append(f"page /guides: says {m.group(1)} guides but renders {cards} cards")
        if re.search(r"\b17\s+guides?\b", html, re.I):
            failures.append("page /guides: hard-coded '17 guides' found")

    # Store overview: no empty groups and no duplicated category labels.
    if path == "/butikker":
        if re.search(r'store-group-count">0<', html):
            failures.append("page /butikker: empty store category group")
        if re.search(r"([A-ZÆØÅ][\wÆØÅæøå &]+) · \1", html):
            failures.append("page /butikker: duplicated category label")

# 2b. One declared store list must cover every store visible in deals or codes.
import html as html_mod

st, _, butikker_html, _ = fetch("/butikker")
if st != 200:
    failures.append(f"page /butikker: HTTP {st} (store checks skipped)")
else:
    declared = INDEXABLE_SLUGS | DECLARED_SLUGS
    used = INDEXABLE_SLUGS | VISIBLE_PARTNER_SLUGS
    missing = sorted(used - declared)
    if missing:
        failures.append(
            "hidden stores outside /butikker: " + ", ".join(missing)
        )
    unknown = sorted((DEAL_SLUGS | COUPON_SLUGS) - set(STORE_NAMES))
    if unknown:
        failures.append("deal/coupon slugs missing from stores.json: " + ", ".join(unknown))

    butikker_text = html_mod.unescape(re.sub(r"<[^>]+>", " ", butikker_html))
    butikker_text = re.sub(r"\s+", " ", butikker_text)
    absent = [
        STORE_NAMES[slug]
        for slug in sorted(declared)
        if slug in STORE_NAMES and STORE_NAMES[slug] not in butikker_text
    ]
    if absent:
        failures.append("declared stores missing from /butikker: " + ", ".join(absent))

    # Page-level hidden-store check: every store label rendered on the
    # homepage, offer pages or coupon page must belong to a declared store.
    declared_names = {STORE_NAMES[slug] for slug in declared if slug in STORE_NAMES}
    for path in ["/", "/tilbud", "/tilbud/mobiltelefoner", "/ugens-tilbud", "/rabatkoder"]:
        pst, _, page_html, _ = fetch(path)
        if pst != 200:
            failures.append(f"hidden-store check {path}: HTTP {pst}")
            continue
        labels = [
            re.sub(r"\s+", " ", html_mod.unescape(label)).strip()
            for label in re.findall(
                r'class="(?:deal-store|home-weekly-store|product-store)"[^>]*>(.*?)<',
                page_html,
            )
        ]
        hidden_labels = [label for label in labels if label and label not in declared_names]
        if hidden_labels:
            failures.append(
                f"{path}: store labels missing from /butikker: "
                + ", ".join(sorted(set(hidden_labels)))
            )

    cards = len(re.findall(r'class="store-card[ "]', butikker_html))
    info_links = butikker_html.count('class="store-card-info"')
    if cards != len(declared):
        failures.append(
            f"/butikker renders {cards} store cards but {len(declared)} are declared"
        )
    if info_links != len(INDEXABLE_SLUGS):
        failures.append(
            f"/butikker renders {info_links} Butiksinfo links but {len(INDEXABLE_SLUGS)} stores have a detail page"
        )

    if re.search(r">\s*Dagligvarer\s*<", butikker_html, re.I):
        failures.append("/butikker: stale category label 'Dagligvarer' (expected 'Supermarkeder')")
    if "Supermarkeder" not in butikker_text:
        failures.append("/butikker: supermarket category label missing")

    group_descriptions = [
        re.sub(r"\s+", " ", html_mod.unescape(re.sub(r"<[^>]+>", " ", desc))).strip()
        for desc in re.findall(
            r'<section class="store-group[^"]*".*?<h2>.*?</h2>\s*<p>(.*?)</p>',
            butikker_html,
            re.S,
        )
    ]
    if len(group_descriptions) < 5:
        failures.append(
            f"/butikker: only {len(group_descriptions)} category descriptions found (expected at least 5)"
        )
    if len(set(group_descriptions)) != len(group_descriptions):
        failures.append("/butikker: duplicate category descriptions")
    if any("Butikker i kategorien" in d for d in group_descriptions):
        failures.append("/butikker: template category description still present")

    # Store detail pages must be exactly the indexable set: no half coverage.
    sitemap_store_slugs = {
        path.rsplit("/", 1)[-1]
        for path in sitemap_paths
        if path.startswith("/butikker/")
    }
    if sitemap_store_slugs != INDEXABLE_SLUGS:
        failures.append(
            "sitemap store pages do not match indexable stores: "
            f"missing={sorted(INDEXABLE_SLUGS - sitemap_store_slugs)} "
            f"extra={sorted(sitemap_store_slugs - INDEXABLE_SLUGS)}"
        )
    duplicate_declared = sorted(DECLARED_SLUGS & INDEXABLE_SLUGS)
    if duplicate_declared:
        failures.append(
            "stores listed as both indexable and extra-only: "
            + ", ".join(duplicate_declared)
        )
    for slug in sorted(DECLARED_SLUGS - INDEXABLE_SLUGS):
        rst, rheaders = fetch_no_redirect(f"/butikker/{slug}")
        if rst != 404:
            failures.append(
                f"non-indexable store page /butikker/{slug}: HTTP {rst} (expected 404; only indexable stores may have detail pages)"
            )

# 2c. Dated deals: every record needs provenance and a fresh check timestamp.
# The pages that present deals must render dated cards, never an empty shell
# that still promises this week's offers.
import datetime as dt

now_utc = dt.datetime.now(dt.timezone.utc)
if deals_meta.get("total") != len(deals_data):
    failures.append(
        f"deals-meta total {deals_meta.get('total')} does not match {len(deals_data)} deals"
    )
for index, deal in enumerate(deals_data):
    missing = [
        key for key in ("checkedAt", "source", "sourceFeed")
        if not deal.get(key)
    ]
    if missing:
        failures.append(
            f"deal {index} ({deal.get('storeSlug', '?')}): missing {', '.join(missing)}"
        )
        continue
    try:
        checked = dt.datetime.fromisoformat(deal["checkedAt"].replace("Z", "+00:00"))
        age_hours = (now_utc - checked).total_seconds() / 3600
        if age_hours < -0.1 or age_hours > 48:
            failures.append(
                f"deal {index} ({deal.get('storeSlug', '?')}): checkedAt is "
                f"{age_hours:.1f}h old (expected 0-48h)"
            )
    except ValueError:
        failures.append(
            f"deal {index} ({deal.get('storeSlug', '?')}): checkedAt is not ISO 8601"
        )

for path, card_class, minimum in [
    ("/", "home-weekly-card", 1),
    ("/ugens-tilbud", "deal-card", 1),
    ("/rabatkoder", "deal-card", 1),
]:
    dst, _, deal_html, _ = fetch(path)
    if dst != 200:
        failures.append(f"dated deals {path}: HTTP {dst}")
        continue
    card_count = len(re.findall(rf'class="{card_class}[ "]', deal_html))
    if card_count < minimum:
        failures.append(
            f"{path}: renders {card_count} dated deal cards (expected at least {minimum})"
        )
    if card_count and "Tjekket" not in deal_html:
        failures.append(f"{path}: deal cards have no visible 'Tjekket' date")
    if path == "/ugens-tilbud":
        claimed = re.search(r"Ugens tilbud: (\d+) udvalgte tilbud", deal_html)
        if claimed and int(claimed.group(1)) != card_count:
            failures.append(
                f"/ugens-tilbud: claims {claimed.group(1)} deals but renders {card_count} cards"
            )

# 3. Unique titles and descriptions across sitemap pages.
seen_t, seen_d = {}, {}
for path, data in pages.items():
    if data["status"] != 200:
        continue
    if data["title"]:
        seen_t.setdefault(data["title"], []).append(path)
    if data["description"]:
        seen_d.setdefault(data["description"], []).append(path)
for title, paths in seen_t.items():
    if len(paths) > 1:
        failures.append(f"duplicate title on {paths}: {title[:80]}")
for desc, paths in seen_d.items():
    if len(paths) > 1:
        failures.append(f"duplicate description on {paths}: {desc[:80]}")

# 4. Internal links: every local href must answer 200 or redirect to 200.
# The full crawl is for the local build; the live fast mode checks the 48
# sitemap pages and a separate targeted link sample instead of every asset.
checked = {}
img_checked = {}
if not FAST:
    broken = []
    for path, data in pages.items():
        if data["status"] != 200:
            continue
        for href in data["hrefs"]:
            if href.startswith(("mailto:", "tel:", "javascript:", "#")):
                continue
            target = urljoin(ORIGIN + path, href)
            parsed = urlparse(target)
            if parsed.netloc not in ("www.tilbudjagt.dk", "tilbudjagt.dk"):
                continue
            local = parsed.path or "/"
            if local.startswith("/_next/") or local.endswith((".xml", ".txt")):
                continue
            if local not in checked:
                st, final, _, _ = fetch(local)
                checked[local] = st
            if checked[local] >= 400:
                broken.append(f"{local} (from {path}, HTTP {checked[local]})")
    for item in sorted(set(broken)):
        failures.append(f"broken internal link {item}")

# 5. Local images must exist.
if not FAST:
    for path, data in pages.items():
        for src in data["imgs"]:
            if src.startswith(("http://", "https://", "data:")):
                continue
            if src not in img_checked:
                st, _, _, _ = fetch(src)
                img_checked[src] = st
            if img_checked[src] >= 400:
                failures.append(f"broken image {src} on {path} (HTTP {img_checked[src]})")

# 6. Danish-only phase: English and Arabic URLs must redirect permanently to
# the Danish homepage, not merely carry a noindex header.
for loc in ["/en", "/en/butikker", "/en/guides", "/ar", "/ar/butikker", "/ar/guides"]:
    st, headers = fetch_no_redirect(loc)
    location = next((v for k, v in headers.items() if k.lower() == "location"), "")
    target = urlparse(location).path or "/"
    if st not in (301, 308) or target != "/":
        failures.append(
            f"locale {loc}: HTTP {st} -> {location or '(none)'} (expected 301/308 to /)"
        )

# 7. Mobile layout: no overlapping weekly header and no horizontal overflow.
try:
    from playwright.sync_api import sync_playwright

    def mobile_layout_checks():
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
            pg = ctx.new_page()
            pg.goto(BASE + "/ugens-tilbud", wait_until="domcontentloaded", timeout=60000)
            pg.wait_for_timeout(800)
            link = pg.query_selector(".deals-heading a")
            note = pg.query_selector(".deals-note")
            if link and note:
                a, b = link.bounding_box(), note.bounding_box()
                if a and b and a["y"] + a["height"] > b["y"] + 1:
                    failures.append("/ugens-tilbud: weekly link overlaps the note on mobile")
            for path in ["/", "/butikker", "/tilbud/luftrensere", "/guides", "/ugens-tilbud"]:
                pg.goto(BASE + path, wait_until="domcontentloaded", timeout=60000)
                pg.wait_for_timeout(500)
                overflow = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
                if overflow:
                    failures.append(f"mobile overflow on {path}")

            # The guide counter must stay readable: WCAG AA 4.5:1.
            pg.goto(BASE + "/guides", wait_until="domcontentloaded", timeout=60000)
            pg.wait_for_timeout(500)
            badge = pg.query_selector(".guides-count")
            if not badge:
                failures.append("/guides: .guides-count badge not found")
            else:
                colors = pg.evaluate(
                    """el => { const s = getComputedStyle(el);
                        return [s.color, s.backgroundColor, s.opacity]; }""",
                    badge,
                )
                fg, bg = rgb_parts(colors[0]), rgb_parts(colors[1])
                if not fg or not bg:
                    failures.append(f"/guides: cannot read badge colours ({colors})")
                else:
                    ratio = contrast_ratio(fg, bg)
                    if float(colors[2]) < 1:
                        failures.append(f"/guides: badge opacity is {colors[2]} (expected 1)")
                    if ratio < 4.5:
                        failures.append(
                            f"/guides: badge contrast {ratio:.2f}:1 (expected at least 4.5:1)"
                        )

            # No weekly card title may be visually clipped.
            for path in ["/", "/ugens-tilbud"]:
                pg.goto(BASE + path, wait_until="domcontentloaded", timeout=60000)
                pg.wait_for_timeout(500)
                clipped = pg.evaluate(
                    """() => Array.from(document.querySelectorAll(
                        '.home-weekly-body h3, .weekly-card h3, .deal-card h3, .coupon-card h3'
                    )).filter(el => el.scrollHeight > el.clientHeight + 1)
                      .map(el => el.textContent.trim().slice(0, 70))"""
                )
                if clipped:
                    failures.append(
                        f"{path}: clipped weekly card titles: " + " | ".join(clipped[:3])
                    )
            browser.close()

    mobile_layout_checks()
except ImportError:
    warnings.append("Playwright not available: mobile overlap check skipped")

report = {
    "base": BASE,
    "sitemap_urls": len(sitemap_paths),
    "pages_checked": len(pages),
    "internal_links_checked": len(checked),
    "images_checked": len(img_checked),
    "failures": failures,
    "warnings": warnings,
}
print(json.dumps(report, ensure_ascii=False, indent=2))
sys.exit(1 if failures else 0)
