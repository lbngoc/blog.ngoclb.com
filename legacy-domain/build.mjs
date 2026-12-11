#!/usr/bin/env node
// Build cho Pages project `ngoclb-legacy` (chạy trong thư mục legacy-domain):
//  - bảo đảm có ../_site/_redirects (build blog nếu chưa có)
//  - sinh functions/_rules.js (rule legacy + bảng alias 301 nội bộ) và public/index.html
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const redirects = join(root, "_site/blog/_redirects");

if (!existsSync(redirects)) {
  execSync("npm ci --prefix ..", { cwd: here, stdio: "inherit" });
  execSync("npm run build:blog --prefix ..", { cwd: here, stdio: "inherit" });
}

const { parseLegacy } = await import(join(root, "src/_data/legacyRedirects.js"));
const legacy = parseLegacy();

// alias: mọi rule tĩnh 301 có đích nội bộ trong _redirects của blog
const aliases = [];
for (const line of readFileSync(redirects, "utf8").split("\n")) {
  const [from, to, status] = line.trim().split(/\s+/);
  if (!from || !to || status !== "301") continue;
  if (from.includes("*") || !to.startsWith("/")) continue; // placeholder `:name` được resolve.js xử lý
  aliases.push({ from: from.length > 1 ? from.replace(/\/$/, "") : from, to });
}
const unique = [...new Map(aliases.map((a) => [a.from, a])).values()];

mkdirSync(join(here, "functions"), { recursive: true });
writeFileSync(
  join(here, "functions/_rules.js"),
  `// Sinh tự động bởi build.mjs — không sửa tay.\nexport const legacy = ${JSON.stringify(legacy)};\nexport const aliases = ${JSON.stringify(unique)};\n`,
);
mkdirSync(join(here, "public"), { recursive: true });
writeFileSync(
  join(here, "public/index.html"),
  '<!doctype html><meta charset="utf-8"><title>ngoclb</title><meta http-equiv="refresh" content="0; url=https://blog.ngoclb.com/"><a href="https://blog.ngoclb.com/">blog.ngoclb.com</a>\n',
);
console.log(`legacy-domain: ${legacy.length} rule legacy, ${unique.length} alias`);
