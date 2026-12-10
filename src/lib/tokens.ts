import { decode, encode } from "gpt-tokenizer/encoding/o200k_base";
import type { DayData, Lang } from "./days";

type Item = DayData["items"][number];

/**
 * Splits text into the pieces o200k_base (the tokenizer of OpenAI's current
 * models) sees, so the page can show a title the way a model reads it.
 * Build time only. A token that ends inside a multi-byte character is joined
 * with the next one, so every piece is valid text and the pieces concatenate
 * back to the input.
 */
export function tokenize(text: string): string[] {
  const ids = encode(text);
  const pieces: string[] = [];
  let shown = "";
  for (let n = 1; n <= ids.length; n++) {
    const prefix = decode(ids.slice(0, n)).replace(/�+$/u, "");
    if (prefix.length > shown.length) {
      pieces.push(prefix.slice(shown.length));
      shown = prefix;
    }
  }
  return pieces.length ? pieces : [text];
}

/** Tokens in one item's visible text: its title and body. */
export function itemTokens(item: Pick<Item, "title" | "body">): number {
  return encode(item.title).length + encode(item.body).length;
}

/**
 * The day's visible text in tokens: title + summary + every item's title and
 * body. URLs and source names are not counted.
 */
export function countTokens(day: Pick<DayData, "title" | "summary" | "items">): number {
  return encode(day.title).length + encode(day.summary).length + day.items.reduce((sum, item) => sum + itemTokens(item), 0);
}

/** "7 hír · 1 243 token" / "7 stories · 1,243 tokens", shown next to the day's title. */
export function counterLabel(day: Pick<DayData, "title" | "summary" | "items">, lang: Lang): string {
  const format = new Intl.NumberFormat(lang === "hu" ? "hu-HU" : "en-GB", { useGrouping: "always" });
  const stories = day.items.length;
  const tokens = countTokens(day);
  return lang === "hu"
    ? `${stories} hír · ${format.format(tokens)} token`
    : `${stories} ${stories === 1 ? "story" : "stories"} · ${format.format(tokens)} tokens`;
}
