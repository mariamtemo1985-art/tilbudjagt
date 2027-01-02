"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import PriceSearch from "@/components/pages/price-search";
import type { CrossComparison, UnitComparison } from "@/lib/price-comparisons";

const kr = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const kr0 = new Intl.NumberFormat("da-DK", {
  style: "currency",
  currency: "DKK",
  maximumFractionDigits: 0,
});
const dateFmt = new Intl.DateTimeFormat("da-DK", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Copenhagen",
});

type Props = {
  cross: CrossComparison[];
  unit: UnitComparison[];
  directoryCount?: number;
  feedStoreCount?: number;
};

export default function PriceCompare({ cross, unit, directoryCount = 0, feedStoreCount = 0 }: Props) {
  const [searchActive, setSearchActive] = useState(false);
  const money = (n: number) => (Number.isInteger(n) ? kr0.format(n) : kr.format(n));

  return (
    <section className="wrap home-compare" id="prissammenligning" aria-labelledby="compare-title">
      <div className="section-title">
        <div>
          <p className="eyebrow">PRISSAMMENLIGNING</p>
          <h2 id="compare-title">Søg og sammenlign priser</h2>
          <p className="home-compare-intro">
            Søg i priserne fra butikkernes egne feeds. Fragt og leveringstid står ikke i feedet – tjek dem hos butikken.
          </p>
        </div>
      </div>

      <PriceSearch onActiveChange={setSearchActive} directoryCount={directoryCount} feedStoreCount={feedStoreCount} />

      {!searchActive && (cross.length > 0 || unit.length > 0) && (
        <p className="compare-examples-note">
          <strong>Eksempler – ikke aktuelle tilbud</strong> fra vores feeds (fx fra tidligere læsninger). Søg efter et produkt for at se dine egne resultater.
        </p>
      )}

      {!searchActive && cross.length > 0 && (
        <div className="home-compare-grid">
          {cross.map((c) => {
            const diff = Math.max(...c.rows.map((r) => r.price)) - Math.min(...c.rows.map((r) => r.price));
            return (
              <article className="compare-card" key={c.id}>
                <h3 translate="no">{c.title} <span className="compare-example-badge">Eksempel</span></h3>
                <ul>
                  {c.rows.map((r) => (
                    <li className="compare-row" key={r.store}>
                      <span className="compare-store" translate="no">{r.store}</span>
                      <span className="compare-price" translate="no">{money(r.price)}</span>
                      <a
                        className="compare-link tj-affiliate-cta"
                        href={r.url}
                        target="_blank"
                        rel="sponsored nofollow noopener noreferrer" data-affiliate="1"
                        aria-label={`${c.title} hos ${r.store}`}
                      >
                        Se hos {r.store} <ArrowRight size={12} />
                      <span className="tj-reklamelink">Reklamelink</span></a>
                      <time className="deal-checked compare-checked" {...{ datetime: r.checkedAt }}>
                        Tjekket {dateFmt.format(new Date(r.checkedAt))}
                      </time>
                    </li>
                  ))}
                </ul>
                <p className="compare-diff">
                  Forskel: <strong>{kr.format(diff)}</strong> mellem laveste og højeste pris.
                </p>
              </article>
            );
          })}
        </div>
      )}

      {!searchActive && unit.length > 0 && (
        <div className="home-compare-unit">
          <h3>Enhedspris – ikke et tilbud <span className="compare-example-badge">Eksempel</span></h3>
          <p className="compare-unit-intro">
            Samme produkt i forskellige pakningsstørrelser hos samme butik. Ikke en sammenligning af to tilbud.
          </p>
          {unit.map((u) => (
            <div className="compare-unit-card" key={u.id}>
              <p className="compare-unit-title" translate="no">
                {u.title} · {u.store}
              </p>
              <ul>
                {u.rows.map((r) => (
                  <li className="compare-row" key={r.label}>
                    <span className="compare-store" translate="no">{r.label}</span>
                    <span className="compare-price" translate="no">{money(r.price)}</span>
                    <span className="compare-unit-price" translate="no">
                      = {kr.format(r.unitPrice)} / {r.unitLabel}
                    </span>
                    <a
                      className="compare-link tj-affiliate-cta"
                      href={r.url}
                      target="_blank"
                      rel="sponsored nofollow noopener noreferrer" data-affiliate="1"
                      aria-label={`${u.title} ${r.label} hos ${u.store}`}
                    >
                      Se hos {u.store} <ArrowRight size={12} />
                    <span className="tj-reklamelink">Reklamelink</span></a>
                    <time className="deal-checked compare-checked" {...{ datetime: r.checkedAt }}>
                      Tjekket {dateFmt.format(new Date(r.checkedAt))}
                    </time>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <p className="affiliate-note">Links kan give os provision. Din pris ændres ikke.</p>
    </section>
  );
}
