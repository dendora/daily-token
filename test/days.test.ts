import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { daySchema, longDate, monthLabel, shortDate, validateDays, type DayEntry } from "../src/lib/days";

function fixture(path: string) {
  const raw = readFileSync(new URL(`./fixtures/${path}.md`, import.meta.url), "utf8");
  return parse(raw.split("---")[1]);
}

function entry(path: string, mutate?: (d: any) => void): DayEntry {
  const data = fixture(path);
  mutate?.(data);
  const parsed = daySchema.parse(data);
  return { id: path.replace(/^broken\//, ""), data: parsed };
}

const good = () => [entry("hu/2026-12-10"), entry("en/2026-12-10")];

describe("daySchema", () => {
  it("accepts a fixture day and turns an unquoted YAML date into a string", () => {
    const data = fixture("hu/2026-12-10");
    data.date = new Date("2026-12-10"); // what the markdown loader hands over for 2026-12-10
    expect(daySchema.parse(data).date).toBe("2026-12-10");
  });

  it("rejects an http source url", () => {
    const data = fixture("hu/2026-12-10");
    data.items[0].sources[0].url = "http://example.com/x";
    expect(daySchema.safeParse(data).success).toBe(false);
  });

  it("rejects fewer than 3 or more than 8 items and over-long titles", () => {
    const base = fixture("hu/2026-12-10");
    expect(daySchema.safeParse({ ...base, items: base.items.slice(0, 2) }).success).toBe(false);
    expect(daySchema.safeParse({ ...base, items: Array(9).fill(base.items[0]) }).success).toBe(false);
    expect(daySchema.safeParse({ ...base, title: "x".repeat(91) }).success).toBe(false);
    expect(daySchema.safeParse({ ...base, summary: "x".repeat(201) }).success).toBe(false);
  });

  it("requires at least one source per item", () => {
    const data = fixture("hu/2026-12-10");
    data.items[1].sources = [];
    expect(daySchema.safeParse(data).success).toBe(false);
  });
});

describe("validateDays", () => {
  it("passes a matching hu/en pair", () => {
    expect(validateDays(good())).toEqual([]);
  });

  it("reports a missing en file", () => {
    const errors = validateDays([entry("hu/2026-12-10")]);
    expect(errors).toEqual(["hu/2026-12-10: missing counterpart file en/2026-12-10.md"]);
  });

  it("reports a missing hu file", () => {
    const errors = validateDays([entry("en/2026-12-10")]);
    expect(errors).toEqual(["en/2026-12-10: missing counterpart file hu/2026-12-10.md"]);
  });

  it("reports a date or lang that differs from the file path", () => {
    const wrongDate = { ...entry("hu/2026-12-10"), id: "hu/2026-12-11" };
    const wrongLang = { ...entry("en/2026-12-10"), id: "hu/2026-12-10" };
    expect(validateDays([wrongDate])[0]).toMatch(/must match the path \(expected hu\/2026-12-10\)/);
    expect(validateDays([wrongLang])[0]).toMatch(/must match the path \(expected en\/2026-12-10\)/);
  });

  it("reports a day that is not on the calendar", () => {
    const hu = entry("hu/2026-12-10", (d) => (d.date = "2026-02-30"));
    expect(validateDays([{ ...hu, id: "hu/2026-02-30" }]).join("\n")).toMatch(/not a real calendar date/);
  });

  it("reports different item counts", () => {
    const en = entry("en/2026-12-10", (d) => d.items.push({ ...d.items[0], sources: [{ name: "X", url: "https://x.example/1" }] }));
    expect(validateDays([entry("hu/2026-12-10"), en])).toEqual(["2026-12-10: hu has 3 items, en has 4"]);
  });

  it("reports different source urls for the same item", () => {
    const en = entry("en/2026-12-10", (d) => (d.items[1].sources[0].url = "https://other.example/1"));
    expect(validateDays([entry("hu/2026-12-10"), en])).toEqual(["2026-12-10: item 2 has different source urls in hu and en"]);
  });

  it("accepts the same sources listed in another order", () => {
    const en = entry("en/2026-12-10", (d) => d.items[0].sources.reverse());
    expect(validateDays([entry("hu/2026-12-10"), en])).toEqual([]);
  });

  it("reports a source url used twice in one day", () => {
    const dup = (d: any) => (d.items[1].sources[0].url = d.items[0].sources[0].url);
    const errors = validateDays([entry("hu/2026-12-10", dup), entry("en/2026-12-10", dup)]);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toMatch(/appears twice in the same day/);
  });
});

describe("date formatting", () => {
  it("formats the long date in Hungarian and English", () => {
    expect(longDate("2026-12-10", "hu")).toBe("2026. december 10., csütörtök");
    expect(longDate("2026-12-10", "en")).toBe("Thursday, 10 December 2026");
  });

  it("formats short dates and month labels", () => {
    expect(shortDate("2026-12-09", "hu")).toBe("december 9.");
    expect(shortDate("2026-12-09", "en")).toBe("9 December");
    expect(monthLabel("2026-12-09", "hu")).toBe("2026. december");
    expect(monthLabel("2026-12-09", "en")).toBe("December 2026");
  });
});
