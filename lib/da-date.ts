/**
 * Round 21 (1 Jan 2027): one Danish long date format for store pages
 * («19. december 2026»). Before this, the same store page showed
 * «set 19.12.2026», «set 19. december 2026» and «set 25.11.2026».
 * ISO dates (YYYY-MM-DD) and ISO instants are both accepted; instants use
 * the UTC calendar day so a date never jumps between server and client.
 */
const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];

export function formatDanishDate(value?: string | null): string | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (m) return `${Number(m[3])}. ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getUTCDate()}. ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
