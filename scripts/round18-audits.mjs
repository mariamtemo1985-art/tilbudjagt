/**
 * Round 18 (31 Dec 2026) audit from the external review. Runs in the page
 * (via page.evaluate) at 320/390/768/1280/1920 in light and dark:
 *
 *  - no horizontal overflow anywhere (header, footer, cards);
 *  - header buttons are not clipped and stay inside the header;
 *  - secondary text: ≥ 13 px and contrast ≥ 4.5:1; labels/badges ≥ 11 px;
 *  - every deals / store page shows the Reklamelink + commission disclosure;
 *  - store and category pages show the written method block and byline;
 *  - operator summary «TilbudJagt v/ Mariam, Hedensted Kommune, Danmark»
 *    and the «we do not sell» sentence in the footer, never in the hero;
 *  - guide pages: byline, update date and at least two sources.
 */
export const ROUND18_AUDIT = (route) => {
  const out = [];
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const [r, g, b, a = "1"] = m[1].split(/[ ,/]+/).filter(Boolean);
    return [Number(r), Number(g), Number(b), Number(a)];
  };
  const lum = ([r, g, b]) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const bgOf = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && (c.length < 4 || c[3] > 0.5)) return c;
      n = n.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor && parse(getComputedStyle(document.body).backgroundColor)[3] > 0.5
      ? parse(getComputedStyle(document.body).backgroundColor)
      : [255, 255, 255, 1];
  };
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || el.closest(".sr-only") || el.closest("[hidden]")) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };

  // 1. Horizontal overflow.
  const de = document.documentElement;
  if (de.scrollWidth > de.clientWidth + 1) {
    const cw = de.clientWidth;
    const bad = [...document.querySelectorAll("body *")]
      .filter((e) => visible(e) && e.getBoundingClientRect().right > cw + 1)
      .slice(0, 4)
      .map((e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(" ")[0]}@${Math.round(e.getBoundingClientRect().right)}`);
    out.push(`horizontal overflow ${de.scrollWidth} > ${cw} (${bad.join(", ")})`);
  }

  // 2. Header: buttons inside, not clipped.
  const header = document.querySelector("header[data-site-header]");
  if (header) {
    const hr = header.getBoundingClientRect();
    for (const el of header.querySelectorAll("a, button")) {
      if (!visible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > hr.right + 1 || r.left < hr.left - 1) out.push(`header control outside header: «${el.textContent.trim()}» ${Math.round(r.left)}–${Math.round(r.right)} vs ${Math.round(hr.left)}–${Math.round(hr.right)}`);
      if (el.scrollWidth > el.clientWidth + 1 && el.querySelector("span:not(.sr-only)")) {
        // a span clipped inside the control
        for (const sp of el.querySelectorAll("span")) {
          if (visible(sp) && sp.scrollWidth > sp.clientWidth + 1) out.push(`header text clipped in «${el.textContent.trim()}»`);
        }
      }
    }
  }

  // 3. Secondary text size and contrast.
  const SECONDARY = "p, li, time, dd, dt, label, summary, td, th, .deal-meta span, .store-card-info, .result-count, .text-link, .partner-cta, .store-direct-cta, .product-brand, .guide-card-meta, .store-op, .tj-method p, .tj-method dd, .tj-consent p, .tj-consent button, .coupon-expiry, .category-tip p, .store-seo-block p";
  const LABELS = ".tj-reklamelink, .deal-badge, .home-weekly-badge, .eyebrow, .status-badge, .guide-format, .gh-card-kicker, .compare-example-badge, .filter-chip, .status-pill, .brand small";
  const seen = new Set();
  const check = (sel, minFs) => {
    for (const el of document.querySelectorAll(sel)) {
      if (seen.has(el) || !visible(el)) continue;
      const ownText = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
      if (!ownText) continue;
      const cs = getComputedStyle(el);
      if (cs.color === "transparent") continue;
      const fs = parseFloat(cs.fontSize);
      if (fs + 0.01 < minFs) out.push(`${sel.split(",")[0]} text ${Math.round(fs * 10) / 10}px < ${minFs}px: «${ownText.slice(0, 24)}»`);
      const fg = parse(cs.color);
      if (fg) {
        const bg = bgOf(el);
        const L1 = lum(fg), L2 = lum(bg);
        const cr = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        const fw = parseInt(cs.fontWeight, 10) || 400;
        const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
        if (cr + 0.01 < (large ? 3 : 4.5)) out.push(`${sel.split(",")[0]} contrast ${cr.toFixed(2)} < 4.5: «${ownText.slice(0, 24)}»`);
      }
      seen.add(el);
    }
  };
  check(LABELS, 11);
  check(SECONDARY, 13);

  // 4. Disclosure on deals and store pages.
  const body = document.body.innerText;
  const dealsPage = document.querySelector(".deal-card, .product-card") || /^\/butikker\/[^/]+$/.test(route);
  if (dealsPage) {
    const visibleText = (el) => el && visible(el);
    const affiliate = [...document.querySelectorAll('a[data-affiliate="1"]')].filter(visibleText);
    // Round 19: a gated link (no marketing consent) shows «Direkte link» instead.
    const hasRk = [...document.querySelectorAll(".tj-reklamelink, .tj-direct-label")].some(visibleText);
    // Directory store pages (no affiliate link) say «Direkte link uden provision».
    if (affiliate.length > 0 && !hasRk) out.push("deals/store page: no visible Reklamelink on affiliate links");
    if (affiliate.length === 0 && !/Direkte link uden provision/.test(body) && !/Ingen verificerede tilbud/.test(body)) out.push("store page: no-partner disclosure missing");
    // Commission disclosure must be a visible sentence (p/li), not just a table label.
    const provisionPara = [...document.querySelectorAll("p, li")].some(
      (el) => visible(el) && /provision/i.test(el.innerText) && !el.closest("table, .sr-only, details table"),
    );
    if (!provisionPara) out.push("deals/store page: visible commission disclosure paragraph missing");
    if (!/Din pris ændres ikke/.test(body)) out.push("deals/store page: «Din pris ændres ikke» missing");
  }

  // 5. Method block on store and category pages.
  const storePage = /^\/butikker\/[^/]+$/.test(route);
  const categoryPage = /^\/tilbud\/[^/]+$/.test(route);
  if (storePage || categoryPage) {
    const m = document.querySelector(`[data-read-method="${storePage ? "store" : "category"}"]`);
    if (!m) out.push("method block missing");
    else {
      for (const key of ["compare", "discount", "checked", "shipping"]) {
        if (!m.querySelector(`[data-method="${key}"]`)) out.push(`method «${key}» missing`);
      }
      if (!/÷ førpris × 100/.test(m.textContent)) out.push("method: discount formula text missing");
      if (!m.querySelector('[data-method="note"]')) out.push("method: editorial note missing");
      if (!/Af Mariam, redaktør/.test(m.textContent)) out.push("method: editor byline missing");
    }
  }

  // 6. Operator summary (item 10): footer, never in the hero.
  const op = document.querySelector('footer [data-operator="1"]') || document.querySelector('[data-operator="1"]');
  if (!op) out.push("operator summary missing");
  else {
    if (!/TilbudJagt v\/ Mariam, Hedensted Kommune, Danmark/.test(op.textContent)) out.push("operator text incomplete");
    if (!/support@tilbudjagt\.dk/.test(op.textContent)) out.push("operator support e-mail missing");
    if (!op.closest("footer")) out.push("operator summary not in footer");
    if (/CVR|tel:\+45|\d{4}\s*\d{4}/.test(op.textContent)) out.push("operator summary contains CVR/phone");
  }
  const ns = document.querySelector('[data-no-sales="1"]');
  if (!ns) out.push("«we do not sell» sentence missing");
  else if (!/sælger og køber ikke varer/.test(ns.textContent) || !/køb, betaling og levering sker hos butikken/i.test(ns.textContent)) out.push("«we do not sell» sentence incomplete");
  let hero = document.querySelector(".hero, .category-hero, .page-hero, main > section:first-of-type:not(:has(h2))");
  // A section that wraps the whole page content (incl. the site footer) is not a hero/intro.
  if (hero && (hero.querySelector("footer, [data-site-footer]") || !hero.closest("main"))) hero = null;
  // The intro = the hero area or anything before the first h2 inside <main>.
  const firstH2 = document.querySelector("main h2");
  const inIntro = (el) => {
    if (!el) return false;
    if (hero && hero.contains(el)) return true;
    // PRECEDING bit set on firstH2.compareDocumentPosition(el) means el comes before the first h2.
    if (firstH2 && !el.closest("footer") && (firstH2.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) return true;
    return false;
  };
  for (const el of document.querySelectorAll('[data-operator="1"], [data-operator-section], [data-no-sales="1"]')) {
    if (inIntro(el)) out.push(`operator info shown in the intro «${el.textContent.trim().slice(0, 40)}»`);
  }

  // 7. Guide pages: byline, update date, ≥ 2 sources.
  if (/^\/guides\/[^/]+$/.test(route)) {
    if (!/Af Mariam, redaktør/.test(body)) out.push("guide byline missing");
    if (!/Opdateret \d+\. \w+ \d{4}/.test(body)) out.push("guide update date missing");
    const sources = document.querySelectorAll(".guide-sources li");
    if (sources.length < 2) out.push(`guide has ${sources.length} source(s) < 2`);
  }

  return out;
};
