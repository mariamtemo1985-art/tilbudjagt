import "server-only";
import { searchPrices, type SearchRow } from "@/lib/price-search";

/**
 * Dated, real feed prices for guide examples. Every row comes from the live
 * Partner-ads index (max 48 hours old) and shows the exact feed-read time.
 * A product missing from the index is listed honestly as "ikke i feeds".
 */
export type PricePick = { label: string; query: string; maxPrice?: number };

export default function GuidePricePicks({ picks, caption }: { picks: PricePick[]; caption: string }) {
  const now = new Date();
  const rows = picks.map((pick) => {
    const res = searchPrices(pick.query, now);
    const row: SearchRow | undefined = res.groups.flatMap((g) => g.rows)
      .filter((r) => (pick.maxPrice ? r.price <= pick.maxPrice : true))
      .sort((a, b) => a.price - b.price)[0];
    return { pick, row, fresh: res.fresh };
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
