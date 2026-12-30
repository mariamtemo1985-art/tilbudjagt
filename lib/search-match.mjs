/**
 * Round 13 (30 Dec 2026) shared matching helpers, used by the price search
 * (lib/price-search.ts) and the weekly deals order (lib/deals.ts), and tested
 * by scripts/search-match.test.mjs.
 *
 * SEARCH_MATCH_V1
 */

/** Lowercase letters/digits only: spaces, punctuation and separators vanish. */
export function squash(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa")
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/é|è|ê/g, "e")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

/**
 * True when a query token matches a product title:
 *  - single title token with the query as prefix (≥ 4 letters) or equal;
 *  - or the query token is a compound split over consecutive title tokens
 *    ("spejlæg" → "spejle" + "æg"), spaces and separators ignored.
 */
export function tokenMatches(queryToken, titleTokens) {
  const qt = squash(queryToken);
  if (!qt) return false;
  const toks = titleTokens.map(squash).filter(Boolean);
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (qt.length >= 4 ? t.startsWith(qt) : t === qt) return true;
    if (qt.length < 6) continue;
    // Compound split across a word boundary with prefix tolerance, so Danish
    // vowel digraphs survive: «spejlaeg» = «spejlea» + «aeg» (spejle + æg).
    for (let p = 3; p <= qt.length - 3; p++) {
      const left = qt.slice(0, p);
      const right = qt.slice(p);
      if (!t.startsWith(left)) continue;
      if (i + 1 < toks.length && toks[i + 1].startsWith(right)) return true;
    }
  }
  return false;
}

/** Whole query (all tokens) matches the title tokens. */
export function queryMatches(queryTokens, titleTokens) {
  return queryTokens.every((qt) => tokenMatches(qt, titleTokens));
}

const VARIANT_WORDS = new Set([
  "sort", "hvid", "hvide", "grå", "graa", "sølv", "sølvtone", "silver", "guld", "gold", "beige",
  "navy", "marineblå", "blå", "blaa", "rød", "roed", "grøn", "groen", "gul", "cyan", "magenta",
  "black", "black", "krom", "chrom", "chrome", "bronze", "messing", "roseguld", "rose", "sand",
  "creme", "lilla", "pink", "pink", "orange", "brun", "hvidt", "natur", "naturel", "transparent",
  "klar", "hvidglans", "mat", "sortmat", "grafit", "antracit", "petrol", "turkis",
]);

/**
 * Product family of a deal: store + title without colour/variant words, size
 * expressions and separators. Variants of one product (colours) share a family.
 */
export function dealFamily(deal) {
  const raw = String(deal?.title || "")
    .toLowerCase()
    .replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa")
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/é|è|ê/g, "e")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean);
  const kept = [];
  for (let i = 0; i < raw.length; i++) {
    const w = raw[i];
    if (VARIANT_WORDS.has(w)) continue;
    if (/^\d/.test(w)) {
      // size expressions ("148", "2", "60.000", "108r01124"): skip number + unit
      if (raw[i + 1] && /^(ml|cl|dl|l|g|kg|stk|stk\.|pk|x|mm|cm|m)$/.test(raw[i + 1])) i += 1;
      continue;
    }
    kept.push(w);
  }
  const family = kept.join(" ").trim();
  return `${deal?.storeSlug || deal?.store || ""}|${family || squash(deal?.title)}`;
}

/**
 * Stable diversity order: walk the already sorted list and always take the
 * first remaining item whose family differs from the previous one. Nothing is
 * dropped or re-priced; only the order of same-family neighbours changes.
 */
export function diversify(items, familyOf = dealFamily) {
  const queue = items.slice();
  const out = [];
  let last = null;
  while (queue.length) {
    let idx = queue.findIndex((item) => familyOf(item) !== last);
    if (idx < 0) idx = 0;
    const [item] = queue.splice(idx, 1);
    out.push(item);
    last = familyOf(item);
  }
  return out;
}
