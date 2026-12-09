import type { DayData } from "./days";

export const COVER = { accent: "#0f766e", paper: "#f9fafb" } as const;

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

const round = (n: number) => Math.round(n * 10) / 10;

/**
 * The day's cover: one smooth horizontal wave per item, stacked top to bottom,
 * paper strokes on a flat accent band. Seeded by the date and each item's first
 * source domain, so the same day always gives the same picture. Every wave is a
 * <path pathLength="1" style="--i:n"> so the page can draw it in with CSS.
 */
export function coverSvg(
  day: Pick<DayData, "date" | "items">,
  { width, height }: { width: number; height: number },
): string {
  const count = day.items.length;
  const pitch = height / count;
  const stroke = Math.max(1, height / 100);
  const step = Math.max(2, width / 160);
  const waves = day.items.map((item, i) => {
    const seed = `${day.date}|${domain(item.sources[0].url)}`;
    const cycles = 1.5 + unit(`${seed}|f`) * 3.5;
    const phase = unit(`${seed}|p`) * Math.PI * 2;
    const second = 0.2 + unit(`${seed}|s`) * 0.3;
    const secondPhase = unit(`${seed}|q`) * Math.PI * 2;
    const opacity = round(0.35 + unit(`${seed}|o`) * 0.65);
    const amp = pitch * (0.15 + (0.3 * Math.min(item.body.length, 700)) / 700);
    const y0 = pitch * (i + 0.5);
    const points: string[] = [];
    for (let x = 0; x <= width + step / 2; x += step) {
      const t = (x / width) * Math.PI * 2 * cycles;
      const y = y0 + (amp * (Math.sin(t + phase) + second * Math.sin(2.3 * t + secondPhase))) / (1 + second);
      points.push(`${points.length ? "L" : "M"}${round(Math.min(x, width))} ${round(y)}`);
    }
    return `<path pathLength="1" style="--i:${i}" d="${points.join("")}" fill="none" stroke="${COVER.paper}" stroke-opacity="${opacity}" stroke-width="${round(stroke)}" stroke-linecap="round"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" class="cover-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="${width}" height="${height}" fill="${COVER.accent}"/>${waves.join("")}</svg>`;
}
