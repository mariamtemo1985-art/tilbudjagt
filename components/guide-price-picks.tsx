import "server-only";
import { searchPrices, type SearchRow } from "@/lib/price-search";

/**
 * Dated, real feed prices for guide examples. Every row comes from the live
 * Partner-ads index (max 48 hours old) and shows the exact feed-read time.
 * A product missing from the index is listed honestly as "ikke i feeds".
 */
export type PricePick = { label: string; query: string; maxPrice?: number };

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
  const dk = (iso: string) =>
    new Date(iso).toLocaleString("da-DK", { timeZone: "Europe/Copenhagen", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const money = (n: number) => `${n.toLocaleString("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr.`;
  return (
    <div className="guide-price-picks">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr><th scope="col">Produkt</th><th scope="col">Butik</th><th scope="col">Pris</th><th scope="col">Tjekket</th><th scope="col">Link</th></tr>
        </thead>
        <tbody>
          {rows.map(({ pick, row }) => (
            <tr key={pick.label}>
              <td data-label="Produkt">{pick.label}</td>
              <td data-label="Butik">{row ? row.store : "Ikke i vores feeds lige nu"}</td>
              <td data-label="Pris">{row ? money(row.price) : "–"}</td>
              <td data-label="Tjekket">{row ? <time {...{ datetime: row.checkedAt }}>{dk(row.checkedAt)}</time> : "–"}</td>
              <td data-label="Link">{row ? <a className="tj-affiliate-cta" href={row.url} rel="sponsored nofollow noopener" data-affiliate="1" target="_blank">Se hos {row.store}<span className="tj-reklamelink">Reklamelink</span></a> : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="guide-price-note">Priser er læst fra butikkernes feeds på det viste tidspunkt og kan ændre sig. Fragt er ikke med i feedet. Links til butikker kan give TilbudJagt en kommission, uden at du betaler mere.</p>
    </div>
  );
}
