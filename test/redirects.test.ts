import { describe, expect, it } from "vitest";
import { redirect } from "../worker/redirects";

const at = (path: string) => redirect(new URL(path, "https://token.dendora.hu"));

describe("redirect (old URLs after English became the default)", () => {
  it("moves the old English pages to the root", () => {
    expect(at("/en/")).toBe("https://token.dendora.hu/");
    expect(at("/en")).toBe("https://token.dendora.hu/");
    expect(at("/en/2026-12-10/")).toBe("https://token.dendora.hu/2026-12-10/");
    expect(at("/en/archive/")).toBe("https://token.dendora.hu/archive/");
    expect(at("/en/rss.xml")).toBe("https://token.dendora.hu/rss.xml");
  });

  it("moves the old Hungarian archive under /hu/", () => {
    expect(at("/archivum/")).toBe("https://token.dendora.hu/hu/archivum/");
  });

  it("leaves current URLs alone", () => {
    for (const path of ["/", "/2026-12-10/", "/hu/", "/hu/2026-12-10/", "/archive/", "/english/", "/fonts/x.woff2"]) {
      expect(at(path)).toBeNull();
    }
  });
});
