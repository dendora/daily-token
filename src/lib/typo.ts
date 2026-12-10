// Hungarian typography, applied at render time to plain text fields; the source files stay clean.
// - No line break after a one-letter word (a, s, e, é …): a non-breaking space.
// - No line break inside a name + suffix ("Claude-ot", "ChatGPT-ben"): a word joiner (U+2060)
//   after the hyphen. Geist has no non-breaking hyphen glyph; the joiner is zero-width and never
//   drawn. Only short lowercase suffixes after a capitalised word, so compounds such as
//   "Gemini-ügynök" may still break at the hyphen.
const NBSP = "\u00a0";
export const WORD_JOINER = "\u2060";
const oneLetterWord = /(?<![\p{L}\p{N}\-'’])(\p{L}) +(?=\S)/gu;
const nameSuffix = /(?<=(?<![\p{L}\p{N}])\p{Lu}[\p{L}\p{N}]*)-(?=\p{Ll}{1,6}(?![\p{L}\p{N}]))/gu;

export function typo(text: string, lang: "hu" | "en"): string {
  if (lang !== "hu") return text;
  return text.replace(oneLetterWord, `$1${NBSP}`).replace(nameSuffix, `-${WORD_JOINER}`);
}
