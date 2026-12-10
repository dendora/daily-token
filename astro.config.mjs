import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://token.dendora.hu",
  // Hungarian is the default at /, English lives under /en/.
  i18n: {
    locales: ["hu", "en"],
    defaultLocale: "hu",
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith("/404/"),
      i18n: { defaultLocale: "hu", locales: { hu: "hu-HU", en: "en-GB" } },
    }),
  ],
});
