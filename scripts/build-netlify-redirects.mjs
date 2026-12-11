#!/usr/bin/env node
// Sinh file `_redirects` kiểu Netlify cho site Hugo cũ (ngoclb.com, host trên Netlify) để chuyển người đọc sang
// blog.ngoclb.com trong giai đoạn domain cũ còn chạy trên Netlify. Mọi URL cũ đi đúng 1 bước:
//   1. affiliate cũ        ⇒ 302 thẳng tới đối tác (như trước)
//   2. rule cũ nội bộ, alias ⇒ 301 thẳng tới URL chuẩn trên blog
//   3. feed con cũ          ⇒ 301 tới https://blog.ngoclb.com/index.xml
//   4. trang thiếu `/` cuối ⇒ 301 tới URL có `/` (tránh bước 308 thêm của Cloudflare Pages)
//   5. mọi path còn lại     ⇒ 301 https://blog.ngoclb.com/:splat (Netlify tự giữ query string)
// Dùng chung dữ liệu với `_redirects` của blog: chạy sau `npm run build:blog`.
//
//   node scripts/build-netlify-redirects.mjs [--out legacy-domain/netlify/_redirects]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseLegacy } from "../src/_data/legacyRedirects.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const BLOG = "https://blog.ngoclb.com";
const outArg = process.argv.indexOf("--out");
const out = join(root, outArg > -1 ? process.argv[outArg + 1] : "legacy-domain/netlify/_redirects");
const siteRedirects = join(root, "_site/blog/_redirects");
if (!existsSync(siteRedirects)) {
  console.error("Thiếu _site/_redirects — chạy `npm run build:blog` trước.");
  process.exit(1);
}

const lines = [];
const seen = new Set();
const add = (from, to, status) => {
  if (seen.has(from)) return;
  seen.add(from);
  lines.push(`${from} ${to} ${status}!`);
};

// 1–2. rule cũ (affiliate + nội bộ)
for (const r of parseLegacy()) {
  const to = r.external ? r.to : BLOG + r.to;
  add(r.from, to, r.external ? 302 : 301);
}

// 2–3. alias, section, feed: lấy các rule 301 nội bộ trong _redirects của blog
for (const line of readFileSync(siteRedirects, "utf8").split("\n")) {
  const [from, to, status] = line.trim().split(/\s+/);
  if (!from || !to || status !== "301" || !to.startsWith("/")) continue;
  add(from, BLOG + to, 301);
}

// 4. trang 200 của inventory, biến thể không có `/` cuối
const inventory = JSON.parse(readFileSync(join(root, "legacy/url-inventory.json"), "utf8"));
for (const { path, expect } of inventory) {
  if (expect !== 200 || path === "/" || !path.endsWith("/")) continue;
  add(path.slice(0, -1), BLOG + path, 301);
}

// 5. còn lại
add("/*", `${BLOG}/:splat`, 301);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(
  out,
  [
    "# Sinh tự động bởi blog.ngoclb.com/scripts/build-netlify-redirects.mjs — không sửa tay.",
    "# Chuyển toàn bộ ngoclb.com (Netlify) sang https://blog.ngoclb.com, mỗi URL cũ đúng 1 bước.",
    ...lines,
    "",
  ].join("\n"),
);
console.log(`${out}: ${lines.length} rule`);
