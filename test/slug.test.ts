import { describe, expect, it } from "vitest";
import { slug, storySlugs } from "../src/lib/slug";

describe("slug", () => {
  it("takes the first words of the title without filler, ASCII and hyphenated", () => {
    expect(slug("Magic leaves the race to build frontier models and turns to AI safety research")).toBe(
      "magic-leaves-race-build-frontier-models",
    );
  });

  it("drops Hungarian accents and punctuation", () => {
    expect(slug("Az OpenAI megbecsülte a ChatGPT és a Codex válaszainak áram- és vízigényét")).toBe(
      "openai-megbecsulte-chatgpt-codex-valaszainak",
    );
    expect(slug("Anthropic’s agents exhausted their shared GitHub quota")).toBe("anthropic-agents-exhausted-their-shared-github");
  });

  it("stays short and never empty", () => {
    expect(slug("Supercalifragilisticexpialidocious".repeat(3)).length).toBe(48);
    expect(slug("„…”")).toBe("story");
  });
});

describe("storySlugs", () => {
  it("keeps anchors unique within a day", () => {
    expect(storySlugs(["Same title", "Same title", "Other"])).toEqual(["same-title", "same-title-2", "other"]);
  });
});
