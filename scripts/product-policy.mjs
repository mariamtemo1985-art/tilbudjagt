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
