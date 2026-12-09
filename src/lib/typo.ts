// Hungarian typography: no line break after a one-letter word (a, s, e, é …).
// Applied at render time to plain text fields; the source files stay clean.
const NBSP = " ";
const oneLetterWord = /(?<![\p{L}\p{N}\-'’])(\p{L}) +(?=\S)/gu;

export function typo(text: string, lang: "hu" | "en"): string {
  if (lang !== "hu") return text;
  return text.replace(oneLetterWord, `$1${NBSP}`);
}
