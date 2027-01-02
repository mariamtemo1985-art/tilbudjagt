import "server-only";
import { searchPrices, type SearchRow } from "@/lib/price-search";

/**
 * Dated, real feed prices for guide examples. Every row comes from the live
 * Partner-ads index (max 48 hours old) and shows the exact feed-read time.
 * A product missing from the index is listed honestly as "ikke i feeds".
 */
export type PricePick = { label: string; query: string; maxPrice?: number };

/** Parse "437 ml", "454 g", "1 ltr", "2 liter", "1 kg", "2,4 kg", "30 stk." from a product name.
 * Storage and power specs (128GB, 12GB, 20000 mAh, 65W) are removed first, so
 * "Galaxy A56 128GB/8GB" is never read as 8 grams with a nonsense unit price. */
export function parseSize(label: string): { amount: number; unit: "ml" | "g" | "stk" } | null {
  const cleaned = label.replace(/\d+(?:[.,]\d+)?\s*(gb|tb|mah|wh|w|v|hz|mm|cm|mp)\b/gi, " ");
  // "5G"/"4G" are network names, so the gram unit is matched case-sensitively.
  const m = cleaned.match(/(\d+(?:[.,]\d+)?)\s*(ml|cl|kg|liter|ltr|stk)\b/i) ?? cleaned.match(/(\d+(?:[.,]\d+)?)\s*(gram|g)\b/);
  if (!m) return null;
  const amount = Number(m[1].replace(",", "."));
  const unit = m[2].toLowerCase();
  if (unit === "ml") return { amount, unit: "ml" };
  if (unit === "cl") return { amount: amount * 10, unit: "ml" };
  if (unit === "liter" || unit === "ltr") return { amount: amount * 1000, unit: "ml" };
  if (unit === "g") return { amount, unit: "g" };
  if (unit === "kg") return { amount: amount * 1000, unit: "g" };
  return { amount, unit: "stk" };
}

/** One place for the gift-guide picks: the table and the "stores" box use it. */
export const JULEGAVE_PICKS: PricePick[] = [
  { label: "LEGO 40820 Opskaleret minifigur af julemanden", query: "LEGO 40820", maxPrice: 300 },
  { label: "LEGO Botanicals 10374 Buket af pink roser", query: "LEGO 10374", maxPrice: 300 },
  { label: "Brætspil Skyjo (nordisk + engelsk)", query: "Skyjo", maxPrice: 300 },
  { label: "Spil Exploding Kittens Original Nordic", query: "Exploding Kittens Original", maxPrice: 300 },
  { label: "OBH Nordica Æbleskivepande", query: "Æbleskivepande", maxPrice: 300 },
  { label: "WMF Steak Knives and Forks, 12 stk.", query: "WMF Steak Knives", maxPrice: 300 },
  { label: "VARTA Longlife AA-batterier, 30 stk.", query: "VARTA Longlife AA", maxPrice: 300 },
  { label: "Kaffebønner Arabica Crema 1 kg, Mount Hagen", query: "Mount Hagen Arabica Crema", maxPrice: 300 },
  { label: "Philips Hue White Ambiance GU10, 2-pak", query: "Philips Hue White ambiance GU10", maxPrice: 300 },
  { label: "OBH Nordica badevægt BMI Scale", query: "OBH Nordica Badevægt", maxPrice: 300 },
];

function pickRow(pick: PricePick, now: Date): SearchRow | undefined {
  const res = searchPrices(pick.query, now);
  return res.groups
    .flatMap((group) => group.rows)
    .filter((row) => (pick.maxPrice ? row.price <= pick.maxPrice : true))
    .sort((a, b) => a.price - b.price)[0];
}

/**
 * Stores the guide actually shows in its price table (in table order). The
 * "Butikker, guiden nævner" box uses this instead of a hand-written list, so
 * it cannot name a store the guide never mentions.
 */
export function pricePickStores(picks: PricePick[], now = new Date()): string[] {
  const slugs: string[] = [];
  for (const pick of picks) {
    const row = pickRow(pick, now);
    if (row && !slugs.includes(row.storeSlug)) slugs.push(row.storeSlug);
  }
  return slugs;
}

export default function GuidePricePicks({ picks, caption }: { picks: PricePick[]; caption: string }) {
  const now = new Date();
  const rows = picks.map((pick) => {
    const row = pickRow(pick, now);
    return { pick, row, fresh: Boolean(row) };
  });
  const fresh = rows.filter((r) => r.row);
  if (!fresh.length) return null;
  // A price older than 48 hours is never shown as a current price: it gets a
  // visible warning, and the gate check:guides fails the build without it.
  const PRICE_MAX_AGE_MS = 48 * 3600 * 1000;
  const isStale = (iso: string) => now.getTime() - new Date(iso).getTime() > PRICE_MAX_AGE_MS;
  const newest = fresh.map((r) => r.row!.checkedAt).sort().at(-1)!;
  const staleTable = isStale(newest);
  const dk = (iso: string) =>
    new Date(iso).toLocaleString("da-DK", { timeZone: "Europe/Copenhagen", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const money = (n: number) => `${n.toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr.`;
  const unitOf = (label: string): string | null => {
    const row = rows.find((r) => r.pick.label === label)?.row;
    // The feed row can name a pack size slightly differently; read the real row name.
    const size = parseSize(row?.name ?? label);
    if (!size || !row) return null;
    const per = row.price / size.amount;
    const digits = per < 1 ? 2 : 1;
    return `${per.toLocaleString("da-DK", { minimumFractionDigits: digits, maximumFractionDigits: digits })} kr./${size.unit === "stk" ? "stk." : size.unit}`;
  };
  return (
    <div className="guide-price-picks">
      {staleTable && (
        <p className="guide-price-stale" data-price-stale="1" role="alert">
          Priserne i tabellen er mere end 48 timer gamle og kan være forældede. Kontrollér den aktuelle pris hos butikken, før du køber.
        </p>
      )}
      {/* Round 23: only real feed prices are listed; empty «ikke i feeds» rows
          made the table look mostly empty. The table scrolls in its own box. */}
      <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr><th scope="col">Produkt</th><th scope="col">Butik</th><th scope="col">Pris</th><th scope="col">Pris pr. enhed</th><th scope="col">Tjekket</th><th scope="col">Link</th></tr>
        </thead>
        <tbody>
          {fresh.map(({ pick, row }) => (
            <tr key={pick.label}>
              <td data-label="Produkt">{pick.label}</td>
              <td data-label="Butik">{row!.store}</td>
              <td data-label="Pris">{isStale(row!.checkedAt) ? `${money(row!.price)} (ældre end 48 t)` : money(row!.price)}</td>
              <td data-label="Pris pr. enhed">{unitOf(pick.label) ?? "–"}</td>
              <td data-label="Tjekket"><time {...{ datetime: row!.checkedAt }}>{dk(row!.checkedAt)}</time></td>
              <td data-label="Link"><a className="tj-affiliate-cta" href={row!.url} rel="sponsored nofollow noopener" data-affiliate="1" target="_blank">Se hos <span translate="no">{row!.store}</span><span className="tj-reklamelink">Reklamelink</span></a></td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="guide-price-note">Enhedsprisen er regnet ud af prisen og størrelsen i produktnavnet. Priser er læst fra butikkernes feeds på det viste tidspunkt og kan ændre sig. Fragt er ikke med i feedet. Links til butikker kan give TilbudJagt en kommission, uden at du betaler mere.</p>
    </div>
  );
}
