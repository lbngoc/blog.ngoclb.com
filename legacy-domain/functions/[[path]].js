import { resolve } from "../lib/resolve.js";
import { legacy, aliases, appRepos } from "./_rules.js"; // sinh bởi build.mjs

export function onRequest({ request }) {
  const { status, location } = resolve(request.url, { legacy, aliases, appRepos }, new URL(request.url).hostname);
  return Response.redirect(location, status);
}
