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

/** Shortest bar, as a share of the row: a short story still shows. */
const MIN_SHARE = 0.15;
/** The solid head of a bar; past it the bar dithers out to its end. */
const SOLID = 0.8;

/**
 * Bar length per item, in cells: the item's token count over the largest
 * item's (at least 15% of the row).
 */
export function barLengths(day: Pick<DayData, "items">, cols: number): number[] {
  const tokens = day.items.map(itemTokens);
  const largest = Math.max(...tokens);
  return tokens.map((n) => Math.max(1, Math.round(Math.max(MIN_SHARE, n / largest) * cols)));
}

export interface FieldOptions {
  cols: number;
  /** Rows of cells per item. */
  rowsPerItem: number;
  /** Cell edge and gap, in SVG units. */
  cell: number;
  gap: number;
  /** Explicit colours for places that can't inherit (satori); default currentColor. */
  colors?: { lit?: string; grid?: string };
}

/** The field's size in SVG units. */
export function fieldSize(day: Pick<DayData, "items">, { cols, rowsPerItem, cell, gap }: FieldOptions) {
  const pitch = cell + gap;
  const rows = day.items.length * (rowsPerItem + 1) - 1;
  return { width: cols * pitch - gap, height: rows * pitch - gap };
}

/**
 * The day's grid field: one dithered bar per item, top to bottom in story
 * order. A bar's length is the item's token count over the largest item's;
 * it is solid for its first 80% and then breaks up towards its end. An empty
 * row separates one story's bar from the next. Which
 * cells of the tail light up, and how bright, is seeded by the date and the
 * item's first source domain, so the same day always gives the same picture.
 * Unlit cells are left out (a faint <pattern> draws the grid); each lit cell
 * carries its column as style="--c:n" so the page can reveal the field
 * column by column with CSS.
 */
export function fieldSvg(day: Pick<DayData, "date" | "items">, options: FieldOptions): string {
  const { cols, rowsPerItem, cell, gap, colors } = options;
  const lit = colors?.lit ?? "currentColor";
  const grid = colors?.grid ?? "currentColor";
  const pitch = cell + gap;
  const { width, height } = fieldSize(day, options);
  const lengths = barLengths(day, cols);
  const rects: string[] = [];
  day.items.forEach((item, i) => {
    const seed = `${day.date}|${domain(item.sources[0].url)}`;
    const length = lengths[i];
    const solid = Math.floor(length * SOLID);
    for (let r = 0; r < rowsPerItem; r++) {
      const row = i * (rowsPerItem + 1) + r;
      for (let col = 0; col < length; col++) {
        // Tail: chance falls from 0.7 to 0.2 across the dithered part.
        const chance = col < solid ? 1 : 0.7 - (0.5 * (col - solid)) / Math.max(1, length - solid);
        if (unit(`${seed}|${row}|${col}`) >= chance) continue;
        const opacity = col < solid ? 1 : unit(`${seed}|o|${row}|${col}`) < 0.5 ? 0.55 : 0.3;
        rects.push(`<rect x="${col * pitch}" y="${row * pitch}" width="${cell}" height="${cell}"${opacity === 1 ? "" : ` opacity="${opacity}"`} style="--c:${col}"/>`);
      }
    }
  });
  const id = `f${day.date.replaceAll("-", "")}-${cols}-${cell}-${gap}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="field-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true" focusable="false">` +
    `<defs><pattern id="${id}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse"><rect width="${cell}" height="${cell}" fill="${grid}" fill-opacity="0.1"/></pattern></defs>` +
    `<rect width="${width}" height="${height}" fill="url(#${id})"/>` +
    `<g fill="${lit}">${rects.join("")}</g></svg>`
  );
}
