import data from "@/content/guide-sources.json";

export type GuideSource = { label: string; url: string; visited?: string };

type SourcesFile = { sources: Record<string, Omit<GuideSource, never>>; byGuide: Record<string, string[]> };

const FILE = data as SourcesFile;

/**
 * Per-guide sources. Each guide points to the specific authority pages that are
 * directly relevant to its topic (no identical generic list on every page).
 * `visited` is the real date the editor opened and checked the page; it is
 * shown on the page as "Kilde besøgt ..." and must not be invented.
 */
export function getGuideSources(slug: string): GuideSource[] {
  const ids = FILE.byGuide[slug] ?? ["fo", "taenk", "emaerket"];
  return ids.map((id) => FILE.sources[id]).filter(Boolean);
}

export const SOURCE_DEFS = FILE.sources;
