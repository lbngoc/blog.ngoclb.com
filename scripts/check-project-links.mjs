// Kiểm link `preview` của content/projects/*.md (chỉ đọc, không ghi file) để gợi ý `status` (R13).
// Dùng: npm run check:projects
import { readdirSync, readFileSync } from "node:fs";
import { join, basename } from "node:path";
import { splitFrontMatter } from "../lib/front-matter.js";

const DIR = "content/projects";
const rootDomain = (host) => host.replace(/^www\./, "");

async function probe(url) {
  const opts = { redirect: "follow", signal: AbortSignal.timeout(10000) };
  try {
    const res = await fetch(url, { ...opts, method: "HEAD" });
    if (res.ok) return res;
  } catch {}
  try {
    return await fetch(url, { ...opts, method: "GET", signal: AbortSignal.timeout(10000) });
  } catch (err) {
    return { error: err.cause?.code ?? err.name };
  }
}

const rows = [];
const files = readdirSync(DIR).filter((f) => f.endsWith(".md")).sort();
await Promise.all(
  files.map(async (f) => {
    const { data } = splitFrontMatter(readFileSync(join(DIR, f), "utf8"));
    const slug = data.slug ?? basename(f, ".md");
    const preview = typeof data.preview === "string" ? data.preview.trim() : "";
    if (!preview) return rows.push({ slug, preview: "", http: "—", host: "—", hint: "—" });
    const res = await probe(preview);
    if (res.error) return rows.push({ slug, preview, http: res.error, host: "—", hint: "offline" });
    const finalHost = new URL(res.url || preview).hostname;
    const sameDomain = rootDomain(finalHost) === rootDomain(new URL(preview).hostname);
    rows.push({ slug, preview, http: String(res.status), host: finalHost, hint: res.status < 400 && sameDomain ? "live" : "offline" });
  }),
);

rows.sort((a, b) => a.slug.localeCompare(b.slug));
console.log("slug | preview | HTTP | final host | gợi ý status");
for (const r of rows) console.log([r.slug, r.preview || "—", r.http, r.host, r.hint].join(" | "));
