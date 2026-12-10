import { z } from "astro/zod";

export type Lang = "hu" | "en";
export const langs: Lang[] = ["hu", "en"];

const isoDate = z
  .union([z.string(), z.date()])
  .transform((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v))
  .pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date must look like 2026-12-10"));

const httpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith("https://"), "source url must use https");

export const daySchema = z.object({
  date: isoDate,
  lang: z.enum(["hu", "en"]),
  title: z.string().min(1).max(90),
  summary: z.string().min(1).max(200),
  items: z
    .array(
      z.object({
        title: z.string().min(1).max(100),
        body: z.string().min(1),
        sources: z.array(z.object({ name: z.string().min(1), url: httpsUrl })).min(1),
      }),
    )
    .min(3)
    .max(8),
});

export type DayData = z.infer<typeof daySchema>;
export interface DayEntry {
  id: string;
  data: DayData;
}

function isRealDate(date: string): boolean {
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/** Cross-file checks the schema can't do. Returns human-readable errors. */
export function validateDays(entries: DayEntry[]): string[] {
  const errors: string[] = [];
  const byKey = new Map<string, DayData>();

  for (const { id, data } of entries) {
    const expected = `${data.lang}/${data.date}`;
    if (id !== expected) {
      errors.push(`${id}: date and lang in the frontmatter must match the path (expected ${expected})`);
    }
    if (!isRealDate(data.date)) errors.push(`${id}: ${data.date} is not a real calendar date`);
    const urls = data.items.flatMap((i) => i.sources.map((s) => s.url));
    const dup = urls.find((u, n) => urls.indexOf(u) !== n);
    if (dup) errors.push(`${id}: source url appears twice in the same day: ${dup}`);
    byKey.set(expected, data);
  }

  for (const [key, day] of byKey) {
    const other = day.lang === "hu" ? "en" : "hu";
    const twin = byKey.get(`${other}/${day.date}`);
    if (!twin) {
      errors.push(`${key}: missing counterpart file ${other}/${day.date}.md`);
      continue;
    }
    if (day.lang !== "hu") continue; // compare each pair once
    if (day.items.length !== twin.items.length) {
      errors.push(`${day.date}: hu has ${day.items.length} items, en has ${twin.items.length}`);
      continue;
    }
    day.items.forEach((item, n) => {
      const a = item.sources.map((s) => s.url).sort().join(" ");
      const b = twin.items[n].sources.map((s) => s.url).sort().join(" ");
      if (a !== b) errors.push(`${day.date}: item ${n + 1} has different source urls in hu and en`);
    });
  }
  return errors;
}

const tz = "Europe/Budapest";
const locale = { hu: "hu-HU", en: "en-GB" } as const;

function at(date: string): Date {
  return new Date(`${date}T12:00:00Z`);
}

/** "2026. december 10., csütörtök" / "Thursday, 10 December 2026" */
export function longDate(date: string, lang: Lang): string {
  const opts: Intl.DateTimeFormatOptions = { timeZone: tz, year: "numeric", month: "long", day: "numeric", weekday: "long" };
  if (lang === "hu") return new Intl.DateTimeFormat(locale.hu, opts).format(at(date));
  const p = Object.fromEntries(
    new Intl.DateTimeFormat(locale.en, opts).formatToParts(at(date)).map((x) => [x.type, x.value]),
  );
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

/** "december 10." / "10 December" */
export function shortDate(date: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale[lang], { timeZone: tz, month: "long", day: "numeric" }).format(at(date));
}

/** "2026. december" / "December 2026" */
export function monthLabel(date: string, lang: Lang): string {
  return new Intl.DateTimeFormat(locale[lang], { timeZone: tz, year: "numeric", month: "long" }).format(at(date));
}

export const paths = {
  home: (lang: Lang) => (lang === "en" ? "/" : "/hu/"),
  day: (lang: Lang, date: string) => (lang === "en" ? `/${date}/` : `/hu/${date}/`),
  archive: (lang: Lang) => (lang === "en" ? "/archive/" : "/hu/archivum/"),
  rss: (lang: Lang) => (lang === "en" ? "/rss.xml" : "/hu/rss.xml"),
  how: (lang: Lang) => (lang === "en" ? "/how-it-works/" : "/hu/hogyan-keszul/"),
};
