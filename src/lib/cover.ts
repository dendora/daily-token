import type { DayData } from "./days";
import { itemTokens } from "./tokens";

/** FNV-1a, then one avalanche round: small, stable, good enough for a picture. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return h >>> 0;
}

const unit = (text: string) => hash(text) / 0xffffffff;

function domain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/** Share of cells lit in the sparsest band. */
const MIN_SHARE = 0.15;
const STEPS = [0.25, 0.55, 1] as const;

/** First and last row (exclusive) of each item's band: rows split evenly. */
function bands(items: number, rows: number): [number, number][] {
  return Array.from({ length: items }, (_, i): [number, number] => [Math.round((i * rows) / items), Math.round(((i + 1) * rows) / items)]);
}

/**
 * Lit cells per item band: the band's share of lit cells is the item's token
 * count over the largest item's (at least 15%).
 */
export function litCounts(day: Pick<DayData, "items">, cols: number, rows: number): number[] {
  const tokens = day.items.map(itemTokens);
  const largest = Math.max(...tokens);
  return bands(day.items.length, rows).map(([from, to], i) => {
    const share = Math.max(MIN_SHARE, tokens[i] / largest);
    return Math.round(share * cols * (to - from));
  });
}

export interface FieldOptions {
  cols: number;
  rows: number;
  /** Cell edge and gap, in SVG units. */
  cell: number;
  gap: number;
  /** Explicit colours for places that can't inherit (satori); default currentColor. */
  colors?: { lit?: string; grid?: string };
}

/**
 * The day's grid field: one band of rows per item; the share of lit cells
 * follows the item's token count, which cells light up is seeded by the date
 * and the item's first source domain, so the same day always gives the same
 * picture. Unlit cells are left out (a faint <pattern> draws the grid); each
 * lit cell carries its column as style="--c:n" so the page can reveal the
 * field column by column with CSS.
 */
export function fieldSvg(day: Pick<DayData, "date" | "items">, { cols, rows, cell, gap, colors }: FieldOptions): string {
  const lit = colors?.lit ?? "currentColor";
  const grid = colors?.grid ?? "currentColor";
  const pitch = cell + gap;
  const width = cols * pitch - gap;
  const height = rows * pitch - gap;
  const counts = litCounts(day, cols, rows);
  const rects: string[] = [];
  bands(day.items.length, rows).forEach(([from, to], i) => {
    const seed = `${day.date}|${domain(day.items[i].sources[0].url)}`;
    const candidates: { row: number; col: number }[] = [];
    for (let row = from; row < to; row++) for (let col = 0; col < cols; col++) candidates.push({ row, col });
    candidates
      .map((c) => ({ ...c, score: unit(`${seed}|${c.row}|${c.col}`) }))
      .sort((a, b) => a.score - b.score)
      .slice(0, counts[i])
      .sort((a, b) => a.row - b.row || a.col - b.col)
      .forEach(({ row, col }) => {
        const opacity = STEPS[hash(`${seed}|o|${row}|${col}`) % STEPS.length];
        rects.push(`<rect x="${col * pitch}" y="${row * pitch}" width="${cell}" height="${cell}"${opacity === 1 ? "" : ` opacity="${opacity}"`} style="--c:${col}"/>`);
      });
  });
  const id = `f${day.date.replaceAll("-", "")}-${cell}-${gap}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="field-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMinYMid slice" aria-hidden="true" focusable="false">` +
    `<defs><pattern id="${id}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse"><rect width="${cell}" height="${cell}" fill="${grid}" fill-opacity="0.12"/></pattern></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#${id})"/>` +
    `<g fill="${lit}">${rects.join("")}</g></svg>`
  );
}
