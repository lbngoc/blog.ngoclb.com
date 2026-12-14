#!/usr/bin/env node
// Sinh bảng rule cho Pages project `ngoclb-legacy` từ bản build blog. Kết quả được COMMIT (functions/_rules.js,
// public/index.html) ⇒ project legacy không cần build: Cloudflare chỉ upload public/ + functions/.
//   npm run legacy:rules   — ghi file (cần _site/blog/_redirects: chạy `npm run build:blog` trước)
//   npm run legacy:check   — so với bản đã commit, lệch ⇒ exit 1 (CI + `npm run build`)
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const redirects = join(root, "_site/blog/_redirects");
const check = process.argv.includes("--check");

if (!existsSync(redirects)) {
  console.error(`legacy-domain: thiếu ${relative(root, redirects)} — chạy \`npm run build:blog\` trước.`);
  process.exit(1);
}

const { parseLegacy } = await import(join(root, "src/_data/legacyRedirects.js"));
const legacy = parseLegacy();

// alias: mọi rule tĩnh/placeholder 301 của blog. Đích tương đối ⇒ ghép origin blog; đích https://… (work/about) giữ nguyên
// ⇒ ngoclb.com/<path> luôn đi một bước tới đích cuối (không qua blog).
const BLOG = "https://blog.ngoclb.com";
const aliases = [];
for (const line of readFileSync(redirects, "utf8").split("\n")) {
  const [from, to, status] = line.trim().split(/\s+/);
  if (!from || !to || status !== "301") continue;
  if (from.includes("*")) continue; // splat không dùng cho alias
  aliases.push({ from: from.length > 1 ? from.replace(/\/$/, "") : from, to: to.startsWith("/") ? BLOG + to : to });
}
const unique = [...new Map(aliases.map((a) => [a.from, a])).values()];
const { appRepos } = await import(join(here, "app-repos.js"));

const files = {
  "functions/_rules.js": `// Sinh tự động bởi generate-rules.mjs (npm run legacy:rules) — không sửa tay.\nexport const legacy = ${JSON.stringify(legacy, null, 1)};\nexport const aliases = ${JSON.stringify(unique, null, 1)};\nexport const appRepos = ${JSON.stringify(appRepos, null, 1)};\n`,
  "public/index.html":
    '<!doctype html><meta charset="utf-8"><title>ngoclb</title><meta http-equiv="refresh" content="0; url=https://blog.ngoclb.com/"><a href="https://blog.ngoclb.com/">blog.ngoclb.com</a>\n',
};

if (check) {
  const stale = Object.entries(files).filter(([p, body]) => {
    const f = join(here, p);
    return !existsSync(f) || readFileSync(f, "utf8") !== body;
  });
  if (stale.length) {
    console.error(`legacy-domain: lệch với bản build blog: ${stale.map(([p]) => p).join(", ")} — chạy \`npm run legacy:rules\` rồi commit.`);
    process.exit(1);
  }
  console.log(`legacy-domain: khớp (${legacy.length} rule legacy, ${unique.length} alias)`);
} else {
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(here, p)), { recursive: true });
    writeFileSync(join(here, p), body);
  }
  console.log(`legacy-domain: ${legacy.length} rule legacy, ${unique.length} alias`);
}
