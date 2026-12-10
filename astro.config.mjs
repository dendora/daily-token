import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://token.dendora.hu",
  // English is the default at /, Hungarian lives under /hu/ (since 2026-12-10; was the reverse).
  i18n: {
    locales: ["en", "hu"],
    defaultLocale: "en",
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith("/404/"),
      i18n: { defaultLocale: "en", locales: { en: "en-GB", hu: "hu-HU" } },
    }),
  ],
});
