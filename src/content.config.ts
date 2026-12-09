import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { daySchema } from "./lib/days";

// One file per day and language: src/content/daily/{hu,en}/YYYY-MM-DD.md, id "hu/2026-12-10".
const daily = defineCollection({
  loader: glob({ pattern: "{hu,en}/*.md", base: "./src/content/daily" }),
  schema: daySchema,
});

export const collections = { daily };
