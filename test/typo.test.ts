import { describe, expect, it } from "vitest";
import { typo } from "../src/lib/typo";

const nb = " ";

describe("typo (hu)", () => {
  it("glues one-letter words to the next word", () => {
    expect(typo("a kutatók s a cégek", "hu")).toBe(`a${nb}kutatók s${nb}a${nb}cégek`);
  });

  it("handles capitals, accents and a word at the start", () => {
    expect(typo("A modell és az É betű", "hu")).toBe(`A${nb}modell és az É${nb}betű`);
  });

  it("leaves longer words, digits and hyphenated parts alone", () => {
    expect(typo("az 5 ezer e-mail", "hu")).toBe("az 5 ezer e-mail");
  });

  it("does not touch the last letter of a longer word", () => {
    expect(typo("ma a nap", "hu")).toBe(`ma a${nb}nap`);
  });

  it("keeps a name and its suffix on one line, but lets compounds break", () => {
    const wj = "\u2060";
    expect(typo("A Google Claude-ot ad, a ChatGPT-ben és az OpenAI-t", "hu")).toBe(
      `A${nb}Google Claude-${wj}ot ad, a${nb}ChatGPT-${wj}ben és az OpenAI-${wj}t`,
    );
    expect(typo("Gemini-ügynökben, MI-ügynökök, e-mail, GPT-5", "hu")).toBe("Gemini-ügynökben, MI-ügynökök, e-mail, GPT-5");
  });

  it("does nothing for English", () => {
    expect(typo("a model and I", "en")).toBe("a model and I");
  });
});
