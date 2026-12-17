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

/**
 * Short, honest reason why this product is in the weekly selection.
 * Only facts from the merchant feed: the real price drop against the feed's
 * own old price and the feed category. Nothing is invented.
 */
export function dealReason(deal: { discount: number; oldPrice: number; price: number; category?: string }): string {
  const kr = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 0 });
  const save = kr.format(Math.round(deal.oldPrice - deal.price));
  const cat = deal.category ? ` i kategorien «${deal.category}»` : "";
  return `Valgt fordi prisen er ${deal.discount} % lavere end feedets førpris (${save} kr.)${cat}.`;
}

/**
 * Pick one strong fresh deal per partner store, then fill up with the next
 * best offers. Nothing older than 48 hours can reach the front page.
 */
export function getFeaturedDeals(limit = 20, now = new Date()): DealCard[] {
  const active = getActiveDeals(now).sort((a, b) => b.discount - a.discount);
  const byStore = new Map<string, Deal>();

  for (const deal of active) {
    if (deal.discount < 20) continue;
    if (!byStore.has(deal.storeSlug)) byStore.set(deal.storeSlug, deal);
  }

  const unique = [...byStore.values()];
  const used = new Set(unique.map((deal) => `${deal.storeSlug}|${deal.title}`));
  const extras = active
    .filter(
      (deal) =>
        deal.discount >= 20 &&
        !used.has(`${deal.storeSlug}|${deal.title}`),
    )
    .slice(0, Math.max(0, limit - unique.length));

  return [...unique, ...extras].slice(0, limit).map(toDealCard);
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
