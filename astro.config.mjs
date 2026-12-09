import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://ai.dendora.hu",
  // Hungarian is the default at /, English lives under /en/.
  i18n: {
    locales: ["hu", "en"],
    defaultLocale: "hu",
    routing: { prefixDefaultLocale: false },
  },
});
