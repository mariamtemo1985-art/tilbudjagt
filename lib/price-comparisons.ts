import "server-only";
import raw from "@/content/price-comparisons.json";
import { MAX_DEAL_AGE_HOURS } from "@/lib/deals";

export type CompareRow = {
  store: string;
  name: string;
  price: number;
  oldPrice: number;
  url: string;
  checkedAt: string;
  sourceFeed: string;
};

export type UnitRow = {
  label: string;
  qty: number;
  name: string;
  price: number;
  unitPrice: number;
  unitLabel: string;
  url: string;
  checkedAt: string;
  sourceFeed: string;
};

export type CrossComparison = {
  kind: "cross-store";
  id: string;
  title: string;
  rows: CompareRow[];
  lowest: CompareRow;
};

export type UnitComparison = {
  kind: "unit-price";
  id: string;
  title: string;
  store: string;
  rows: UnitRow[];
};

type Payload = {
  checkedAt: string;
  comparisons: CrossComparison[];
  unit: UnitComparison[];
  errors: string[];
};

const DATA = raw as unknown as Payload;

function isFresh(iso: string, now: Date): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const age = now.getTime() - d.getTime();
  return age >= 0 && age <= MAX_DEAL_AGE_HOURS * 60 * 60 * 1000;
}

/**
 * Comparisons whose every row was read from a merchant feed within the last
 * 48 hours. Anything older (or from a future timestamp) is dropped silently.
 */
export function getPriceComparisons(now = new Date()): {
  cross: CrossComparison[];
  unit: UnitComparison[];
  checkedAt: string | null;
} {
  const cross = DATA.comparisons.filter(
    (c) =>
      new Set(c.rows.map((r) => r.store)).size >= 2 &&
      c.rows.every((r) => r.price > 0 && isFresh(r.checkedAt, now)),
  );
  const unit = DATA.unit.filter(
    (u) => u.rows.length >= 2 && u.rows.every((r) => r.price > 0 && isFresh(r.checkedAt, now)),
  );
  const stamps = [...cross.flatMap((c) => c.rows), ...unit.flatMap((u) => u.rows)]
    .map((r) => r.checkedAt)
    .sort()
    .reverse();
  return { cross, unit, checkedAt: stamps[0] ?? null };
}
