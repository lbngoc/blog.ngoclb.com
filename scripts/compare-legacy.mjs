#!/usr/bin/env node
// So khối nội dung từng bài/project giữa bản Hugo cũ (<src>/public) và _site mới — bằng chứng bán tự động cho SC-002.
//   node scripts/compare-legacy.mjs --src ../src
import { readFileSync, existsSync } from "node:fs";

const argv = process.argv.slice(2);
const src = argv[argv.indexOf("--src") + 1] ?? "../src";
const inv = JSON.parse(readFileSync("legacy/url-inventory.json", "utf8")).filter((i) => ["post", "project"].includes(i.kind));

const article = (html) => {
  const m = /<article[\s\S]*?<\/article>/i.exec(html);
  return m ? m[0] : "";
};
const count = (html, re) => (html.match(re) || []).length;
const measure = (html) => {
  const a = article(html);
  const noScript = a.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<img\b[^>]*\/authors\/[^>]*>/gi, "");
  return {
    pre: count(noScript, /<pre\b/g),
    img: count(noScript, /<img\b/g),
    iframe: count(noScript, /<iframe\b/g),
    table: count(noScript, /<table\b/g),
    heading: count(noScript, /<h[2-4]\b/g),
    words: noScript.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length,
  };
};

const rows = [];
for (const item of inv) {
  const oldFile = `${src}/public${item.path}index.html`;
  const newFile = `_site/blog${item.path}index.html`;
  if (!existsSync(oldFile)) {
    rows.push({ path: item.path, status: "chỉ có ở bản mới (sitemap cũ chưa có)", diffs: [] });
    continue;
  }
  const a = measure(readFileSync(oldFile, "utf8"));
  const b = measure(readFileSync(newFile, "utf8"));
  const diffs = [];
  for (const k of ["pre", "iframe", "table", "heading"]) if (b[k] < a[k]) diffs.push(`${k}: ${a[k]}→${b[k]}`);
  // img: bản cũ có thể đếm ảnh featured/related; chỉ báo khi mới ít hơn
  if (b.img < a.img) diffs.push(`img: ${a.img}→${b.img}`);
  if (b.words < a.words * 0.9) diffs.push(`words: ${a.words}→${b.words}`);
  rows.push({ path: item.path, status: diffs.length ? "KHÁC" : "OK", diffs, a, b });
}
const bad = rows.filter((r) => r.status === "KHÁC");
for (const r of rows) console.log(`${r.status === "OK" ? "✓" : r.status === "KHÁC" ? "✗" : "·"} ${r.path} ${r.diffs.join("; ")}${r.status.startsWith("chỉ") ? " " + r.status : ""}`);
console.log(`\n${rows.length} trang: ${rows.length - bad.length} khớp/đủ, ${bad.length} khác`);
process.exit(0);
