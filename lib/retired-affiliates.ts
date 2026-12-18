/**
 * Browser-safe copy of scripts/retired-affiliates.mjs (same rules, same data).
 * The script version reads the JSON with node:fs for CLI gates; this one imports
 * it statically so it works in the client/server bundle. Keep both in sync;
 * the retired-affiliates gate and feed scripts import the .mjs version.
 */
import RETIRED_JSON from "../content/retired-affiliates.json";

type Entry = { tokens?: string[]; domains?: string[]; nameSuffix?: string };
const RETIRED = RETIRED_JSON as { programs?: Entry[]; products?: Entry[] };
const programs = RETIRED.programs ?? [];
const products = RETIRED.products ?? [];

const norm = (value: unknown) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/æ/g, "ae")
    .replace(/ø/g, "oe")
    .replace(/å/g, "aa")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const TRACKED_URL = /(adtraction|adt[0-9]+\.|awin1\.com|awin|partner-ads\.com|\/t\/t\?a=)/i;

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export function isRetiredName(name: unknown, { tracked = true } = {}) {
  const n = norm(name);
  if (!n) return false;
  for (const entry of [...programs, ...products]) {
    for (const token of entry.tokens ?? []) {
      if (` ${n} `.includes(` ${norm(token)} `)) return true;
    }
  }
  if (tracked) {
    for (const program of programs) {
      const suffix = norm(program.nameSuffix);
      if (suffix && n.endsWith(suffix)) return true;
    }
  }
  return false;
}

export function isRetiredUrl(url?: string | null) {
  const host = hostOf(url ?? "");
  if (!host) return false;
  for (const entry of [...programs, ...products]) {
    if ((entry.domains ?? []).some((d) => host === d || host.endsWith(`.${d}`))) return true;
  }
  return false;
}

export function isRetiredProduct({ name, store, url, merchant, trackedUrl }: { name?: unknown; store?: unknown; url?: string | null; merchant?: string | null; trackedUrl?: string | null } = {}) {
  const links = [url, merchant, trackedUrl].filter(Boolean) as string[];
  const tracked = links.some((link) => TRACKED_URL.test(link));
  if (isRetiredUrl(links.find((link) => TRACKED_URL.test(link)) ?? links[0])) return true;
  if (isRetiredName(name)) return true;
  if (isRetiredName(store, { tracked })) return true;
  return false;
}

export function isRetiredStore(store: { slug?: string; name?: string; website?: string; affiliateUrl?: string } | null | undefined) {
  if (!store) return false;
  const tracked = Boolean(store.affiliateUrl);
  return (
    isRetiredName(store.slug) ||
    isRetiredName(store.name, { tracked }) ||
    isRetiredUrl(store.affiliateUrl) ||
    isRetiredUrl(store.website)
  );
}
