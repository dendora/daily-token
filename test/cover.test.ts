import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { barLengths, fieldSvg } from "../src/lib/cover";
import { daySchema } from "../src/lib/days";
import { ogPng } from "../src/lib/og";

const day = daySchema.parse(
  parse(readFileSync(new URL("./fixtures/hu/2026-12-10.md", import.meta.url), "utf8").split("---")[1]),
);
const field = { cols: 96, rowsPerItem: 2, cell: 10, gap: 2 };

describe("fieldSvg", () => {
  it("is the same picture for the same day", () => {
    expect(fieldSvg(day, field)).toBe(fieldSvg(structuredClone(day), field));
  });

  it("differs from one date to the next", () => {
    expect(fieldSvg({ ...day, date: "2026-12-11" }, field)).not.toBe(fieldSvg(day, field));
  });

  it("is hidden from assistive tech, has no text and uses explicit colours on request", () => {
    const svg = fieldSvg(day, { ...field, colors: { lit: "#2dd4bf", grid: "#2dd4bf" } });
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).not.toContain("<text");
    expect(svg).not.toContain("currentColor");
    expect(fieldSvg(day, field)).toContain("currentColor");
  });

  it("draws one bar per story, ending where the story's token count says", () => {
    const svg = fieldSvg(day, field);
    const pitch = field.cell + field.gap;
    const lengths = barLengths(day, field.cols);
    day.items.forEach((_, i) => {
      const cols = [...svg.matchAll(/<rect x="(\d+)" y="(\d+)"[^>]*--c:/g)]
        .filter((m) => Math.floor(Number(m[2]) / pitch / (field.rowsPerItem + 1)) === i)
        .map((m) => Number(m[1]) / pitch);
      expect(Math.max(...cols)).toBeLessThan(lengths[i]);
      // the solid head is always there
      expect(cols.filter((c) => c === 0)).toHaveLength(field.rowsPerItem);
    });
  });
});

describe("barLengths", () => {
  const item = (body: string) => ({ title: "T", body, sources: [{ name: "s", url: "https://example.com/" }] });

  it("follows each item's token count over the largest, with a floor of 15%", () => {
    const long = "word ".repeat(400);
    const lengths = barLengths({ items: [item(long), item(long.slice(0, long.length / 2)), item("short")] }, 100);
    expect(lengths[0]).toBe(100);
    expect(lengths[1]).toBeGreaterThan(45);
    expect(lengths[1]).toBeLessThan(55);
    expect(lengths[2]).toBe(15);
  });
});

describe("ogPng", () => {
  it("renders a 1200x630 PNG", async () => {
    const png = await ogPng(day);
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });
});
