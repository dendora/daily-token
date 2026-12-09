import type { APIRoute } from "astro";
import { getDays } from "../../lib/content";
import { langs } from "../../lib/days";
import { ogPng } from "../../lib/og";

export async function getStaticPaths() {
  const all = await Promise.all(langs.map((lang) => getDays(lang)));
  return all.flat().map((day) => ({ params: { slug: `${day.date}-${day.lang}` }, props: { day } }));
}

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await ogPng(props.day)), { headers: { "Content-Type": "image/png" } });
