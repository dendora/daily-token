// Serves the static build from ./dist and keeps every host except production
// (workers.dev, preview aliases) out of search engines. Old URLs get a 301 (worker/redirects.ts).
import { redirect } from "./redirects";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const PRODUCTION_HOST = "token.dendora.hu";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const moved = redirect(new URL(request.url));
    if (moved) return Response.redirect(moved, 301);
    const response = await env.ASSETS.fetch(request);
    if (new URL(request.url).hostname === PRODUCTION_HOST) return response;
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex");
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};
