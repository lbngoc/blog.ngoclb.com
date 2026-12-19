#!/usr/bin/env node
// Dev: chụp "dấu vân tay" SEO / nội dung của output một site để so trước / sau thay đổi trình bày (spec 006, SC-007).
//   node scripts/seo-snapshot.mjs _site/blog > /tmp/base-blog.json
// Mỗi trang: url, title, description, canonical, OG, JSON-LD, chữ của <header>/<main>/<footer> (bỏ phần tử aria-hidden),
// danh sách href của <a> theo thứ tự. Kèm hash sitemap.xml, index.xml, _redirects, _headers, robots.txt.
// Chỉ dùng module có sẵn của Node; output tất định (sắp theo path). Không nằm trong `npm run build`.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { createHash } from "node:crypto";

const DIR = process.argv[2];
if (!DIR || !existsSync(DIR)) {
  console.error("seo-snapshot: cần đối số thư mục output (vd _site/blog)");
  process.exit(1);
}

const walk = (dir) =>
  readdirSync(dir)
    .sort()
    .flatMap((n) => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });

const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
const REGIONS = new Set(["header", "main", "footer"]);
const TOKEN = /<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+|</g;
const ATTR = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

const attrsOf = (s) => {
  const out = {};
  for (const m of s.matchAll(ATTR)) out[m[1].toLowerCase()] ??= m[2] ?? m[3] ?? m[4] ?? "";
  return out;
};
const decode = (s) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, "&");
const squash = (s) => decode(s).replace(/\s+/g, " ").trim();

function snapshotPage(html) {
  const page = { title: null, description: null, canonical: null, og: {}, jsonld: [], text: { header: "", main: "", footer: "" }, links: [] };
  const stack = []; // { name, hidden, region }
  const buf = { header: [], main: [], footer: [] };
  let hiddenDepth = 0;
  const regionDepth = { header: 0, main: 0, footer: 0 };
  let inTitle = false;
  let titleSeen = false;
  const title = [];

  for (const m of html.matchAll(TOKEN)) {
    const tok = m[0];
    if (tok.startsWith("<!--")) continue;
    if (m[1]) {
      // <script> / <style>
      if (m[1] === "script") {
        const open = tok.match(/^<script\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i);
        const a = open ? attrsOf(open[1]) : {};
        if ((a.type || "").toLowerCase() === "application/ld+json") {
          const body = tok.replace(/^<script\b[^>]*>/i, "").replace(/<\/script\s*>$/i, "");
          try {
            page.jsonld.push(JSON.parse(body));
          } catch {
            page.jsonld.push({ unparsable: squash(body) });
          }
        }
      }
      continue;
    }
    if (m[2]) {
      const name = m[2].toLowerCase();
      if (name === "title") inTitle = false;
      let i = stack.length - 1;
      while (i >= 0 && stack[i].name !== name) i--;
      if (i < 0) continue;
      while (stack.length > i) {
        const el = stack.pop();
        if (el.hidden) hiddenDepth--;
        if (el.region) regionDepth[el.region]--;
      }
      continue;
    }
    if (m[3]) {
      const name = m[3].toLowerCase();
      const a = attrsOf(m[4] || "");
      if (name === "title" && !titleSeen) inTitle = titleSeen = true;
      if (name === "meta") {
        const key = (a.name || a.property || "").toLowerCase();
        if (key === "description") page.description = a.content ?? "";
        else if (key.startsWith("og:") || key.startsWith("twitter:")) page.og[key] = a.content ?? "";
      }
      if (name === "link" && (a.rel || "").toLowerCase() === "canonical") page.canonical = a.href ?? null;
      if (name === "a" && a.href !== undefined) page.links.push(decode(a.href));
      if (VOID.has(name) || /\/\s*$/.test(m[4] || "")) continue;
      const hidden = (a["aria-hidden"] || "").toLowerCase() === "true";
      const region = REGIONS.has(name) ? name : null;
      stack.push({ name, hidden, region });
      if (hidden) hiddenDepth++;
      if (region) regionDepth[region]++;
      continue;
    }
    if (inTitle) {
      title.push(tok);
      continue;
    }
    if (hiddenDepth > 0) continue;
    for (const r of REGIONS) if (regionDepth[r] > 0) buf[r].push(tok);
  }
  page.title = titleSeen ? squash(title.join("")) : null;
  for (const r of REGIONS) page.text[r] = squash(buf[r].join(" "));
  page.og = Object.fromEntries(Object.entries(page.og).sort(([a], [b]) => a.localeCompare(b)));
  return page;
}

const sha = (f) => (existsSync(f) ? createHash("sha256").update(readFileSync(f)).digest("hex") : null);

const pages = walk(DIR)
  .filter((f) => f.endsWith(".html"))
  .map((f) => ({ url: "/" + relative(DIR, f).split(sep).join("/"), ...snapshotPage(readFileSync(f, "utf8")) }));
const files = Object.fromEntries(["sitemap.xml", "index.xml", "_redirects", "_headers", "robots.txt"].map((n) => [n, sha(join(DIR, n))]));

process.stdout.write(JSON.stringify({ files, pages }, null, 2) + "\n");
