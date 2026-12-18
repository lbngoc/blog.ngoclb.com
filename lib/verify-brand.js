// Kiểm thương hiệu logo + favicon (contracts/build-contract.md §4) — logic thuần, scripts/verify.mjs gọi cho cả 4 site.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

export const BRAND_BUDGET = 3 * 1024;
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const gz = (s) => gzipSync(Buffer.from(s), { level: 9 }).length;

/** Phần CSS của brand (keyframes + .logo-cursor + khối reduced-motion của logo) cắt ra từ CSS đã minify. */
export function brandCss(css) {
  const parts = [];
  for (const re of [/@keyframes logo-blink\{(?:[^{}]|\{[^{}]*\})*\}/g, /(?:\.dark )?\.logo-cursor\{[^}]*\}/g, /@media \(prefers-reduced-motion:reduce\)\{\.logo-cursor\{[^}]*\}\}/g]) {
    for (const m of css.matchAll(re)) parts.push(m[0]);
  }
  return parts.join("");
}

/**
 * @param o.dir   thư mục output của site
 * @param o.site  entry registry (key, outDir)
 * @returns { errors: string[], info: string[] }
 */
export function verifyBrand({ dir, site }) {
  const errors = [];
  const info = [];
  const fail = (m) => errors.push(m);
  const isHub = site.key === "hub";
  const files = walk(dir);
  const rel = (f) => f.slice(dir.length).replace(/\\/g, "/");
  const htmlFiles = files.filter((f) => f.endsWith(".html"));
  const exists = (p) => existsSync(join(dir, decodeURI(p)));

  if (isHub) {
    for (const f of ["hub-assets/icon.svg", "hub-assets/apple-touch-icon.png"]) if (!exists(f)) fail(`hub: thiếu ${f}`);
  } else {
    if (!exists("/manifest.json")) fail("thiếu manifest.json");
    else {
      try {
        const m = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
        if (m.name !== "ngoclb") fail(`manifest.json name phải là "ngoclb" (có "${m.name}")`);
      } catch {
        fail("manifest.json không parse được");
      }
    }
    for (const f of ["favicon.svg", "favicon.ico", "apple-touch-icon.png"]) if (!exists(f)) fail(`thiếu /${f}`);
  }

  // Không còn "Chunky Poster" ở bất kỳ file text nào của output
  for (const f of files.filter((x) => /\.(html|json|css|js|xml|txt|webmanifest)$/.test(x))) {
    if (readFileSync(f, "utf8").includes("Chunky Poster")) fail(`${rel(f)}: còn chuỗi "Chunky Poster"`);
  }

  let logoSvg = null;
  if (!isHub) {
    for (const f of htmlFiles) {
      const html = readFileSync(f, "utf8");
      const header = /<header\b[\s\S]*?<\/header>/i.exec(html)?.[0];
      if (header) {
        if (header.includes("⌈")) fail(`${rel(f)}: header còn "⌈ ngoclb ⌋"`);
        const svg = /<svg class="logo[\s\S]*?<\/svg>/i.exec(header)?.[0];
        const labelled = /<a\b[^>]*aria-label="ngoclb — [^"]+"/i.test(header) || /<title[^>]*>ngoclb<\/title>/i.test(header);
        if (!svg) fail(`${rel(f)}: header thiếu logo SVG`);
        else logoSvg ??= svg;
        if (!labelled) fail(`${rel(f)}: logo không có tên truy cập (<title>ngoclb</title> hoặc aria-label của link)`);
      }
      const head = /<head>[\s\S]*?<\/head>/i.exec(html)?.[0] ?? "";
      if (!/<link[^>]+rel="icon"[^>]+href="\/favicon\.svg"/i.test(head)) fail(`${rel(f)}: head thiếu rel="icon" /favicon.svg`);
      if (!/<link[^>]+rel="icon"[^>]+href="\/favicon\.ico"/i.test(head)) fail(`${rel(f)}: head thiếu rel="icon" /favicon.ico`);
      if (!/<link[^>]+rel="manifest"/i.test(head)) fail(`${rel(f)}: head thiếu rel="manifest"`);
      const tc = [...head.matchAll(/<meta[^>]+name="theme-color"[^>]*>/gi)].map((m) => m[0]);
      const ok = tc.length === 2 && tc.some((t) => /light/.test(t)) && tc.some((t) => /dark/.test(t));
      if (!ok) fail(`${rel(f)}: head cần đúng 2 meta theme-color (media light + dark), có ${tc.length}`);
    }
  } else {
    const html = readFileSync(join(dir, "index.html"), "utf8");
    logoSvg = /<svg class="logo[\s\S]*?<\/svg>/i.exec(html)?.[0] ?? null;
    if (!logoSvg) fail("hub: index.html thiếu logo SVG");
    if (!/rel="apple-touch-icon"/i.test(html)) fail("hub: head thiếu apple-touch-icon");
  }

  // CSS: keyframes hữu hạn, ≤ 5 lần, có reduced-motion none
  const cssFiles = files.filter((f) => f.endsWith(".css"));
  const mainCss = cssFiles.find((f) => /(?:main|hub)\.css$/.test(f));
  if (!mainCss) fail("thiếu file CSS chính");
  else {
    const css = readFileSync(mainCss, "utf8");
    if (!css.includes("@keyframes logo-blink")) fail("CSS thiếu @keyframes logo-blink");
    const rule = /\.logo-cursor\{animation:([^}]*)\}/.exec(css)?.[1] ?? "";
    const nums = rule.split(/\s+/).filter((t) => /^\d+$/.test(t));
    if (/infinite/.test(rule)) fail("animation của con trỏ lặp vô hạn (WCAG 2.2.2)");
    else if (!nums.length || Number(nums.at(-1)) > 5) fail(`animation của con trỏ phải lặp hữu hạn ≤ 5 lần (có "${rule}")`);
    if (!/prefers-reduced-motion:reduce\)\{\.logo-cursor\{animation:none/.test(css)) fail("CSS thiếu khối reduced-motion đặt .logo-cursor animation:none");
    if (logoSvg) {
      const total = gz(logoSvg) + gz(brandCss(css));
      info.push(`brand: logo SVG + CSS nháy ${total} B gzip (≤ ${BRAND_BUDGET})`);
      if (total > BRAND_BUDGET) fail(`ngân sách thương hiệu ${total} B gzip > ${BRAND_BUDGET} B`);
    }
  }
  return { errors, info };
}
