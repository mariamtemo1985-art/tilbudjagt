/**
 * Retired affiliate programs and products (content/retired-affiliates.json).
 *
 * Adtraction wrote on 18 December 2026 that the programs Vivas DK and Livera DK
 * (and one program whose name ends in «enter DK») close on 7 January 2027, and
 * the owner reported that Cloudmat Pro from Reliefr is sold out for good.
 *
 * The same rule runs at feed import, at deal building, at the search index, at
 * the runtime product filter and in scripts/retired-affiliates-gate.mjs, so a
 * new feed read cannot bring any of them back.
 *
 * The «enter DK» program has no name in the repository, so it is matched by
 * name suffix. The suffix rule only applies to tracked (affiliate) stores and
 * links, never to plain directory websites, because a directory entry carries
 * no commission.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const RETIRED = JSON.parse(readFileSync(path.join(root, "content", "retired-affiliates.json"), "utf8"));

const norm = (value) =>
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

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function domainHit(host, domains) {
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}

const programs = RETIRED.programs ?? [];
const products = RETIRED.products ?? [];

/** True when a store/product name belongs to a retired program or product. */
export function isRetiredName(name, { tracked = true } = {}) {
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
      // «ends in enter DK» includes compound names such as «…center DK».
      if (suffix && n.endsWith(suffix)) return true;
    }
  }
  return false;
}

/** True when a URL belongs to a retired program domain (tracked or not). */
export function isRetiredUrl(url) {
  const host = hostOf(url);
  if (!host) return false;
  for (const entry of [...programs, ...products]) {
    if (domainHit(host, entry.domains ?? [])) return true;
  }
  return false;
}

/** One call for every feed/catalogue row: name + store + merchant URL. */
export function isRetiredProduct({ name, store, url, merchant, trackedUrl } = {}) {
  const links = [url, merchant, trackedUrl].filter(Boolean);
  const tracked = links.some((link) => TRACKED_URL.test(link));
  if (isRetiredUrl(links.find((link) => TRACKED_URL.test(link)) ?? links[0])) return true;
  if (isRetiredName(name)) return true;
  if (isRetiredName(store, { tracked })) return true;
  return false;
}

/** Store rows from content/stores.json: slug, name, website, affiliateUrl. */
export function isRetiredStore(store) {
  if (!store) return false;
  const tracked = Boolean(store.affiliateUrl);
  return (
    isRetiredName(store.slug) ||
    isRetiredName(store.name, { tracked }) ||
    isRetiredUrl(store.affiliateUrl) ||
    isRetiredUrl(store.website)
  );
}

export const RETIRED_PROGRAM_NAMES = programs.map((p) => p.name);
