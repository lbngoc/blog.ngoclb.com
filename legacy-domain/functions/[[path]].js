import { resolve } from "../lib/resolve.js";
import { legacy, aliases, appRepos } from "./_rules.js"; // sinh bởi generate-rules.mjs, đã commit

// Header của phản hồi hub (routing-contract §1). `/hub-assets/*` không qua Function (_routes.json) nên có _headers riêng.
function hubHeaders(headers, hostname) {
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (hostname.endsWith(".pages.dev")) headers.set("X-Robots-Tag", "noindex"); // preview / alias của project: không index
}

export async function onRequest({ request, env }) {
  const { hostname } = new URL(request.url);
  const result = resolve(request.url, { legacy, aliases, appRepos }, hostname);
  if (result.serve) {
    const res = await env.ASSETS.fetch(new URL(result.serve, request.url));
    const out = new Response(res.body, res);
    hubHeaders(out.headers, hostname);
    return out;
  }
  return Response.redirect(result.location, result.status);
}
