import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { coverSvg } from "../src/lib/cover";
import { daySchema } from "../src/lib/days";
import { ogPng } from "../src/lib/og";

const day = daySchema.parse(
  parse(readFileSync(new URL("./fixtures/hu/2026-12-10.md", import.meta.url), "utf8").split("---")[1]),
);
const size = { width: 1600, height: 400 };

describe("coverSvg", () => {
  it("is the same picture for the same day", () => {
    expect(coverSvg(day, size)).toBe(coverSvg(structuredClone(day), size));
  });

  it("differs from one date to the next", () => {
    expect(coverSvg({ ...day, date: "2026-12-11" }, size)).not.toBe(coverSvg(day, size));
  });

  it("draws one wave per item, hidden from assistive tech, without text", () => {
    const svg = coverSvg(day, size);
    expect(svg.match(/<path /g)).toHaveLength(day.items.length);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).not.toContain("<text");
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
