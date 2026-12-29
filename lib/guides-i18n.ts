import type { Guide } from "@/lib/guides";
import type { Locale } from "@/lib/i18n";

/** TilbudJagt.dk is Danish only (29 Dec 2026): every guide is the Danish original. */
export function localizeGuide(guide: Guide, _locale: Locale): Guide {
  return guide;
}
