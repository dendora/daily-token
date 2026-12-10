/**
 * Story anchors: the first words of the story title without filler words, ASCII,
 * joined by hyphens ("magic-leaves-race-build-frontier-models"), unique within the day.
 * Readable when a link to one story is shared.
 */
const MAX_WORDS = 6;
// Filler words left out, so anchors don't start or end on "a", "the", "és" …
const FILLER = new Set(["a", "an", "the", "to", "for", "of", "and", "in", "on", "with", "s", "az", "es", "is", "egy", "meg"]);
const MAX_LENGTH = 48;

export function slug(title: string): string {
  const words = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => w && !FILLER.has(w))
    .slice(0, MAX_WORDS);
  let out = "";
  for (const w of words) {
    const next = out ? `${out}-${w}` : w;
    if (next.length > MAX_LENGTH && out) break;
    out = next;
  }
  return out.slice(0, MAX_LENGTH).replace(/-$/, "") || "story";
}

/** Anchors for every story of a day, in order; a repeat gets -2, -3 … */
export function storySlugs(titles: string[]): string[] {
  const seen = new Map<string, number>();
  return titles.map((t) => {
    const base = slug(t);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  });
}
