import rss from "@astrojs/rss";
import { getDays } from "./content";
import { paths, type Lang } from "./days";

export async function feed(lang: Lang, site: URL) {
  const days = (await getDays(lang)).slice(0, 30);
  return rss({
    title: lang === "hu" ? "Dendora Napi Token" : "Dendora Daily Token",
    description:
      lang === "hu"
        ? "Naponta egy rövid összefoglaló arról, ami a mesterséges intelligenciában történt."
        : "A short daily digest of what happened in AI.",
    site: new URL(paths.home(lang), site),
    customData: `<language>${lang}</language>`,
    items: days.map((d) => ({
      title: d.title,
      description: d.summary,
      link: paths.day(lang, d.date),
      pubDate: new Date(`${d.date}T06:00:00Z`),
    })),
  });
}
