#!/usr/bin/env node
// Sinh file cho Pages project `ngoclb-legacy` từ bản build blog + hub. Kết quả được COMMIT (functions/_rules.js,
// public/** của hub) ⇒ project legacy không cần build: Cloudflare chỉ upload public/ + functions/.
//   npm run legacy:rules   — ghi file (cần _site/blog/_redirects và _site/hub/: `npm run build:blog && npm run build:hub`)
//   npm run legacy:check   — so byte với bản đã commit, lệch ⇒ exit 1 (CI + `npm run build`)
// Tập sở hữu của hub trong public/: index.html, 404.html, robots.txt, sitemap.xml, hub-assets/**.
// `public/_routes.json` và `public/_headers` viết tay — không bao giờ bị ghi/xoá ở đây.
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const HUB_ROOT_FILES = ["index.html", "404.html", "robots.txt", "sitemap.xml"];
export const HUB_ASSET_DIR = "hub-assets";

/** Mọi file (đường dẫn tương đối, dấu `/`) dưới `dir`; thư mục không có ⇒ []. */
export function listFiles(dir) {
  if (!existsSync(dir)) return [];
  const walk = (d) =>
    readdirSync(d).flatMap((n) => {
      const p = join(d, n);
      return statSync(p).isDirectory() ? walk(p) : [relative(dir, p).split("\\").join("/")];
    });
  return walk(dir).sort();
}

/** Tập sở hữu của hub trong output `hubDir`: Map<đường dẫn tương đối, Buffer>. */
export function hubOwnedFiles(hubDir) {
  const out = new Map();
  for (const f of listFiles(hubDir)) {
    if (HUB_ROOT_FILES.includes(f) || f.startsWith(`${HUB_ASSET_DIR}/`)) out.set(f, readFileSync(join(hubDir, f)));
  }
  return out;
}

/** File thuộc tập sở hữu đang có trong `publicDir` (kể cả file thừa không còn trong output hub). */
export function ownedPublicFiles(publicDir) {
  return listFiles(publicDir).filter((f) => HUB_ROOT_FILES.includes(f) || f.startsWith(`${HUB_ASSET_DIR}/`));
}

/** So `wanted` (Map) với `publicDir`: { changed, missing, extra } — mỗi mục là mảng đường dẫn. */
export function diffHub(wanted, publicDir) {
  const changed = [];
  const missing = [];
  for (const [f, buf] of wanted) {
    const p = join(publicDir, f);
    if (!existsSync(p)) missing.push(f);
    else if (!readFileSync(p).equals(buf)) changed.push(f);
  }
  const extra = ownedPublicFiles(publicDir).filter((f) => !wanted.has(f));
  return { changed, missing, extra };
}

/** Ghi `wanted` vào `publicDir`, xoá file thừa trong tập sở hữu; trả danh sách đã ghi/xoá. */
export function syncHub(wanted, publicDir) {
  const { extra } = diffHub(wanted, publicDir);
  for (const f of extra) rmSync(join(publicDir, f));
  for (const [f, buf] of wanted) {
    mkdirSync(dirname(join(publicDir, f)), { recursive: true });
    writeFileSync(join(publicDir, f), buf);
  }
  return { written: [...wanted.keys()], removed: extra };
}

async function main() {
  const here = dirname(fileURLToPath(import.meta.url));
  const root = join(here, "..");
  const redirects = join(root, "_site/blog/_redirects");
  const hubDir = join(root, "_site/hub");
  const publicDir = join(here, "public");
  const check = process.argv.includes("--check");

  if (!existsSync(redirects)) {
    console.error(`legacy-domain: thiếu ${relative(root, redirects)} — chạy \`npm run build:blog\` trước.`);
    process.exit(1);
  }
  if (!existsSync(join(hubDir, "index.html"))) {
    console.error("legacy-domain: thiếu _site/hub/index.html — chạy `npm run build:hub` trước.");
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

  const rules = `// Sinh tự động bởi generate-rules.mjs (npm run legacy:rules) — không sửa tay.\nexport const legacy = ${JSON.stringify(legacy, null, 1)};\nexport const aliases = ${JSON.stringify(unique, null, 1)};\nexport const appRepos = ${JSON.stringify(appRepos, null, 1)};\n`;
  const rulesFile = join(here, "functions/_rules.js");
  const wanted = hubOwnedFiles(hubDir);

  if (check) {
    const problems = [];
    if (!existsSync(rulesFile) || readFileSync(rulesFile, "utf8") !== rules) problems.push("lệch: functions/_rules.js");
    const d = diffHub(wanted, publicDir);
    for (const f of d.changed) problems.push(`lệch: public/${f}`);
    for (const f of d.missing) problems.push(`thiếu: public/${f}`);
    for (const f of d.extra) problems.push(`thừa: public/${f}`);
    if (problems.length) {
      console.error(`legacy-domain: lệch với bản build blog/hub:\n  ${problems.join("\n  ")}\nChạy \`npm run legacy:build\` (hoặc \`npm run legacy:rules\`) rồi commit.`);
      process.exit(1);
    }
    console.log(`legacy-domain: khớp (${legacy.length} rule legacy, ${unique.length} alias, ${wanted.size} file hub)`);
  } else {
    mkdirSync(dirname(rulesFile), { recursive: true });
    writeFileSync(rulesFile, rules);
    const { removed } = syncHub(wanted, publicDir);
    console.log(
      `legacy-domain: ${legacy.length} rule legacy, ${unique.length} alias, ${wanted.size} file hub` +
        (removed.length ? `, xoá ${removed.length} file hub thừa` : ""),
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
