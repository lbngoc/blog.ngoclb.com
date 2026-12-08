import { resolve } from "../lib/resolve.js";
import { legacy, aliases } from "./_rules.js"; // sinh bởi build.mjs

export function onRequest({ request }) {
  const { status, location } = resolve(request.url, { legacy, aliases });
  return Response.redirect(location, status);
}
