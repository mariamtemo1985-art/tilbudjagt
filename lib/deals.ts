import rawDeals from "@/content/deals.json";
import rawMeta from "@/content/deals-meta.json";

export type DealSource = "partner-ads" | "awin" | "merchant-feed" | "manual";

export type Deal = {
  store: string;
  storeSlug: string;
  title: string;
  titleEn?: string;
  titleAr?: string;
  price: number;
  oldPrice: number;
  discount: number;
  image: string;
  url: string;
  campaign?: boolean;
  /** Category from the merchant feed (Danish), when the feed provides it. */
  category?: string;
  /** ISO date (YYYY-MM-DD) after which the deal is hidden automatically. */
  endsAt?: string;
  /** Exact moment the merchant feed confirmed this price and stock. */
  checkedAt: string;
  /** Where the price came from, not merely which store sells it. */
  source: DealSource;
  /** Stable feed identifier, e.g. partner-ads:feed:4459. */
  sourceFeed: string;
};

/** Safe shape for client components: no raw feed identifiers. */
export type DealCard = Omit<Deal, "source" | "sourceFeed">;

export type DealsMeta = {
  checkedAt: string;
  total: number;
  stores: Record<string, number>;
  feeds?: Record<string, { scanned: number; eligible: number; error: string | null }>;
  errors?: string[];
  generator?: string;
};

export const MAX_DEAL_AGE_HOURS = 48;

const DEALS = rawDeals as Deal[];
export const DEALS_META = rawMeta as DealsMeta;

const SOURCES = new Set<DealSource>([
  "partner-ads",
  "awin",
  "merchant-feed",
  "manual",
]);

const copenhagenToday = (now: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Copenhagen",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

export function parseDealCheckedAt(deal: Deal): Date | null {
  if (!deal.checkedAt) return null;
  const parsed = new Date(deal.checkedAt);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function isDealFresh(deal: Deal, now = new Date()): boolean {
  const checked = parseDealCheckedAt(deal);
  if (!checked) return false;
  const age = now.getTime() - checked.getTime();
  // A timestamp from the future is not a verified check.
  if (age < 0) return false;
  return age <= MAX_DEAL_AGE_HOURS * 60 * 60 * 1000;
}

export function isDealActive(deal: Deal, now = new Date()): boolean {
  return (
    Boolean(deal.store && deal.storeSlug && deal.title && deal.image && deal.url) &&
    Number.isFinite(deal.price) &&
    Number.isFinite(deal.oldPrice) &&
    deal.oldPrice > deal.price &&
    Boolean(deal.sourceFeed) &&
    SOURCES.has(deal.source) &&
    isDealFresh(deal, now) &&
    (!deal.endsAt || deal.endsAt >= copenhagenToday(now))
  );
}

export function getActiveDeals(now = new Date()): Deal[] {
  const seen = new Set<string>();
  const active: Deal[] = [];
  for (const deal of DEALS) {
    if (!isDealActive(deal, now)) continue;
    const key = `${deal.storeSlug}|${deal.title}|${deal.price}`;
    if (seen.has(key)) continue;
    seen.add(key);
    active.push(deal);
  }
  return active;
}

export function latestCheckedAt(deals: readonly Deal[]): string | null {
  let latest: Date | null = null;
  for (const deal of deals) {
    const checked = parseDealCheckedAt(deal);
    if (checked && (!latest || checked > latest)) latest = checked;
  }
  return latest ? latest.toISOString() : null;
}

/** Danish date in Copenhagen time, e.g. "15. december 2026". */
export function formatDealCheckedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("da-DK", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Copenhagen",
  }).format(date);
}

export function toDealCard(deal: Deal): DealCard {
  const { source: _source, sourceFeed: _sourceFeed, ...card } = deal;
  return card;
}

/** Feed facts only: savings in kroner, never a false before-price label. */
export function dealReason(deal: { discount: number; oldPrice: number; price: number; category?: string }): string {
  const save = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 0 }).format(Math.round(deal.oldPrice - deal.price));
  return `Spar ${save} kr. mod feedets førpris${deal.category ? `; feedkategori: «${deal.category}»` : ""}.`;
}

/**
 * Selection starts with the absolute saving in kroner, not discount percentage.
 * Round-robin across stores; no invented categories or price tiers. Real feed
 * categories, when present, are capped at two per category. Max two per store.
 */
export function getFeaturedDeals(limit = 20, now = new Date()): DealCard[] {
  const candidates = getActiveDeals(now)
    .filter((deal) => deal.oldPrice >= 80 && deal.discount >= 12 && deal.discount <= 80)
    .sort((a, b) => (b.oldPrice - b.price) - (a.oldPrice - a.price) || b.discount - a.discount);
  const groups = new Map<string, Deal[]>();
  for (const deal of candidates) {
    const list = groups.get(deal.storeSlug) || [];
    list.push(deal);
    groups.set(deal.storeSlug, list);
  }
  const selected: Deal[] = [];
  const storeCounts = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  const hasCategories = candidates.some((deal) => Boolean(deal.category));
  for (let round = 0; round < 2 && selected.length < limit; round += 1) {
    for (const list of groups.values()) {
      const deal = list[0];
      if (!deal || (storeCounts.get(deal.storeSlug) || 0) >= 2) continue;
      const category = deal.category ? deal.category.toLowerCase() : "";
      if (hasCategories && category && (categoryCounts.get(category) || 0) >= 2) continue;
      selected.push(deal);
      list.shift();
      storeCounts.set(deal.storeSlug, (storeCounts.get(deal.storeSlug) || 0) + 1);
      if (category) categoryCounts.set(category, (categoryCounts.get(category) || 0) + 1);
      if (selected.length >= limit) break;
    }
  }
  return selected.slice(0, limit).map(toDealCard);
}

export function getDealsByStore(
  storeSlug: string,
  limit = 3,
  now = new Date(),
): DealCard[] {
  return getActiveDeals(now)
    .filter((deal) => deal.storeSlug === storeSlug)
    .sort(
      (a, b) =>
        Number(Boolean(b.campaign)) - Number(Boolean(a.campaign)) ||
        b.discount - a.discount,
    )
    .slice(0, limit)
    .map(toDealCard);
}
