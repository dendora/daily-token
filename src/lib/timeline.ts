import type { DayData } from "./days";
import { countTokens } from "./tokens";

export interface Bar {
  date: string;
  tokens: number;
  /** Bar height as a share of the tallest, 0.08–1. */
  height: number;
}

/** The time machine's bars: every day oldest first, height = its token count over the largest day's. */
export function timelineBars(days: Pick<DayData, "date" | "title" | "summary" | "items">[]): Bar[] {
  const counted = days.map((d) => ({ date: d.date, tokens: countTokens(d) })).sort((a, b) => a.date.localeCompare(b.date));
  const largest = Math.max(1, ...counted.map((b) => b.tokens));
  return counted.map((b) => ({ ...b, height: Math.max(0.08, b.tokens / largest) }));
}
