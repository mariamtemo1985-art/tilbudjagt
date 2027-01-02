"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Search } from "lucide-react";

type Row = { store: string; storeSlug: string; name: string; price: number; url: string; checkedAt: string };
type Group = { key: string; title: string; storeCount: number; rows: Row[] };
type Result = { ok: boolean; fresh: boolean; query: string; checkedAt: string | null; storesChecked: number; totalItems: number; groups: Group[]; suggestions: Row[] };
type Sort = "price" | "stores" | "name";

const kr = new Intl.NumberFormat("da-DK", { style: "currency", currency: "DKK", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const kr0 = new Intl.NumberFormat("da-DK", { style: "currency", currency: "DKK", maximumFractionDigits: 0 });
const stamp = new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Copenhagen" });
const money = (n: number) => (Number.isInteger(n) ? kr0.format(n) : kr.format(n));
const cleanName = (n: string) => n.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const normalize = (n: string) => cleanName(n).toLocaleLowerCase("da-DK").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Danish plurals for counts shown in the result text ("1 butik", "3 butikker"). */
const stores = (n: number) => `${n} ${n === 1 ? "butik" : "butikker"}`;
// Round 23: typing no longer rewrites the address while the visitor writes;
// only a submitted search (or clearing a submitted one) updates /?q=.
function updateQueryUrl(query: string, push: boolean) {
  const url = new URL(window.location.href);
  if (query.trim().length >= 2) url.searchParams.set("q", query.trim());
  else url.searchParams.delete("q");
  const next = `${url.pathname}${url.search}${url.hash}`;
  if (push) window.history.pushState(window.history.state, "", next);
  else window.history.replaceState(window.history.state, "", next);
}

export default function PriceSearch({ onActiveChange, directoryCount = 0, feedStoreCount = 0 }: { onActiveChange?: (active: boolean) => void; directoryCount?: number; feedStoreCount?: number }) {
  const [q, setQ] = useState("");
  const [data, setData] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [store, setStore] = useState("all");
  const [maxPrice, setMaxPrice] = useState("all");
  const [sort, setSort] = useState<Sort>("price");
  const seq = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = useRef(false);
  const baseTitle = useRef("");
  const active = q.trim().length >= 2;

  useEffect(() => {
    baseTitle.current = document.title;
  }, []);

  // Header «Søg» (mobile) links to /#prissammenligning: focus the field only
  // when the visitor asked for it via the hash, never on a normal visit.
  const inputEl = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const focusIfAsked = () => {
      if (window.location.hash === "#prissammenligning" && inputEl.current) {
        inputEl.current.focus({ preventScroll: true });
      }
    };
    focusIfAsked();
    window.addEventListener("hashchange", focusIfAsked);
    return () => window.removeEventListener("hashchange", focusIfAsked);
  }, []);

  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  // React re-applies the hoisted Next.js <title> once right after hydration,
  // which would wipe a title set from an effect on first load (/?q=…). While a
  // search is active, keep the result title in sync with the <title> element.
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!active) {
      if (baseTitle.current) document.title = baseTitle.current;
      return;
    }
    const want = `Søgeresultater for «${q.trim()}» | TilbudJagt.dk`;
    const apply = () => { if (document.title !== want) document.title = want; };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [active, q]);

  // Search-result pages with a query are thin and must not be indexed:
  // noindex,follow while a search is active, restored afterwards. The
  // canonical stays the clean homepage URL (app/layout.tsx), so there is no
  // canonical/robots conflict and no redirect loop.
  useEffect(() => {
    if (typeof document === "undefined") return;
    let meta = document.querySelector('meta[name="robots"][data-search-robots]') as HTMLMetaElement | null;
    if (active) {
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", "robots");
        meta.setAttribute("data-search-robots", "1");
        document.head.appendChild(meta);
      }
      meta.content = "noindex, follow";
    } else if (meta) {
      meta.remove();
    }
  }, [active]);

  const runQuery = useCallback(async (query: string) => {
    const text = query.trim();
    if (timer.current) clearTimeout(timer.current);
    const id = ++seq.current;
    setData(null);
    setFailed(false);
    if (text.length < 2) { setBusy(false); return; }
    setBusy(true);
    try {
      const res = await fetch(`/api/compare?q=${encodeURIComponent(text)}`, { cache: "no-store" });
      if (!res.ok) throw new Error("http");
      const json = (await res.json()) as Result;
      if (id === seq.current) setData(json);
    } catch {
      if (id === seq.current) { setData(null); setFailed(true); }
    } finally {
      if (id === seq.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get("q") || "";
    if (initial) setQ(initial);
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const id = ++seq.current;
    setData(null);
    setFailed(false);
    setStore("all");
    setMaxPrice("all");
    const text = q.trim();
    if (text.length < 2) { setBusy(false); return; }
    setBusy(true);
    timer.current = setTimeout(() => {
      if (id === seq.current) void runQuery(text);
    }, 350);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [q, runQuery]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    updateQueryUrl(q, true);
    void runQuery(q);
  };
  const Link = ({ row, label }: { row: Row; label: string }) => (
    <a className="ps-link tj-affiliate-cta" href={row.url} target="_blank" rel="sponsored nofollow noopener noreferrer" data-affiliate="1" aria-label={`${label} hos ${row.store} – Reklamelink`}>
      Se hos {row.store}<span className="tj-reklamelink">Reklamelink</span><ArrowRight size={12} aria-hidden="true" />
    </a>
  );

  const limit = maxPrice === "all" ? Infinity : Number(maxPrice);
  const groups = (data?.groups || []).map((group) => {
    const rows = group.rows.filter((row) => (store === "all" || row.storeSlug === store) && row.price <= limit).sort((a, b) => a.price - b.price);
    return { ...group, rows, storeCount: new Set(rows.map((row) => row.storeSlug)).size };
  }).filter((group) => group.rows.length > 0).sort((a, b) =>
    sort === "name" ? a.title.localeCompare(b.title, "da") : sort === "stores" ? b.storeCount - a.storeCount || a.rows[0].price - b.rows[0].price : a.rows[0].price - b.rows[0].price || b.storeCount - a.storeCount,
  );
  const suggestions = (data?.suggestions || []).filter((row) => (store === "all" || row.storeSlug === store) && row.price <= limit).sort((a, b) => a.price - b.price);
  const resultRows = [...groups.flatMap((group) => group.rows), ...suggestions];
  const storeOptions = [...new Map(resultRows.map((row) => [row.storeSlug, row.store])).entries()];
  const latestRead = resultRows.map((row) => row.checkedAt).sort().reverse()[0] || data?.checkedAt;
  const matchedStores = new Set(groups.flatMap((group) => group.rows.map((row) => row.storeSlug))).size;
  const matchedItems = groups.flatMap((group) => group.rows).length;

  return (
    <div className="price-search">
      <form className="ps-form" onSubmit={onSubmit} role="search">
        <label className="ps-label" htmlFor="ps-input">Søg efter en vare – fx «spejlæg» eller «Sharpie»</label>
        <div className="ps-row">
          <Search size={16} aria-hidden="true" />
          <input id="ps-input" ref={inputEl} type="search" value={q} onChange={(event) => setQ(event.target.value)} placeholder="Skriv et produktnavn" autoComplete="off" enterKeyHint="search" maxLength={60} />
          <button type="submit" disabled={busy || q.trim().length < 2}>{busy ? "Søger…" : "Søg"}</button>
        </div>
      </form>
      <div className="ps-results" aria-live="polite" aria-busy={busy}>
        {failed && <p className="ps-empty">Søgningen kunne ikke hentes. Vi viser ingen gamle resultater; prøv igen.</p>}
        {data && !data.ok && <p className="ps-empty">Prisdata er ældre end 48 timer og vises ikke som aktuelle. Vi venter på en ny feedudlæsning.</p>}
        {data && data.ok && groups.length > 0 && (
          <>
            <h3 className="ps-title">Resultater for «{cleanName(data.query)}»</h3>
            <p className="ps-meta">Søgt i produktfeeds fra {stores(data.storesChecked)}. {matchedItems} prissvar fra {stores(matchedStores)} matcher «{cleanName(data.query)}».{directoryCount > 0 ? ` Butiksoversigten på /butikker viser alle ${directoryCount} butikker på TilbudJagt; søgningen her dækker kun de${feedStoreCount > 0 ? ` ${feedStoreCount}` : ""} butikker, der deler produktfeeds.` : " Ikke alle danske butikker er med."}</p>
            <div className="ps-controls" aria-label="Sortér og filtrer resultater">
              <label htmlFor="ps-store">Butik<select id="ps-store" value={store} onChange={(event) => setStore(event.target.value)}><option value="all">Alle resultatbutikker</option>{storeOptions.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}</select></label>
              <label htmlFor="ps-max">Højeste pris<select id="ps-max" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)}><option value="all">Alle</option><option value="250">250 kr.</option><option value="500">500 kr.</option><option value="1000">1.000 kr.</option><option value="2000">2.000 kr.</option></select></label>
              <label htmlFor="ps-sort">Sortér<select id="ps-sort" value={sort} onChange={(event) => setSort(event.target.value as Sort)}><option value="price">Laveste pris først</option><option value="stores">Flest butikker først</option><option value="name">Produktnavn</option></select></label>
              {(store !== "all" || maxPrice !== "all" || sort !== "price") && <button type="button" className="ps-reset" onClick={() => { setStore("all"); setMaxPrice("all"); setSort("price"); }}>Nulstil filtre</button>}
            </div>
            <ul className="ps-groups">
              {groups.map((group) => (
                <li className="ps-group" key={group.key}>
                  <div className="ps-group-head">
                    <h3 translate="no">{cleanName(group.title)}</h3>
                    <span className={`ps-badge${group.storeCount > 1 ? " multi" : ""}`}>{group.storeCount > 1 ? `${group.storeCount} butikker med dette produkt i vores feeds` : "Kun ét matchende feed – ingen butikssammenligning"}</span>
                  </div>
                  <ul>
                    {group.rows.map((row, index) => (
                      <li className="ps-row-item" key={row.storeSlug}>
                        <span className="ps-store" translate="no">{row.store}</span>
                        <span className="ps-price-wrap"><small>Pris før fragt</small><span className="ps-price" translate="no">{money(row.price)}</span></span>
                        {index > 0 && <span className="ps-diff" translate="no">+{money(row.price - group.rows[0].price)} mod laveste matchende pris før fragt</span>}
                        {normalize(row.name) !== normalize(group.title) && <span className="ps-name ps-variant" translate="no">{cleanName(row.name)}</span>}
                        <time className="ps-checked" dateTime={row.checkedAt}>Pris læst {stamp.format(new Date(row.checkedAt))}</time>
                        <Link row={row} label={cleanName(group.title)} />
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <p className="ps-note">Hver række viser den faktiske feedudlæsningstid, ikke en ny pris i butikken. Fragt, levering og den endelige pris er ikke bekræftet. {latestRead ? `Seneste viste udlæsning: ${stamp.format(new Date(latestRead))} (dansk tid).` : ""} Links kan give os provision. Din pris ændres ikke.</p>
          </>
        )}
        {data && data.ok && groups.length === 0 && (
          <div className="ps-empty-box">
            <h3 className="ps-title">Ingen resultater for «{cleanName(data.query)}»</h3>
            <p className="ps-empty">Ingen matchende produktfeeds hos vores {stores(data.storesChecked)}{(store !== "all" || maxPrice !== "all") ? " med de valgte filtre" : ""}. Prøv et kortere produktnavn eller nulstil filtre.</p>
            {data.suggestions.length > 0 && <p className="ps-sugg-title">Nære forslag fra vores feeds – ikke et bekræftet match:</p>}
            {suggestions.length > 0 ? (
              <ul className="ps-suggestions">
                {suggestions.map((row) => (
                  <li key={`${row.storeSlug}-${normalize(row.name)}`}>
                    <span className="ps-store" translate="no">{row.store}</span>
                    <span className="ps-price-wrap"><small>Pris før fragt</small><span className="ps-price" translate="no">{money(row.price)}</span></span>
                    <span className="ps-name" translate="no">{cleanName(row.name)}</span>
                    <time className="ps-checked" dateTime={row.checkedAt}>Pris læst {stamp.format(new Date(row.checkedAt))}</time>
                    <Link row={row} label={cleanName(row.name)} />
                  </li>
                ))}
              </ul>
            ) : <p className="ps-sugg-title">Ingen nære forslag under de valgte filtre. Prøv igen uden filtre.</p>}
            <p className="ps-note">Fragt er ikke inkluderet. Links kan give os provision; din pris ændres ikke.</p>
          </div>
        )}
      </div>
    </div>
  );
}
