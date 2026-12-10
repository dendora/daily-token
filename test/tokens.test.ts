import { describe, expect, it } from "vitest";
import { countTokens, itemTokens, tokenize } from "../src/lib/tokens";

describe("tokenize", () => {
  it("returns real tokens that concatenate back to the text", () => {
    const text = "Az Anthropic árvíztűrő tükörfúrógép 😀 és más";
    const pieces = tokenize(text);
    expect(pieces.length).toBeGreaterThan(3);
    expect(pieces.join("")).toBe(text);
  });

  it("is a single piece for a one-word text", () => {
    expect(tokenize("Hello")).toEqual(["Hello"]);
  });
});

describe("countTokens", () => {
  const item = { title: "Title", body: "Some body text.", sources: [{ name: "x", url: "https://example.com/" }] };
  const day = { title: "Day", summary: "Summary", items: [item, item, item] };

  it("counts title, summary and every item, not sources", () => {
    expect(countTokens(day)).toBe(tokenize("Day").length + tokenize("Summary").length + 3 * itemTokens(item));
    const other = { ...item, sources: [{ name: "Long Name", url: "https://example.com/very/long/path" }] };
    expect(countTokens({ ...day, items: [other, item, item] })).toBe(countTokens(day));
  });

  it("grows with the text", () => {
    expect(countTokens({ ...day, summary: `Summary ${"word ".repeat(20)}` })).toBeGreaterThan(countTokens(day));
  });
});
