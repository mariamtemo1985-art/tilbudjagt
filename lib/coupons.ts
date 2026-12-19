import raw from "@/content/coupons.json";
import meta from "@/content/coupons-meta.json";
import dealsMeta from "@/content/deals-meta.json";

export type Coupon = {
  store: string;
  slug: string;
  title: string;
  code: string;
  description: string;
  expires: string;
  url: string;
  conditions?: string;
  exclusions?: string;
};

const MONTHS: Record<string, number> = {
  januar: 0,
  februar: 1,
  marts: 2,
  april: 3,
  maj: 4,
  juni: 5,
  juli: 6,
  august: 7,
  september: 8,
  oktober: 9,
  november: 10,
  december: 11,
};

/**
 * Coupons store the expiry as Danish free text ("30. november 2026",
 * "31. december 2026", "Løbende" or "Ingen udløbsdato oplyst").
 * Only a concrete date can expire; open-ended codes stay visible.
 */
export function parseCouponExpiry(value: string): Date | null {
  const match = value.match(/(\d{1,2})\.\s*([a-zæøå]+)\s*(\d{4})/i);
  if (!match) return null;
  const day = Number.parseInt(match[1], 10);
  const month = MONTHS[match[2].toLowerCase()];
  const year = Number.parseInt(match[3], 10);
  if (!Number.isFinite(day) || month === undefined) return null;
  // End of the stated day, Danish time.
  return new Date(`${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}T23:59:59+01:00`);
}

export function isCouponActive(coupon: Coupon, now = new Date()): boolean {
  const expiry = parseCouponExpiry(coupon.expires);
  return expiry === null || expiry.getTime() >= now.getTime();
}

export const ACTIVE_COUPONS: Coupon[] = (raw as Coupon[]).filter((coupon) =>
  isCouponActive(coupon),
);

export const COUPONS_CHECKED = new Date(meta.checkedAt).toLocaleDateString(
  "da-DK",
  { day: "numeric", month: "long", year: "numeric" },
);

export const COUPONS_CHECKED_AT = meta.checkedAt;
export const COUPONS_CHECKED_DATE = COUPONS_CHECKED;

export function couponAgeDays(now = new Date()): number {
  return (now.getTime() - new Date(COUPONS_CHECKED_AT).getTime()) / 86_400_000;
}

/** The site may say "checked" only while the coupon review is at most 7 days old. */
export const COUPONS_ARE_FRESH = couponAgeDays() <= 7;

export const COUPONS_PAGE_UPDATED = new Date(Math.max(new Date(COUPONS_CHECKED_AT).getTime(), new Date(dealsMeta.checkedAt).getTime())).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" });
export const COUPONS_LINK_CHECKED = meta.linksCheckedAt ? new Date(meta.linksCheckedAt).toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" }) : null;
