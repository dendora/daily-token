import { describe, expect, it } from "vitest";
import { timelineBars } from "../src/lib/timeline";

const day = (date: string, words: number) => ({
  date,
  title: "T",
  summary: "S",
  items: [{ title: "I", body: "word ".repeat(words), sources: [{ name: "s", url: "https://example.com/" }] }],
});

describe("timelineBars", () => {
  it("orders days oldest first and sizes bars by token count", () => {
    const bars = timelineBars([day("2026-12-10", 400), day("2026-12-08", 1), day("2026-12-09", 200)]);
    expect(bars.map((b) => b.date)).toEqual(["2026-12-08", "2026-12-09", "2026-12-10"]);
    expect(bars[2].height).toBe(1);
    expect(bars[1].height).toBeGreaterThan(0.45);
    expect(bars[1].height).toBeLessThan(0.55);
    expect(bars[0].height).toBe(0.08);
    expect(bars[2].tokens).toBeGreaterThan(bars[1].tokens);
  });

  it("is empty for no days", () => {
    expect(timelineBars([])).toEqual([]);
  });
});
