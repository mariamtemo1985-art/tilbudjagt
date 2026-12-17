/** Shared catalogue policy: do not present unsupported/unsafe categories. */
export const BLOCKED_CATEGORY = /^(?:none|null|undefined|intim|voksen legetøj|voksen legetoej|stimulans|ham|kondomer|glidecreme, gel & olier|vin & cocktail|øl|spiritus|alkohol|adult|erotic|alcohol)$/i;
const BLOCKED_CATEGORY_PART = /(?:^|\s|>)(?:voksen\s*leget[øo]j|erotik|porno|seksual|kondom|glidecreme|stimulans|alkohol|spiritus|vin\s*&\s*cocktail)(?:$|\s|>|<)/i;
const BLOCKED_NAME = /\b(?:sexleget[øo]j|sexlegetøj|voksenleget[øo]j|erotisk[e]?\s*(?:produkt|leget[øo]j)?|pornografisk|glidecreme|kondom(?:er)?|penisring|vagina|dildo|buttplug)\b/i;
const ALCOHOL_NAME = /(?<![\p{L}\p{N}])(?:rødvin|hvidvin|rosévin|mousserende\s+vin|hvidtøl|julebryg|juleøl|spiritus|vodka|whisky|rom\s+\d|likør|whiskey|gin|rom|øl|cider|prosecco|champagne|snaps|vin|vins)(?![\p{L}\p{N}])/iu;

export function normalizeCategory(value) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

/** None/empty categories and adult/alcohol categories never enter the public catalogue. */
export function isBlockedProduct(product) {
  const category = normalizeCategory(product?.category);
  const name = normalizeCategory(product?.name || product?.title);
  return !category || BLOCKED_CATEGORY.test(category) || BLOCKED_CATEGORY_PART.test(category) ||
    BLOCKED_NAME.test(name) || ALCOHOL_NAME.test(name);
}

/*
 * Feed-title hygiene.
 * A "long part code" is the toner/drum style identifier, e.g. Xerox 006R01824
 * or 108R01124: three digits, one letter, five digits. Merchant feeds often
 * repeat it at the end of the title ("... 108R01124 - Kompatibel") or, worse,
 * carry two different codes for one product. A repeated code is removed; a
 * title with two different codes cannot be verified and is rejected instead
 * of guessed. The same rule runs at import, at deal building and in the
 * content guard, so cleaned titles cannot be overwritten by a new feed read.
 */
export const LONG_PART_CODE = /\b\d{3}[A-Z]\d{5}\b/gi;
const LONG_PART_CODE_ONE = /\b\d{3}[A-Z]\d{5}\b/i;

function partCodes(value) {
  return (normalizeCategory(value).match(LONG_PART_CODE) || []).map((code) => code.toUpperCase());
}

/** null when the title is publishable, otherwise a short reason. */
export function titleIssue(title) {
  const codes = partCodes(title || "");
  const seen = new Set();
  for (const code of codes) {
    if (seen.has(code)) return `repeated part code ${code}`;
    seen.add(code);
  }
  if (seen.size > 1) return `conflicting part codes ${Array.from(seen).join(" / ")}`;
  return null;
}

/** Removes a repeated part code (keeps the first) and tidies whitespace. */
export function cleanFeedTitle(title) {
  const seen = new Set();
  const kept = [];
  let removed = false;
  for (const token of normalizeCategory(title).split(" ")) {
    const bare = token.replace(/[^\p{L}\p{N}]/gu, "");
    if (bare && LONG_PART_CODE_ONE.test(token) && bare.length === token.length) {
      const key = token.toUpperCase();
      if (seen.has(key)) { removed = true; continue; }
      seen.add(key);
    }
    kept.push(token);
  }
  const out = kept.join(" ").replace(/\s+/g, " ");
  return (removed ? out.replace(/[\s,;/–-]+$/u, "") : out).trim();
}
