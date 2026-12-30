import "server-only";
import { tokenMatches } from "./search-match.mjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MAX_DEAL_AGE_HOURS } from "@/lib/deals";
import { isBlockedProduct } from "../scripts/product-policy.mjs";
import { isRetiredProduct } from "./retired-affiliates";

/**
 * Product search over the real Partner-ads feed index
 * (content/price-search.json, rebuilt by scripts/build-price-search-index.mjs
 * in the daily deals-refresh workflow). Every row carries the real price,
 * stock-checked name, one tracking URL and the exact feed-read time.
 * Rows older than 48 hours are never returned.
 */

export type SearchRow = {
  store: string;
  storeSlug: string;
  name: string;
  price: number;
  url: string;
  checkedAt: string;
};

export type SearchGroup = {
  key: string;
  title: string;
  storeCount: number;
  rows: SearchRow[];
};

export type SearchResult = {
  ok: boolean;
  fresh: boolean;
  query: string;
  checkedAt: string | null;
  storesChecked: number;
  totalItems: number;
  groups: SearchGroup[];
  suggestions: SearchRow[];
};

type Index = {
  checkedAt: string;
  stores: Record<string, string>;
  items: [string, string, number, string, string, string, string?][];
  errors: string[];
};

const ENT: Record<string,string> = { amp:"&", lt:"<", gt:">", quot:'"', apos:"'", trade:"™", reg:"®", nbsp:" ", hellip:"…", ndash:"–", mdash:"—", rsquo:"’", lsquo:"‘", rdquo:"”", ldquo:"“", copy:"©", deg:"°", eacute:"é", times:"×" };
const clean = (v: string) => v.replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
let cache: Index | null = null;
function loadIndex(): Index | null {
  if (cache) return cache;
  try {
    const raw = readFileSync(join(process.cwd(), "content", "price-search.json"), "utf8");
    cache = JSON.parse(raw) as Index;
    cache.items = cache.items.map((it) => [it[0], clean(it[1]), ...it.slice(2)] as Index["items"][number]);
    return cache;
  } catch {
    return null;
  }
}

const STOP = new Set(["og", "til", "med", "i", "for", "en", "et", "den", "det", "de", "hos", "fra", "af", "på", "eller", "uden", "har"]);
const ACCESSORY = new Set(["etui", "cover", "covers", "case", "kabel", "kabler", "ladekabel", "opladning", "oplader", "adapter", "reserve", "refill", "refills", "patroner", "patron", "blek", "blæk", "toner", "filament", "filamenter", "skærmbeskyttelse", "skærmbeskyttelsesglas", "holder", "holdere", "stativ", "batteri", "batterier", "tastatur", "mus", "taske", "bære", "væske", "rengøring", "polish", "filter", "filtre", "tilbehør", "tilbehoer"]);
const GENERIC = new Set(["dvd", "bluray", "film", "bog", "spil", "brætspil", "sæt", "pakke", "1pk", "stk", "styk", "pk", "og"]);
const UNITS = new Set(["ml", "cl", "dl", "l", "g", "gram", "kg", "mg", "m", "mm", "cm", "km", "stk", "styk", "pk", "x", "s", "sek", "t", "timer", "w", "watt", "v", "hz", "mah", "gb", "tb", "mb", "farver", "farve", "sider", "ark", "pakke", "par", "liter", "pct", "%"]);

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/&(quot|amp|lt|gt);/g, " ")
    .replace(/æ/g, "æ")
    .replace(/ø/g, "ø")
    .replace(/å/g, "å")
    .replace(/[^a-zæøå0-9%]+/g, " ")
    .trim();
}

/** Tokens with size/unit expressions removed (e.g. "30 ml", "12 stk", "603xl" kept). */
function sizeTokens(name: string): string[] {
  const raw = norm(name).split(" ").filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const t = raw[i];
    const n = raw[i + 1];
    if (n && /^\d+(\.\d+)?$/.test(t) && UNITS.has(n)) {
      i += 1;
      continue;
    }
    const joined = t.match(/^(\d+(?:\.\d+)?)-?(ml|cl|dl|l|g|gram|kg|mg|m|mm|cm|stk|styk|pk|pakke|par|liter)$/);
    if (joined) continue;
    if (/^\d+x\d+$/i.test(t)) continue; // 10x20
    if (STOP.has(t)) continue;
    out.push(t);
  }
  return out;
}

function keyOf(name: string): string[] {
  const toks = sizeTokens(name).filter((t) => !GENERIC.has(t));
  return Array.from(new Set(toks)).sort();
}

function accessory(name: string, category = ""): boolean {
  return [...norm(name + " " + category).split(" ")].some((t) => ACCESSORY.has(t));
}

function rowOf(slug: string, store: string, item: Index["items"][number]): SearchRow {
  return { store, storeSlug: slug, name: item[1], price: item[2], url: item[3], checkedAt: item[4] };
}

export function searchPrices(query: string, now = new Date()): SearchResult {
  const q = query.trim().slice(0, 60);
  const base: SearchResult = {
    ok: true, fresh: true, query: q, checkedAt: null, storesChecked: 0,
    totalItems: 0, groups: [], suggestions: [],
  };
  const idx = loadIndex();
  if (!idx) return { ...base, ok: false, fresh: false };
  const maxAge = MAX_DEAL_AGE_HOURS * 60 * 60 * 1000;
  const items = idx.items.filter((it) => {
    const t = new Date(it[4]).getTime();
    return Number.isFinite(t) && now.getTime() - t >= 0 && now.getTime() - t <= maxAge && !isBlockedProduct({ name: it[1], category: it[6] || "Katalog" }) && !isRetiredProduct({ name: it[1], store: idx.stores[it[0]] ?? it[0], url: it[3] });
  });
  const stores = new Set(items.map((i) => i[0]));
  const checkedAt = items.length ? items.map((i) => i[4]).sort().reverse()[0] : null;
  const res: SearchResult = { ...base, checkedAt, storesChecked: stores.size, totalItems: items.length };
  if (q.length < 2) return res;

  const qtoks = norm(q).split(" ").filter((t) => t.length >= 1 && !STOP.has(t));
  if (!qtoks.length) return res;

  type Cand = { it: Index["items"][number]; toks: string[]; key: string[]; hit: number };
  const direct: Cand[] = [];
  const partial: Cand[] = [];
  for (const it of items) {
    const toks = Array.from(new Set(norm(it[1]).split(" ")));
    let hit = 0;
    const sugToks = qtoks.filter((t) => /[a-zæøå]/.test(t) && t.length >= 3);
    for (const qt of qtoks) {
      // Single-token prefix match, or a compound split over consecutive
      // words (lib/search-match.mjs): «spejlæg» finds «Spejle æg» (round 13).
      if (tokenMatches(qt, toks)) hit += 1;
    }
    if (hit === qtoks.length) direct.push({ it, toks, key: keyOf(it[1]), hit });
    const sugHit = sugToks.filter((qt) => tokenMatches(qt, toks)).length;
    if (sugHit > 0) partial.push({ it, toks, key: keyOf(it[1]), hit: sugHit });
  }

  // Only identical normalized product identities are compared. No subset
  // matching: a different model, colour, pack size or accessory is a separate row.
  const qAccessory = qtoks.some((t) => ACCESSORY.has(t));
  const clusters = new Map<string, Cand[]>();
  for (const c of direct) {
    if (!c.key.length || (!qAccessory && accessory(c.it[1]))) continue;
    const key = c.key.join("|");
    const cluster = clusters.get(key) || [];
    cluster.push(c);
    clusters.set(key, cluster);
  }
  const groups: SearchGroup[] = [...clusters.values()].map((cl) => {
    const byStore = new Map<string, Cand>();
    for (const c of cl) {
      const prev = byStore.get(c.it[0]);
      if (!prev || c.it[2] < prev.it[2]) byStore.set(c.it[0], c);
    }
    const rows = Array.from(byStore.values())
      .map((c) => rowOf(c.it[0], idx.stores[c.it[0]] ?? c.it[0], c.it))
      .sort((a, b) => a.price - b.price);
    const title = cl.map((c) => c.it[1]).sort((a, b) => a.length - b.length)[0];
    return { key: cl[0].key.join("-"), title, storeCount: rows.length, rows };
  });
  groups.sort((a, b) => a.rows[0].price - b.rows[0].price || b.storeCount - a.storeCount);
  res.groups = groups.slice(0, 60);
  if (!groups.length) {
    const seen = new Set<string>();
    const sugg = partial
      .filter((c) => !(!qAccessory && accessory(c.it[1])))
      .sort((a, b) => b.hit - a.hit || a.it[2] - b.it[2])
      .map((c) => rowOf(c.it[0], idx.stores[c.it[0]] ?? c.it[0], c.it))
      .filter((r) => {
        const k = r.name.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 6);
    res.suggestions = sugg;
  }
  return res;
}
