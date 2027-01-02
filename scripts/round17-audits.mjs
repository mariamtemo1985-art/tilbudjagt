/**
 * Round 17 (30 Dec 2026) shared in-page audit, run inside page.evaluate(route).
 * Imported by check-visual-390.mjs and check-visual-1280.mjs.
 *
 *  /ugens-tilbud: visible «Reklamelink» on every deal card (image strip and CTA,
 *    readable contrast, never white on white); titles never cut through a
 *    number and never line-clamped; the order is exactly the documented
 *    «biggest saving first, colour variants not side by side» rule; the page
 *    does not claim a strict sort it does not have.
 *  /guides: list ordered by update date, newest first.
 *  /butikker: one height per store grid, footer on the bottom line, Del never
 *    under the Reklamelink strip, «Besøg/Se tilbud» on the same line in a grid,
 *    and on phones the search placeholder fits before the Søg button.
 *  /guides + /rabatkoder: green CTA exactly as wide and symmetric as .wrap.
 *  Every page: an arrow/refresh icon in a link or status line never sits alone
 *    on its own line.
 */
export const ROUND17_AUDIT = (route) => {
  const out = [];
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const [r, g, b, a = "1"] = m[1].split(/[ ,/]+/).filter(Boolean);
    return { r: +r, g: +g, b: +b, a: +a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const ratio = (a, b) => { const A = parse(a), B = parse(b); if (!A || !B) return null; const l1 = lum(A), l2 = lum(B); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (parse(c) && parse(c).a > 0.5) return c; } return "rgb(255,255,255)"; };
  const textRects = (el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const rects = []; let n;
    while ((n = w.nextNode())) {
      if (!n.textContent.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 1) rects.push(q);
    }
    return rects;
  };
  const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.5; };

  if (route === "/ugens-tilbud") {
    const cards = [...document.querySelectorAll(".deal-card")];
    if (cards.length < 5) out.push(`only ${cards.length} deal cards to audit`);
    for (const card of cards) {
      const title = card.querySelector("h3")?.textContent?.trim() || "";
      const marks = [card.querySelector(".deal-image .tj-reklamelink"), card.querySelector(".tj-affiliate-cta .tj-reklamelink")];
      if (!marks[0]) out.push(`«${title}»: no visible Reklamelink on the image (still sr-only?)`);
      if (!marks[1]) out.push(`«${title}»: no Reklamelink in the «Se tilbud» link`);
      for (const m of marks) {
        if (!m || !vis(m)) { out.push(`«${title}»: Reklamelink hidden`); continue; }
        const cs = getComputedStyle(m);
        const r = m.getBoundingClientRect(), c = card.getBoundingClientRect();
        if (r.right > c.right + 1 || r.left < c.left - 1 || r.bottom > c.bottom + 1) out.push(`«${title}»: Reklamelink outside the card`);
        const cr = ratio(cs.color, cs.backgroundColor);
        if (cr === null || cr < 4.5) out.push(`«${title}»: Reklamelink contrast ${cr === null ? "unknown" : cr.toFixed(2)} < 4.5`);
        const crCard = ratio(cs.backgroundColor, bgOf(m.parentElement));
        if (crCard !== null && crCard < 1.05 && !(parseFloat(cs.borderTopWidth) > 0)) out.push(`«${title}»: Reklamelink blends into the card (${cs.backgroundColor})`);
      }
      const h = card.querySelector("h3");
      if (h) {
        const clamp = getComputedStyle(h).webkitLineClamp;
        if (clamp && clamp !== "none") out.push(`«${title}»: title line-clamped (${clamp}) — a date or number can be cut`);
        const contentRight = h.getBoundingClientRect().right;
        for (const q of textRects(h)) if (q.right > contentRight + 1 || q.right > card.getBoundingClientRect().right - 4) { out.push(`«${title}»: title text runs out of the card`); break; }
      }
    }
    // order: rendered list must equal diversify(stable saving sort) and the
    // wording must say so.
    const VARIANT = new Set(["sort", "hvid", "hvide", "grå", "graa", "sølv", "sølvtone", "silver", "guld", "gold", "beige", "navy", "marineblå", "blå", "blaa", "rød", "roed", "grøn", "groen", "gul", "cyan", "magenta", "black", "krom", "chrom", "chrome", "bronze", "messing", "roseguld", "rose", "sand", "creme", "lilla", "pink", "orange", "brun", "hvidt", "natur", "naturel", "transparent", "klar", "hvidglans", "mat", "sortmat", "grafit", "antracit", "petrol", "turkis"]);
    const UNITS = /^(ml|cl|dl|l|g|kg|stk|stk\.|pk|x|mm|cm|m)$/;
    // same rule as lib/search-match.mjs dealFamily
    const family = (t) => {
      const raw = t.toLowerCase().replace(/[æøå]/g, (c) => ({ æ: "ae", ø: "oe", å: "aa" })[c]).replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/é|è|ê/g, "e").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);
      const kept = [];
      for (let i = 0; i < raw.length; i++) {
        const w = raw[i];
        if (VARIANT.has(w)) continue;
        if (/^\d/.test(w)) { if (raw[i + 1] && UNITS.test(raw[i + 1])) i += 1; continue; }
        kept.push(w);
      }
      return kept.join(" ");
    };
    const items = cards.map((c) => {
      const savingText = c.querySelector(".deal-saving")?.textContent || "";
      const saving = Number((/Spar\s*([\d.]+)/.exec(savingText)?.[1] || "0").replace(/\./g, ""));
      const title = c.querySelector("h3")?.textContent?.trim() || "";
      return { saving, title, family: family(title) };
    });
    const sorted = items.map((x, i) => ({ ...x, i })).sort((a, b) => b.saving - a.saving || a.i - b.i);
    const queue = sorted.slice(); const expected = []; let last = null;
    while (queue.length) {
      let idx = queue.findIndex((x) => x.family !== last);
      if (idx < 0) idx = 0;
      const [x] = queue.splice(idx, 1); expected.push(x.title); last = x.family;
    }
    for (let i = 0; i < items.length; i++) {
      if (expected[i] !== items[i].title) { out.push(`order differs from «biggest saving first, variants not side by side» at #${i + 1}: «${items[i].title}» (Spar ${items[i].saving})`); break; }
    }
    for (let i = 1; i < items.length; i++) {
      if (items[i - 1].family === items[i].family) { out.push(`variants side by side: «${items[i - 1].title}» / «${items[i].title}»`); break; }
    }
    const main = document.querySelector("main")?.innerText || "";
    if (/sorteret efter største besparelse|største besparelse først|biggest saving first\./i.test(main)) out.push("page still claims a strict «biggest saving first» sort");
    if (!/kan have en mindre besparelse end det forrige/.test(main)) out.push("page no longer explains that a variant break can put a smaller saving next");
  }

  if (route === "/guides") {
    const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
    const dates = [...document.querySelectorAll(".guides-list .guide-card-meta")].map((m) => {
      const t = /(\d{1,2})\.\s+([a-zæøå]+)\s+(\d{4})/i.exec(m.textContent || "");
      return t ? { el: m, label: m.closest(".guide-card")?.querySelector("h2")?.textContent?.trim() || m.textContent.trim(), ms: Date.UTC(+t[3], MONTHS.indexOf(t[2].toLowerCase()), +t[1]) } : { label: m.textContent.trim(), ms: null };
    });
    if (dates.length < 10) out.push(`only ${dates.length} guide dates found`);
    for (let i = 0; i < dates.length; i++) {
      if (dates[i].ms === null) { out.push(`guide without readable date: «${dates[i].label}»`); break; }
      const seasonalFinished = new Set([...document.querySelectorAll(".guide-card")].filter((c) => c.querySelector(".guide-season-past")).map((c) => c));
      const slugOf = (m) => m && m.closest(".guide-card");
      if (i && seasonalFinished.has(slugOf(dates[i - 1].el)) && !seasonalFinished.has(slugOf(dates[i].el))) { out.push(`finished-season guide still before newer guides: «${dates[i - 1].label}»`); break; }
      if (i && dates[i].ms > dates[i - 1].ms && !(seasonalFinished.has(slugOf(dates[i].el)) && !seasonalFinished.has(slugOf(dates[i - 1].el)))) { out.push(`guides not sorted by update date: «${dates[i - 1].label}» before newer «${dates[i].label}»`); break; }
    }
  }

  if (route === "/butikker") {
    const grids = new Set([...document.querySelectorAll(".store-card")].map((c) => c.parentElement));
    for (const g of grids) {
      const rows = new Map();
      for (const c of [...g.children].filter((c) => c.classList.contains("store-card"))) {
        const k = Math.round(c.getBoundingClientRect().top);
        if (!rows.has(k)) rows.set(k, []);
        rows.get(k).push(c);
      }
      for (const cards of rows.values()) {
      if (cards.length < 2) continue;
      const hs = cards.map((c) => c.getBoundingClientRect().height);
      if (Math.max(...hs) - Math.min(...hs) > 1) out.push(`store grid row ${g.className}: card heights differ ${Math.round(Math.min(...hs))}–${Math.round(Math.max(...hs))}`);
      const ft = cards.map((c) => Math.round(c.querySelector(".store-card-footer")?.getBoundingClientRect().bottom ?? 0));
      if (Math.max(...ft) - Math.min(...ft) > 1) out.push(`store grid row ${g.className}: footer lines differ ${Math.min(...ft)}–${Math.max(...ft)}`);
      const vt = cards.map((c) => Math.round(c.querySelector(".store-visit")?.getBoundingClientRect().top ?? 0));
      if (Math.max(...vt) - Math.min(...vt) > 1) out.push(`store grid row ${g.className}: «Besøg/Se tilbud» lines differ ${Math.min(...vt)}–${Math.max(...vt)}`);
      for (const c of cards) {
        const rk = c.querySelector(".tj-reklamelink");
        const sh = c.querySelector(".store-share"), info = c.querySelector(".store-card-footer .store-card-info");
        if (!rk || !sh) continue;
        const a = rk.getBoundingClientRect();
        for (const [name, el] of [["Del", sh], ["Butiksinfo", info]]) {
          if (!el) continue;
          const b = el.getBoundingClientRect();
          if (!(b.right <= a.left || b.left >= a.right || b.bottom <= a.top || b.top >= a.bottom)) out.push(`«${name}» overlaps the Reklamelink strip in «${c.querySelector("strong")?.textContent}»`);
        }
      }
      }
    }
    const input = document.querySelector(".store-search input");
    if (input && input.offsetParent) {
      const cs = getComputedStyle(input);
      const ctx = document.createElement("canvas").getContext("2d");
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const w = ctx.measureText(input.placeholder || "").width;
      const avail = input.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
      if (w > avail + 1) out.push(`search placeholder cut: needs ${Math.round(w)}px, has ${Math.round(avail)}px («${input.placeholder}»)`);
    }
  }

  if (route === "/guides" || route === "/rabatkoder") {
    const cta = document.querySelector(".guides-cta");
    const wrap = cta?.parentElement;
    if (!cta || !wrap) out.push("green CTA strip missing");
    else {
      const a = cta.getBoundingClientRect(), b = wrap.getBoundingClientRect();
      const L = a.left - b.left, R = b.right - a.right;
      if (Math.abs(L) > 1 || Math.abs(R) > 1 || Math.abs(L - R) > 1) out.push(`green CTA not as wide/symmetric as content (left ${Math.round(L)}, right ${Math.round(R)})`);
    }
  }

  for (const link of document.querySelectorAll(".text-link, .deals-updated, .eyebrow, .partner-cta, .result-count, .store-visit")) {
    const svg = link.querySelector(":scope > svg");
    if (!svg) continue;
    const s = svg.getBoundingClientRect();
    if (s.width === 0) continue;
    const cy = s.top + s.height / 2;
    const rects = textRects(link);
    const sameLine = rects.some((q) => q.top < s.bottom && q.bottom > s.top);
    if (!sameLine && rects.length) out.push(`icon alone on its own line in «${link.textContent.trim().slice(0, 30)}»`);
  }
  return out;
};
