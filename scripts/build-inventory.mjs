#!/usr/bin/env node
// Đóng băng danh mục URL của blog Hugo cũ → legacy/url-inventory.json. Chỉ đọc <src>.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from "node:fs";
import { join, relative, dirname, basename } from "node:path";
import { isDroppedStatic } from "../lib/hugo-static.js";
import { frontMatter, rawDateOf } from "../lib/front-matter.js";
import { hugoUrlize } from "../lib/url/hugo-urlize.js";

const args = process.argv.slice(2);
const src = args[args.indexOf("--src") + 1];
if (!src || !existsSync(src)) {
  console.error("Usage: build-inventory.mjs --src <hugo-repo>");
  process.exit(1);
}
const ORIGIN = "https://ngoclb.com";
const TAXONOMIES = ["categories", "tags", "series", "technologies", "authors"];
const SECTIONS = ["/post/", "/posts/", "/articles/", "/blog/", "/showcase/", "/showcases/", "/docs/", "/projects/", "/project/"];

function walk(dir, skip = () => false) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (skip(p, name)) continue;
    const st = statSync(p); // theo symlink
    if (st.isDirectory()) out.push(...walk(p, skip));
    else out.push(p);
  }
  return out;
}

const items = new Map();
const add = (path, kind, expect, extra = {}) => {
  if (!items.has(path)) items.set(path, { path, kind, expect, ...extra });
};

// --- tên term gốc từ front matter
const termNames = new Map(); // `${tax}/${slug}` → name
const contentFiles = walk(join(src, "content"), (p, n) => n === ".obsidian" || n === ".DS_Store").filter((f) => f.endsWith(".md"));
for (const f of contentFiles) {
  const fm = frontMatter(readFileSync(f, "utf8"));
  if (fm.draft === true) continue;
  const key = (t) => (t === "author" ? "authors" : t);
  for (const tax of TAXONOMIES) {
    for (const name of [].concat(fm[tax] ?? [])) {
      if (typeof name !== "string" && typeof name !== "number") continue;
      const k = `${tax}/${hugoUrlize(String(name))}`;
      if (!termNames.has(k)) termNames.set(k, String(name));
    }
  }
}

// Term còn trong sitemap cũ nhưng không còn bài/mô tả nào ở content/ (tàn dư build cũ) → 301 tới trang gần nhất.
const RETIRED_TERMS = { "/categories/tutorials/": "/categories/tutorial/", "/tags/index/": "/" };

// --- sitemap
const sitemap = readFileSync(join(src, "public/sitemap.xml"), "utf8");
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN, ""));
for (const path of locs) {
  const seg = path.split("/").filter(Boolean);
  if (RETIRED_TERMS[path]) add(path, "alias", 301, { target: RETIRED_TERMS[path], retired: true });
  else if (SECTIONS.includes(path)) add(path, "section", 301);
  else if (path === "/" || path === "/about/" || path === "/portfolio/") add(path, "page", 200);
  else if (/^\/\d{4}\/\d{2}\//.test(path)) add(path, "post", 200);
  else if (seg[0] === "project" && seg.length === 2) add(path, "project", 200);
  else if (TAXONOMIES.includes(seg[0]) && seg.length === 1) add(path, "page", 200, { taxonomy: seg[0] });
  else if (TAXONOMIES.includes(seg[0]) && seg.length === 2) {
    const name = termNames.get(`${seg[0]}/${seg[1]}`);
    add(path, "term", 200, { taxonomy: seg[0], ...(name ? { name } : {}) });
  } else add(path, "page", 200);
}

// --- bài/project công khai trong content/ mà sitemap (có thể cũ) chưa có
const unmatched = [];
for (const f of contentFiles) {
  const rel = relative(join(src, "content"), f).split("\\").join("/");
  const isPost = rel.startsWith("post/") && basename(f) !== "_index.md";
  const isProject = rel.startsWith("project/") && basename(f) !== "_index.md";
  if (!isPost && !isProject) continue;
  const text = readFileSync(f, "utf8");
  const fm = frontMatter(text);
  if (fm.draft === true) continue;
  const slug = hugoUrlize(fm.slug || fm.title);
  let path;
  if (isPost) {
    const raw = rawDateOf(text);
    const ym = /^(\d{4})-(\d{2})/.exec(raw || "");
    if (!ym) continue;
    path = `/${ym[1]}/${ym[2]}/${slug}/`;
    if (!items.has(path)) add(path, "post", 200, { source: "content" });
  } else {
    path = `/project/${slug}/`;
    if (!items.has(path)) add(path, "project", 200, { source: "content" });
  }
  if (!locs.includes(path)) unmatched.push(path);
}

// --- alias: trang meta-refresh trong public/ (nguồn thật của bản live)
const pub = join(src, "public");
for (const f of walk(pub, (p, n) => n === "node_modules")) {
  if (basename(f) !== "index.html") continue;
  const html = readFileSync(f, "utf8");
  if (html.length > 1000) continue;
  const m = /http-equiv="refresh"[^>]*url=([^"]+)"/.exec(html);
  if (!m) continue;
  const path = "/" + relative(pub, dirname(f)).split("\\").join("/") + "/";
  const target = m[1].replace(ORIGIN, "");
  if (items.has(path)) continue;
  if (SECTIONS.includes(path)) add(path, "section", 301, { target });
  else add(path, "alias", 301, { target });
}

// --- rule cũ trong static/_redirects
const redirFile = join(src, "static/_redirects");
for (const line of readFileSync(redirFile, "utf8").split("\n")) {
  const p = line.trim().split(/\s+/);
  if (p.length < 2) continue;
  const external = /^https?:\/\//.test(p[1]);
  const from = p[0];
  if (from.includes("*")) {
    // đại diện cho rule có splat: kiểm bằng một đường dẫn mẫu
    add(from.replace("*", "sample"), "legacy-redirect", 302, { target: p[1].replace(":splat", "sample"), pattern: from });
  } else add(from, "legacy-redirect", external ? 302 : 301, { target: p[1] });
}

// --- static + ảnh
const staticDirs = [[join(src, "static"), () => false], [join(src, "themes/hugo-theme-chunky-poster/static"), (p, n) => n === "dist"]];
for (const [dir, skip] of staticDirs) {
  for (const f of walk(dir, skip)) {
    const rel = relative(dir, f).split("\\").join("/");
    if (isDroppedStatic(rel)) continue;
    add("/" + rel, "static", 200);
  }
}
for (const f of walk(join(src, "content/images"), (p, n) => n === ".DS_Store")) {
  add("/images/" + relative(join(src, "content/images"), f).split("\\").join("/"), "image", 200);
}

const list = [...items.values()].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
mkdirSync("legacy", { recursive: true });
writeFileSync("legacy/url-inventory.json", JSON.stringify(list, null, 2) + "\n");
const counts = {};
for (const i of list) counts[i.kind] = (counts[i.kind] || 0) + 1;
console.log(`sitemap: ${locs.length}`);
if (unmatched.length) console.log(`not in sitemap (added from content): ${unmatched.join(" ")}`);
console.log(Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(" · "));
