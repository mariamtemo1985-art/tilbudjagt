"use client";
import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import CopyCode from "@/components/copy-code";
import StoreLogo from "@/components/store-logo";
import { ACTIVE_COUPONS, COUPONS_ARE_FRESH, COUPONS_CHECKED_DATE, COUPONS_LINK_CHECKED, type Coupon } from "@/lib/coupons";
import type { Locale } from "@/lib/i18n";

type CouponWithTerms = Coupon & { conditions?: string; exclusions?: string };
export default function CouponDirectory({ lang = "da" }: { lang?: Locale }) {
  const [q, setQ] = useState("");
  const [store, setStore] = useState("all");
  const coupons = useMemo(() => {
    const unique = new Map<string, CouponWithTerms>();
    for (const coupon of ACTIVE_COUPONS as CouponWithTerms[]) {
      if (!unique.has(coupon.slug)) unique.set(coupon.slug, coupon);
    }
    return [...unique.values()];
  }, []);
  // The example may only name codes that are visible right now (never a hidden one).
  const placeholder = coupons.length > 1 ? `Fx ${coupons[0].code} eller ${coupons[1].store}` : coupons.length === 1 ? `Fx ${coupons[0].code}` : "Fx butiksnavn";
  const needle = q.trim().toLocaleLowerCase("da-DK");
  const filtered = coupons.filter((coupon) => (store === "all" || coupon.slug === store) &&
    (!needle || `${coupon.store} ${coupon.title} ${coupon.code} ${coupon.description}`.toLocaleLowerCase("da-DK").includes(needle)));
  if (coupons.length === 0) {
    return (
      <div className="coupon-directory">
        <p className="ps-empty-box" data-coupons-empty="1">
          Vi viser ingen rabatkoder lige nu. Vi tager kun en kode med, når den er set med egne øjne i
          butikkens partnerprogram højst {7} dage før, og koden er trukket ud, indtil den er bekræftet igen.
          Kig i ugens tilbud nedenfor eller hos butikken.
        </p>
      </div>
    );
  }
  return (
    <div className="coupon-directory">
      <div className="coupon-controls">
        <label>Søg efter butik eller kode<input type="search" value={q} onChange={(event) => setQ(event.target.value)} placeholder={placeholder} autoComplete="off" maxLength={80} /></label>
        <label>Butik<select value={store} onChange={(event) => setStore(event.target.value)}><option value="all">Alle butikker</option>{coupons.map((coupon) => <option key={coupon.slug} value={coupon.slug}>{coupon.store}</option>)}</select></label>
        {(q || store !== "all") && <button type="button" onClick={() => { setQ(""); setStore("all"); }}>Nulstil filtre</button>}
      </div>
      <p className="coupon-result-count" role="status">{filtered.length} af {coupons.length} aktive koder. En kode uden udløbsdato kan stadig udløbe uden varsel.</p>
      <p className="coupon-global-note">
        {COUPONS_ARE_FRESH ? `Koderne er gennemgået ${COUPONS_CHECKED_DATE}.` : ""}
        {COUPONS_LINK_CHECKED
          ? ` Links kontrolleret ${COUPONS_LINK_CHECKED}; det bekræfter ikke koden eller rabatten.`
          : ""}{" "}
        Vi har ikke gennemført en betalingstest: kontrollér rabatten i kurven før betaling.
      </p>
      {filtered.length === 0 && <p className="ps-empty-box">Ingen aktive koder matcher søgningen. Nulstil filtrene og prøv et andet butiksnavn.</p>}
      <div className="coupon-grid">
        {filtered.map((coupon) => (
          <article className="coupon-card" key={coupon.slug}>
            <div className="coupon-head">
              <StoreLogo slug={coupon.slug} name={coupon.store} />
              <div><h3 className="coupon-store-name">{coupon.store}</h3><p>{coupon.title}</p></div>
            </div>
            <CopyCode code={coupon.code} lang={lang} />
            <p className="coupon-desc">{coupon.description}</p>
            {/* Round 23: every card states its expiry, also when the program gives none. */}
            <p className="coupon-expiry">{/\d/.test(coupon.expires) ? `Gyldig til: ${coupon.expires}` : "Udløbsdato: ikke oplyst i partnerprogrammet – koden kan udløbe uden varsel."}</p>
            <details className="coupon-details">
              <summary>Betingelser og undtagelser</summary>
              <p><strong>Betingelser:</strong> {coupon.conditions || "Ikke bekræftet – tjek hos butikken."}</p>
              <p><strong>Undtagelser:</strong> {coupon.exclusions || "Minimumskøb og øvrige undtagelser er ikke bekræftet."}</p>
            </details>
            <a className="coupon-cta tj-affiliate-cta" href={coupon.url} target="_blank" rel="sponsored nofollow noopener" data-affiliate="1">Brug koden hos <span translate="no">{coupon.store}</span> <ArrowRight size={15} aria-hidden="true" /><span className="tj-reklamelink">Reklamelink</span></a>
          </article>
        ))}
      </div>
    </div>
  );
}
