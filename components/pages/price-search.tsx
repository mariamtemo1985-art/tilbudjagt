"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Search } from "lucide-react";

type Row = {
  store: string;
  storeSlug: string;
  name: string;
  price: number;
  url: string;
  checkedAt: string;
};
type Group = { key: string; title: string; storeCount: number; rows: Row[] };
type Result = {
  ok: boolean;
  fresh: boolean;
  query: string;
  checkedAt: string | null;
  storesChecked: number;
  totalItems: number;
  groups: Group[];
  suggestions: Row[];
};

const kr = new Intl.NumberFormat("da-DK", { style: "currency", currency: "DKK", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const kr0 = new Intl.NumberFormat("da-DK", { style: "currency", currency: "DKK", maximumFractionDigits: 0 });
const stamp = new Intl.DateTimeFormat("da-DK", {
  day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Copenhagen",
});
const money = (n: number) => (Number.isInteger(n) ? kr0.format(n) : kr.format(n));
const cleanName = (n: string) => n.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

export default function PriceSearch() {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  const seq = useRef(0);

  const run = async (query: string) => {
    const text = query.trim();
    if (text.length < 2) {
      setData(null);
      setFailed(false);
      return;
    }
    const id = ++seq.current;
    setBusy(true);
    setFailed(false);
    try {
      const res = await fetch(`/api/compare?q=${encodeURIComponent(text)}`, { cache: "no-store" });
      if (!res.ok) throw new Error("http");
      const json = (await res.json()) as Result;
      if (id === seq.current) setData(json);
    } catch {
      if (id === seq.current) {
        setFailed(true);
        setData(null);
      }
    } finally {
      if (id === seq.current) setBusy(false);
    }
  };

  useEffect(() => {
    if (q.trim().length < 2) {
      setData(null);
      return;
    }
    const t = setTimeout(() => run(q), 350);
    return () => clearTimeout(t);
  }, [q]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(q);
  };

  const Link = ({ r, label }: { r: Row; label: string }) => (
    <a
      className="ps-link"
      href={r.url}
      target="_blank"
      rel="sponsored nofollow noopener noreferrer" data-affiliate="1"
      aria-label={`${label} hos ${r.store} – Reklamelink`}
    >
      Se hos {r.store} <span className="tj-reklamelink">Reklamelink</span> <ArrowRight size={12} />
    </a>
  );

  return (
    <div className="price-search">
      <form className="ps-form" onSubmit={onSubmit} role="search">
        <label className="ps-label" htmlFor="ps-input">
          Søg efter en vare – fx «Spejle æg» eller «Sharpie»
        </label>
        <div className="ps-row">
          <Search size={16} aria-hidden="true" />
          <input
            id="ps-input"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Skriv et produktnavn"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={60}
          />
          <button type="submit" disabled={busy || q.trim().length < 2}>
            {busy ? "Søger…" : "Søg"}
          </button>
        </div>
      </form>

      <div className="ps-results" aria-live="polite">
        {failed && (
          <p className="ps-empty">Søgningen virker ikke lige nu. Prøv igen om lidt.</p>
        )}

        {data && !data.ok && (
          <p className="ps-empty">Prisdata er ældre end 48 timer og vises derfor ikke. Vi opdaterer dem automatisk hver dag.</p>
        )}

        {data && data.ok && data.groups.length > 0 && (
          <>
            <p className="ps-meta">
              {data.groups.length} {data.groups.length === 1 ? "resultat" : "resultater"} i feeds fra {data.storesChecked} butikker.
            </p>
            <ul className="ps-groups">
              {data.groups.map((g) => (
                <li className="ps-group" key={g.key}>
                  <div className="ps-group-head">
                    <h3 translate="no">{cleanName(g.title)}</h3>
                    <span className={`ps-badge${g.storeCount > 1 ? " multi" : ""}`}>
                      {g.storeCount > 1
                        ? `${g.storeCount} butikker i vores feeds`
                        : "Kun ét af vores feeds – ingen sammenligning mulig"}
                    </span>
                  </div>
                  <ul>
                    {g.rows.map((r, i) => (
                      <li className="ps-row-item" key={r.store + i}>
                        <span className="ps-store" translate="no">{r.store}</span>
                        <span className="ps-price" translate="no">{money(r.price)}</span>
                        {i > 0 && g.storeCount > 1 && (
                          <span className="ps-diff" translate="no">
                            +{money(r.price - g.rows[0].price)} mod laveste
                          </span>
                        )}
                        <span className="ps-name" translate="no">{cleanName(r.name)}</span>
                        <time className="ps-checked" dateTime={r.checkedAt}>Pris læst {stamp.format(new Date(r.checkedAt))}</time>
                        <Link r={r} label={cleanName(g.title)} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <p className="ps-note">
              Priser er læst fra butikkernes egne feeds {data.checkedAt ? stamp.format(new Date(data.checkedAt)) : ""} (dansk tid).
              Fragt er ikke med i feed-priserne – tjek fragt hos butikken. Links kan give os provision. Din pris ændres ikke.
              Vi søger kun i feeds fra {data.storesChecked} butikker, ikke i alle danske butikker.
            </p>
          </>
        )}

        {data && data.ok && data.groups.length === 0 && (
          <div className="ps-empty-box">
            <p className="ps-empty">
              Vi fandt ikke «{data.query}» i feeds fra vores {data.storesChecked} butikker. Vi viser kun priser, der
              kommer fra butikkerne selv, så vi opfinder ingen.
            </p>
            {data.suggestions.length > 0 ? (
              <>
                <p className="ps-sugg-title">Lignende varer, der findes i feeds lige nu:</p>
                <ul className="ps-suggestions">
                  {data.suggestions.map((r, i) => (
                    <li key={r.name + i}>
                      <span className="ps-store" translate="no">{r.store}</span>
                      <span className="ps-name" translate="no">{cleanName(r.name)}</span>
                      <span className="ps-price" translate="no">{money(r.price)}</span>
                      <time className="ps-checked" dateTime={r.checkedAt}>Pris læst {stamp.format(new Date(r.checkedAt))}</time>
                      <Link r={r} label={cleanName(r.name)} />
                    </li>
                  ))}
                </ul>
                <p className="ps-note">Links kan give os provision. Din pris ændres ikke. Fragt er ikke med i feed-priserne.</p>
              </>
            ) : (
              <p className="ps-sugg-title">Vi har heller ingen lignende vare i feeds lige nu.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
