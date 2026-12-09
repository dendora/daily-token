import { getCollection } from "astro:content";
import { validateDays, type DayData, type Lang } from "./days";

/** All days of one language, newest first. Fails the build on any malformed set of days. */
export async function getDays(lang: Lang): Promise<DayData[]> {
  const entries = await getCollection("daily");
  const errors = validateDays(entries);
  if (errors.length) {
    throw new Error(`Invalid daily content:\n- ${errors.join("\n- ")}`);
  }
  return entries
    .map((e) => e.data)
    .filter((d) => d.lang === lang)
    .sort((a, b) => b.date.localeCompare(a.date));
}
