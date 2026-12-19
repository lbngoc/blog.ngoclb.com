#!/usr/bin/env node
// Chặn build khi thiếu URL cũ / link gãy / redirect sai. Chạy sau `eleventy` (npm run build).
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, posix } from "node:path";
import { ASSET_REF, assetHasher } from "../lib/fingerprint.js";
import { findSummaryOverlaps, formatSummaryWarnings } from "../lib/summary-overlap.js";
import { resolveSite, SITES } from "../src/_data/sites.js";
import { buildMoves, movesInput } from "../lib/sites/moves.js";
import { loadProjectItems } from "../lib/sites/project-items.js";
import { verifyArcade } from "../lib/verify-arcade.js";

// Dùng: node scripts/verify.mjs --site blog|work|about|hub  (đọc _site/<site>, origin lấy từ registry)
const siteArg = process.argv.indexOf("--site");
let site;
try {
  site = resolveSite(siteArg > 0 ? process.argv[siteArg + 1] : undefined);
} catch (e) {
  console.error(`verify: cần --site <s>. ${e.message}`);
  process.exit(1);
}
const SITE = site.outDir;
const SITE_URL = site.origin;
const IS_BLOG = site.key === "blog";

// Hub (spec 004): bộ kiểm riêng, không chạy các nhóm của blog/work/about.
if (site.key === "hub") {
  if (!existsSync(SITE)) {
    console.error(`verify: thiếu thư mục ${SITE} — chạy "npm run build:hub" trước`);
    process.exit(1);
  }
  process.env.SITE = "hub"; // profile.js → site.js đọc currentSite()
  const { verifyHub } = await import("../lib/verify-hub.js");
  const { default: profile } = await import("../src/_data/profile.js");
  const reserved = new Set(JSON.parse(readFileSync("legacy/url-inventory.json", "utf8")).map((i) => i.path));
  const rulesMod = await import("../legacy-domain/functions/_rules.js");
  for (const r of [...rulesMod.legacy, ...rulesMod.aliases]) reserved.add(r.from);
  const { errors: hubErrors, info } = verifyHub({
    dir: SITE,
    hub: site,
    sites: SITES,
    profile,
    reserved,
    siteDirExists: (k) => existsSync(join(SITES[k].outDir, "index.html")),
    pageExists: (k, path) => existsSync(join(SITES[k].outDir, path, "index.html")),
  });
  const { verifyBrand } = await import("../lib/verify-brand.js");
  const brand = verifyBrand({ dir: SITE, site });
  if (brand.errors.length) hubErrors.brand = brand.errors;
  info.push(...brand.info);
  for (const line of info) console.log(line);
  let n = 0;
  for (const [g, list] of Object.entries(hubErrors)) {
    n += list.length;
    console.error(`\n[${g}] ${list.length} lỗi`);
    for (const e of list.slice(0, 30)) console.error("  - " + e);
  }
  console.log(`[hub] ${n ? "✗ " + n + " lỗi" : "✓ đạt contract"}`);
  process.exit(n ? 1 : 0);
}

// Project trong content (nguồn sự thật cho work + moves).
const projectItems = loadProjectItems();
const MOVES = buildMoves(movesInput(projectItems));
const moveFrom = new Map(MOVES.map((m) => [m.from, m]));
const moveFor = (path) => moveFrom.get(path.split(/[?#]/)[0].replace(/\/?$/, "/"));
const errors = {};
let arcadeLine = "";
const fail = (group, msg) => (errors[group] ??= []).push(msg);

if (!existsSync(SITE)) {
  console.error(`verify: thiếu thư mục ${SITE} — chạy "npm run build:${site.key}" trước`);
  process.exit(1);
}

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

// --- _redirects
const redirectsPath = join(SITE, "_redirects");
const rules = [];
if (existsSync(redirectsPath)) {
  for (const line of readFileSync(redirectsPath, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const [from, to, status] = t.split(/\s+/);
    const re = new RegExp(
      "^" +
        from
          .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
          .replace(/\*/g, "(.*)")
          .replace(/:[A-Za-z_]\w*/g, "[^/]+") +
        "$",
    );
    rules.push({ from, to, status: Number(status) || 302, re, dynamic: /\*|:[A-Za-z_]/.test(from) });
  }
}
const matchRule = (path) => rules.find((r) => r.re.test(path));
const external = (u) => /^https?:\/\//.test(u);

function fileExists(path) {
  const clean = decodeURI(path.split(/[?#]/)[0]);
  if (clean.endsWith("/")) return existsSync(join(SITE, clean, "index.html"));
  const f = join(SITE, clean);
  if (existsSync(f)) return statSync(f).isFile() || existsSync(join(f, "index.html"));
  return false;
}
const resolves = (path) => fileExists(path) || !!matchRule(path.split(/[?#]/)[0]);

// --- 1. inventory
const inventory = IS_BLOG ? JSON.parse(readFileSync("legacy/url-inventory.json", "utf8")) : [];
let invChecked = 0;
for (const item of inventory) {
  invChecked++;
  const move = moveFor(item.path);
  if (move) {
    // URL đã chuyển sang work/about: blog phải 301 một bước tới đích tuyệt đối (inventory là bản chụp cũ, giữ nguyên).
    const rule = matchRule(item.path) ?? matchRule(item.path.replace(/\/$/, ""));
    if (!rule) fail("inventory", `thiếu redirect cho ${item.path} (${item.kind}, đã chuyển → ${move.to})`);
    else if (rule.status !== 301 || rule.to !== move.to) fail("inventory", `${item.path}: ${rule.status} → ${rule.to}, mong 301 → ${move.to}`);
  } else if (item.expect === 200) {
    if (!fileExists(item.path)) fail("inventory", `thiếu ${item.path} (${item.kind})`);
  } else {
    const rule = matchRule(item.path) ?? matchRule(item.path.replace(/\/$/, ""));
    if (!rule) fail("inventory", `thiếu redirect cho ${item.path} (${item.kind}, mong ${item.expect})`);
    else {
      if (rule.status !== item.expect) fail("inventory", `${item.path}: mã ${rule.status}, mong ${item.expect}`);
      if (!external(rule.to) && !fileExists(rule.to)) fail("inventory", `${item.path} → ${rule.to} không tồn tại`);
    }
  }
}

// --- 2. links
const htmlFiles = walk(SITE).filter((f) => f.endsWith(".html"));
const ATTR = /\b(?:href|src|poster|data-src)\s*=\s*"([^"]*)"|\bsrcset\s*=\s*"([^"]*)"/gi;
let linkCount = 0;
for (const file of htmlFiles) {
  const rel = "/" + file.slice(SITE.length + 1).replace(/\\/g, "/");
  const pageUrl = rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
  const html = readFileSync(file, "utf8")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  for (const m of html.matchAll(ATTR)) {
    const urls = m[1] !== undefined ? [m[1]] : m[2].split(",").map((s) => s.trim().split(/\s+/)[0]);
    for (const u of urls) {
      if (!u || u.startsWith("#") || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(u)) continue;
      const abs = u.startsWith("/") ? u : posix.join(posix.dirname(pageUrl.endsWith("/") ? pageUrl + "x" : pageUrl), u);
      linkCount++;
      if (IS_BLOG && moveFor(abs)) fail("links", `${pageUrl} → ${u} (đã chuyển sang ${moveFor(abs).to}, link thẳng tới đích — FR-015)`);
      else if (!resolves(abs)) fail("links", `${pageUrl} → ${u}`);
    }
  }
}

// --- 3. redirects (R-1, R-2, R-3)
{
  const seen = new Set();
  let dynamic = 0;
  for (const r of rules) {
    if (seen.has(r.from)) fail("redirects", `from trùng: ${r.from}`);
    seen.add(r.from);
    if (r.dynamic) dynamic++;
    if (!r.dynamic && fileExists(r.from) && !r.from.endsWith("/_redirects")) fail("redirects", `from trùng trang 200: ${r.from}`);
    if (external(r.to)) continue;
    const target = r.to.split(/[?#]/)[0];
    if (!fileExists(target)) fail("redirects", `${r.from} → ${r.to} không tồn tại`);
    const hop = rules.find((o) => o !== r && !o.dynamic && o.from === target);
    if (hop) fail("redirects", `chain/loop: ${r.from} → ${r.to} → ${hop.to}`);
  }
  if (rules.length - dynamic >= 2000) fail("redirects", `static rule ${rules.length - dynamic} ≥ 2000`);
  if (dynamic >= 100) fail("redirects", `dynamic rule ${dynamic} ≥ 100`);
  // Cloudflare tính mọi rule từ rule động đầu tiên trở đi là động ⇒ phần đuôi đó cũng phải < 100.
  const firstDyn = rules.findIndex((r) => r.dynamic);
  if (firstDyn >= 0 && rules.length - firstDyn >= 100)
    fail("redirects", `${rules.length - firstDyn} rule tính từ rule động đầu tiên (${rules[firstDyn].from}) ≥ 100 — xếp rule tĩnh lên trước`);
}

// --- 4. SEO
let seoPages = 0;
for (const file of htmlFiles) {
  const rel = "/" + file.slice(SITE.length + 1).replace(/\\/g, "/");
  if (rel === "/404.html") continue;
  const pageUrl = rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
  const html = readFileSync(file, "utf8");
  seoPages++;
  const canon = [...html.matchAll(/<link[^>]+rel="canonical"[^>]*>/gi)];
  if (canon.length !== 1) fail("seo", `${pageUrl}: ${canon.length} canonical (cần đúng 1)`);
  else if (!new RegExp(`href="${SITE_URL}/`).test(canon[0][0])) fail("seo", `${pageUrl}: canonical không bắt đầu ${SITE_URL}/`);
  if (!/<meta[^>]+name="description"[^>]+content="[^"]+"/i.test(html)) fail("seo", `${pageUrl}: thiếu meta description`);
  if (!/<meta[^>]+property="og:title"/i.test(html)) fail("seo", `${pageUrl}: thiếu og:title`);
  const og = /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i.exec(html);
  if (og && og[1].startsWith(SITE_URL + "/") && !fileExists(og[1].slice(SITE_URL.length))) fail("seo", `${pageUrl}: og:image không tồn tại (${og[1]})`);
  if (/^\/\d{4}\/\d{2}\//.test(pageUrl)) {
    const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/i.exec(html);
    try {
      const graph = JSON.parse(ld?.[1] ?? "null")?.["@graph"] ?? [];
      if (!graph.some((n) => n["@type"] === "BlogPosting")) fail("seo", `${pageUrl}: JSON-LD thiếu BlogPosting`);
    } catch {
      fail("seo", `${pageUrl}: JSON-LD không parse được`);
    }
  }
}
{
  const sm = join(SITE, "sitemap.xml");
  if (!existsSync(sm)) fail("seo", "thiếu sitemap.xml");
  else {
    for (const m of readFileSync(sm, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const path = m[1].replace(SITE_URL, "");
      if (!m[1].startsWith(SITE_URL + "/")) fail("seo", `sitemap: URL ngoài domain ${m[1]}`);
      else if (!fileExists(path)) fail("seo", `sitemap: ${path} không tồn tại`);
      else if (matchRule(path)) fail("seo", `sitemap: ${path} là URL redirect`);
    }
  }
}

// --- 4b. feed: index.xml chỉ có ở site `feed: true`
{
  const has = existsSync(join(SITE, "index.xml"));
  if (site.feed && !has) fail("feed", "thiếu index.xml");
  if (!site.feed && has) fail("feed", "index.xml không được có ở site này");
  for (const file of htmlFiles) {
    const rss = /type="application\/rss\+xml"/i.test(readFileSync(file, "utf8"));
    if (rss !== site.feed && !file.endsWith("404.html")) fail("feed", `${file.slice(SITE.length)}: link RSS ${rss ? "không được có" : "thiếu"}`);
  }
}

// --- 5. content (R13) + budget
const warnings = [];

const RAW_TEXT = /<(script|style|textarea|title|template|xmp|plaintext)\b([^>]*)>/gi;
// Raw-text trong <article> chỉ được là: JSON-LD, Disqus, <style> (css/raw-html do tác giả viết).
function rawTextAllowed(tag, attrs) {
  if (tag === "style") return true;
  if (tag === "script") return /type="application\/ld\+json"/i.test(attrs) || /disqus/i.test(attrs);
  return false;
}
function sourceFor(pageUrl) {
  const m = /^\/\d{4}\/\d{2}\/([^/]+)\/$/.exec(pageUrl);
  if (!m) return null;
  for (const f of [`content/posts/${m[1]}.md`, `content/posts/${m[1]}/index.md`]) if (existsSync(f)) return f;
  return null;
}
function checkArticle(html, pageUrl) {
  const art = /<article\b[\s\S]*?<\/article>/i.exec(html)?.[0];
  if (!art) return;
  const noCode = art.replace(/<(pre|code)\b[\s\S]*?<\/\1>/gi, "");
  for (const m of noCode.matchAll(RAW_TEXT)) {
    if (!rawTextAllowed(m[1].toLowerCase(), m[2])) fail("content", `${pageUrl}: <${m[1]}> thô trong <article> (HTML nguồn chưa escape?)`);
  }
  const src = sourceFor(pageUrl);
  if (!src) return;
  const md = readFileSync(src, "utf8").replace(/^(```|~~~)[\s\S]*?^\1/gm, "");
  let want = 0;
  for (const m of md.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)) {
    if (!/^https?:\/\//i.test(m[1]) && !/\.svg(\?|#|$)/i.test(m[1])) want++;
  }
  const have = [...noCode.matchAll(/<img\b[^>]*>/gi)].filter((i) => /\bwidth=/i.test(i[0]) && /\bheight=/i.test(i[0])).length;
  if (have < want) fail("content", `${pageUrl}: nguồn có ${want} ảnh nội bộ nhưng HTML chỉ có ${have} <img> có width/height`);
}
{
  let posts = 0;
  let projects = 0;
  for (const file of htmlFiles) {
    const rel = "/" + file.slice(SITE.length + 1).replace(/\\/g, "/");
    const pageUrl = rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
    if (/^\/\d{4}\/\d{2}\/[^/]+\/$/.test(pageUrl)) posts++;
    else if (/^\/project\/[^/]+\/$/.test(pageUrl)) projects++;
    const html = readFileSync(file, "utf8");
    const noCode = html
      .replace(/<(pre|code|style)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, "");
    if (/\{\{[<%]/.test(noCode)) fail("content", `${pageUrl}: còn shortcode Hugo chưa xử lý`);
    checkArticle(html, pageUrl);
    for (const m of noCode.matchAll(/<img\b[^>]*>/gi)) {
      const tag = m[0];
      const src = /\bsrc="([^"]*)"/i.exec(tag)?.[1] ?? "";
      if (!/\balt=/i.test(tag)) warnings.push(`${pageUrl}: <img> thiếu alt (${src.slice(0, 60)})`);
      if (!/\.svg(\?|$)/i.test(src) && !(/\bwidth=/i.test(tag) && /\bheight=/i.test(tag))) {
        fail("content", `${pageUrl}: <img> thiếu width/height (${src.slice(0, 80)})`);
      }
      if (/\/content\//.test(src)) fail("content", `${pageUrl}: <img> trỏ file nguồn ${src}`);
    }
  }
  if (IS_BLOG) {
    const wantPosts = inventory.filter((i) => i.kind === "post").length;
    if (posts !== wantPosts) fail("content", `số bài công khai ${posts} ≠ inventory ${wantPosts}`);
    if (projects !== 0) fail("content", `blog còn ${projects} trang project (phải 0 — project sống ở work)`);
  }

  const all = walk(SITE);
  const MiB = 1024 * 1024;
  let bytes = 0;
  for (const f of all) {
    const size = statSync(f).size;
    bytes += size;
    if (size >= 25 * MiB) fail("budget", `${f.slice(SITE.length)}: ${(size / MiB).toFixed(1)} MiB ≥ 25 MiB`);
  }
  if (all.length >= 20000) fail("budget", `${all.length} file ≥ 20.000`);
  console.log(`budget: ${all.length} file, ${(bytes / MiB).toFixed(1)} MiB · bài ${posts} · project ${projects}`);
}

// --- 5b. kiểm theo site
{
  const pageUrlOf = (file) => {
    const rel = "/" + file.slice(SITE.length + 1).replace(/\\/g, "/");
    return rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
  };
  const ldOf = (html) => {
    const m = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/i.exec(html);
    try {
      return JSON.parse(m?.[1] ?? "null")?.["@graph"] ?? [];
    } catch {
      return null;
    }
  };
  // Header: đủ 3 link tới 3 site, đúng 1 mục aria-current (mọi site)
  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    const header = /<header\b[\s\S]*?<\/header>/i.exec(html)?.[0];
    if (!header) continue;
    for (const o of Object.values(SITES)) if (!header.includes(`href="${o.origin}/"`)) fail("nav", `${pageUrlOf(file)}: header thiếu link ${o.origin}/`);
    const desktop = /<nav aria-label="Main"[\s\S]*?<\/nav>/i.exec(header)?.[0] ?? "";
    const cur = (desktop.match(/aria-current=/g) ?? []).length;
    if (cur !== 1) fail("nav", `${pageUrlOf(file)}: menu có ${cur} mục aria-current (cần 1)`);
  }
  if (IS_BLOG) {
    // "Recent work": có ở trang listing (/, /page/N/, trang term), không ở trang bài
    for (const file of htmlFiles) {
      const u = pageUrlOf(file);
      const has = /data-widget="recent-work"/.test(readFileSync(file, "utf8"));
      const listing = u === "/" || /^\/page\/\d+\/$/.test(u) || /^\/(categories|tags|series|authors)\/[^/]+\/$/.test(u);
      const post = /^\/\d{4}\/\d{2}\/[^/]+\/$/.test(u);
      if (listing && !has) fail("nav", `${u}: thiếu widget recent-work`);
      if (post && has) fail("nav", `${u}: trang bài không được có widget recent-work`);
    }
    const n = htmlFiles.filter((f) => /^\/project\//.test(pageUrlOf(f))).length;
    if (n) fail("work", `blog còn ${n} trang /project/…`);
  }
  if (site.key === "about") {
    const html = readFileSync(join(SITE, "index.html"), "utf8");
    const g = ldOf(html) ?? [];
    const pp = g.find((x) => x["@type"] === "ProfilePage");
    if (!pp || pp.mainEntity?.["@type"] !== "Person") fail("about", "/: JSON-LD thiếu ProfilePage với mainEntity Person");
    for (const sec of ["intro", "contact"]) if (!html.includes(`data-section="${sec}"`)) fail("about", `/: thiếu khối data-section="${sec}"`);
    const cv = join(SITE, "cv.pdf");
    if (!existsSync(cv) || readFileSync(cv).subarray(0, 5).toString() !== "%PDF-") fail("about", "/cv.pdf thiếu hoặc không phải PDF");
    if (!html.includes('href="/cv.pdf"')) fail("about", "/: không có link tới /cv.pdf");
    const urls = [...readFileSync(join(SITE, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    if (urls.length !== 1 || urls[0] !== `${SITE_URL}/`) fail("about", `sitemap phải chỉ có ${SITE_URL}/ (có ${urls.join(", ")})`);
  }
  if (site.key === "work") {
    const want = new Set(projectItems.map((p) => p.slugPath));
    for (const p of want) if (!fileExists(p)) fail("work", `thiếu trang project ${p}`);
    const have = htmlFiles.map(pageUrlOf).filter((u) => !["/", "/404.html"].includes(u) && !u.startsWith("/technologies/"));
    for (const u of have) if (!want.has(u)) fail("work", `trang lạ ngoài danh sách project: ${u}`);
    if (!fileExists("/technologies/")) fail("work", "thiếu /technologies/");
    for (const p of want) {
      const f = join(SITE, decodeURI(p), "index.html");
      if (!existsSync(f)) continue;
      const g = ldOf(readFileSync(f, "utf8"));
      if (!g?.some((x) => x["@type"] === "CreativeWork")) fail("work", `${p}: JSON-LD thiếu CreativeWork`);
      // FR-009: giữ thread giscus — data-term = legacyPath (/project/<slug>/), origin = work
      if (site.comments) {
        const html = readFileSync(f, "utf8");
        const term = projectItems.find((x) => x.slugPath === p)?.data.legacyPath;
        if (!/id="comments"/.test(html)) fail("work", `${p}: thiếu khu bình luận id="comments"`);
        else if (!html.includes(`data-term="${term}"`)) fail("work", `${p}: data-term phải là "${term}"`);
        if (!html.includes(`data-origins="${SITE_URL}"`)) fail("work", `${p}: data-origins phải là "${SITE_URL}"`);
      }
    }
    const home = ldOf(readFileSync(join(SITE, "index.html"), "utf8"));
    if (!home?.some((x) => x["@type"] === "CollectionPage" && x.mainEntity?.["@type"] === "ItemList")) fail("work", "/: JSON-LD thiếu CollectionPage + ItemList");
    const sm = readFileSync(join(SITE, "sitemap.xml"), "utf8");
    for (const p of want) if (!sm.includes(`<loc>${SITE_URL}${p}</loc>`)) fail("work", `sitemap thiếu ${p}`);
  }
}

// --- 5d. thương hiệu (FR-021/FR-022): không "freelancer", không link luongbaongoc.com, title ` · ngoclb`, không TODO(owner)
{
  const pageUrlOf2 = (file) => {
    const rel = "/" + file.slice(SITE.length + 1).replace(/\\/g, "/");
    return rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
  };
  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8");
    const u = pageUrlOf2(file);
    if (/freelanc/i.test(html)) fail("branding", `${u}: còn chữ "freelancer"`);
    if (/href="https?:\/\/(?:www\.)?luongbaongoc\.com/i.test(html)) fail("branding", `${u}: còn link luongbaongoc.com`);
    if (/TODO\(owner\)/.test(html)) fail("branding", `${u}: còn TODO(owner)`);
    {
      const t = /<title>([^<]*)<\/title>/i.exec(html)?.[1];
      if (!t || !t.endsWith(" · ngoclb")) fail("branding", `${u}: <title> phải kết thúc " · ngoclb" (có "${t}")`);
      else if (u === "/" && t !== `${site.name} · ngoclb`) fail("branding", `/: title phải là "${site.name} · ngoclb" (có "${t}")`);
    }
  }
  const cv = join(SITE, "cv.pdf");
  if (existsSync(cv) && /freelanc|TODO\(owner\)/i.test(readFileSync(cv).toString("latin1"))) fail("branding", "cv.pdf chứa freelancer/TODO(owner)");
}

// --- 5c. kiểm chéo giữa 3 site (R8): link/redirect tuyệt đối sang site khác phải trỏ tới trang có thật ở site đó
{
  const skipped = new Set();
  const others = {};
  for (const o of Object.values(SITES)) {
    if (o.key === site.key) continue;
    if (!existsSync(o.outDir)) {
      skipped.add(o.key);
      continue;
    }
    const redirectFroms = new Set();
    const rf = join(o.outDir, "_redirects");
    if (existsSync(rf)) {
      for (const line of readFileSync(rf, "utf8").split("\n")) {
        const from = line.trim().split(/\s+/)[0];
        if (from && !from.startsWith("#")) redirectFroms.add(from);
      }
    }
    others[o.origin] = { dir: o.outDir, key: o.key, redirectFroms };
  }
  const existsIn = (dir, path) => {
    const clean = decodeURI(path.split(/[?#]/)[0]);
    if (clean.endsWith("/")) return existsSync(join(dir, clean, "index.html"));
    const f = join(dir, clean);
    return existsSync(f) && (statSync(f).isFile() || existsSync(join(f, "index.html")));
  };
  const check = (where, url) => {
    const m = /^(https:\/\/[a-z]+\.ngoclb\.com)(\/[^"'\s]*)?$/.exec(url);
    if (!m) return;
    const target = others[m[1]];
    if (!target) return;
    const path = m[2] ?? "/";
    const bare = path.split(/[?#]/)[0];
    if (!existsIn(target.dir, path)) fail("cross-site", `${where} → ${url} không tồn tại ở site ${target.key}`);
    else if (target.redirectFroms.has(bare) || target.redirectFroms.has(bare.replace(/\/$/, ""))) fail("cross-site", `${where} → ${url} là nguồn redirect của site ${target.key}`);
  };
  for (const file of htmlFiles) {
    const html = readFileSync(file, "utf8").replace(/<(script|style)[\s\S]*?<\/\1>/gi, "");
    for (const m of html.matchAll(/<a\b[^>]*\shref="(https:\/\/[^"]+)"/gi)) check(file.slice(SITE.length), m[1]);
  }
  for (const r of rules) check(`_redirects ${r.from}`, r.to);
  for (const k of skipped) console.log(`cross-site: bỏ qua ${k} (chưa build ${SITES[k].outDir})`);
}

// --- 6. giao diện 002: không còn Disqus (SC-008), trang bài có related + share (FR-009a/b), không widget sidebar rỗng (SC-003)
{
  const REQUIRED_SHARE = ["X", "Facebook", "LinkedIn"];
  const assetHash = assetHasher(SITE);
  for (const file of htmlFiles) {
    const rel = "/" + file.slice(SITE.length + 1).replace(/\\/g, "/");
    const pageUrl = rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
    const html = readFileSync(file, "utf8");
    // Dấu vết của bộ nhúng Disqus (không bắt chữ "Disqus" trong nội dung bài, vd. bài về theme Hugo có nhắc tên).
    if (/disqus_thread|disqus_config|disqusLoader|data-shortname|disqus\.com\/embed/i.test(html)) fail("disqus", `${pageUrl}: còn mã nhúng Disqus`);
    if (/^\/\d{4}\/\d{2}\/[^/]+\/$/.test(pageUrl)) {
      const rel0 = html.indexOf('id="related-title"');
      if (rel0 < 0) fail("post-page", `${pageUrl}: thiếu khối bài liên quan (#related-title)`);
      else {
        const block = html.slice(rel0, html.indexOf("</section>", rel0));
        const cards = (block.match(/<article\b/g) ?? []).length;
        if (cards !== 3) fail("post-page", `${pageUrl}: bài liên quan có ${cards} card (cần 3)`);
      }
      for (const ch of REQUIRED_SHARE) {
        if (!html.includes(`aria-label="Share on ${ch}"`)) fail("post-page", `${pageUrl}: thiếu nút Share on ${ch}`);
      }
    }
    // Token class dính liền variant sau "]" (vd. `lg:grid-cols-[3fr_2fr]lg:items-start`) — thiếu dấu cách.
    for (const m of html.matchAll(/\sclass="([^"]*)"/g)) {
      const bad = m[1].match(/\][a-z-]+:\S*/);
      if (bad) fail("class-token", `${pageUrl}: class dính liền "${bad[0].slice(0, 40)}"`);
    }
    // `/assets/*` cache immutable ⇒ mọi tham chiếu phải mang ?v= khớp nội dung hiện tại (lib/fingerprint.js).
    for (const m of html.matchAll(ASSET_REF)) {
      const h = assetHash(m[2]);
      if (h && m[3] !== `?v=${h}`) fail("cache", `${pageUrl}: ${m[2]} thiếu/sai ?v= (cần ?v=${h}, có ${m[3] ?? "không"})`);
    }
    for (const m of html.matchAll(/<section\b[^>]*data-widget="([^"]*)"[^>]*>([\s\S]*?)<\/section>/g)) {
      if (!/<li\b/.test(m[2])) fail("empty-widget", `${pageUrl}: widget "${m[1]}" rỗng`);
    }
  }
}

// --- 7. thương hiệu logo + favicon (spec 004 US5, build-contract §4)
{
  const { verifyBrand } = await import("../lib/verify-brand.js");
  const { errors: brandErrors, info } = verifyBrand({ dir: SITE, site });
  for (const e of brandErrors) fail("brand", e);
  for (const line of info) console.log(line);
}

// --- 8. vỏ arcade (spec 006, build-contract §3): font, CSS, chế độ, vùng đọc sạch
{
  const cssPath = join(SITE, "assets/main.css");
  const fontPath = join(SITE, "assets/fonts/jbm-700.woff2");
  if (!existsSync(cssPath)) fail("arcade", "thiếu assets/main.css");
  else {
    const css = readFileSync(cssPath, "utf8");
    const pages = htmlFiles.map((f) => {
      const rel = "/" + f.slice(SITE.length + 1).replace(/\\/g, "/");
      return { url: rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel, html: readFileSync(f, "utf8") };
    });
    const r = verifyArcade({
      site: site.key,
      css,
      cssGzip: gzipSync(css, { level: 9 }).length,
      fontSize: existsSync(fontPath) ? statSync(fontPath).size : null,
      pages,
    });
    for (const e of r.errors) fail("arcade", e);
    arcadeLine =
      `arcade: css ${r.info.cssGzip} B (mốc ${r.info.base} + ${r.info.delta}) · font ${r.info.fontSize} B · ` +
      `decor ${r.info.decorPages ?? 0} trang · đọc ${r.info.readPages} trang sạch`;
  }
}

// --- tóm tắt
const mark = (g) => (errors[g]?.length ? `✗ ${errors[g].length}` : "✓");
const missing = errors.inventory?.length ?? 0;
console.log(
  `[${site.key}] inventory ${mark("inventory")} (${invChecked} mục, ${missing} lỗi) · links ${mark("links")} (${linkCount} link, ${htmlFiles.length} trang) · redirects ${mark("redirects")} (${rules.length} rule) · seo ${mark("seo")} (${seoPages} trang) · content ${mark("content")} · budget ${mark("budget")} · site ${["work", "about"].some((g) => errors[g]?.length) ? `✗ ${(errors.work?.length ?? 0) + (errors.about?.length ?? 0)}` : "✓"} · nav ${mark("nav")} · branding ${mark("branding")} · cross-site ${mark("cross-site")} · feed ${mark("feed")} · cache ${mark("cache")} · brand ${mark("brand")} · ui ${["disqus", "post-page", "empty-widget", "class-token"].some((g) => errors[g]?.length) ? "✗" : "✓"} · arcade ${mark("arcade")}`,
);
if (arcadeLine) console.log(arcadeLine);
if (warnings.length) {
  console.warn(`\ncảnh báo: ${warnings.length} <img> thiếu alt`);
  for (const w of warnings.slice(0, 10)) console.warn("  - " + w);
}
// Cảnh báo summary trùng đoạn đầu (spec 005, FR-015): chỉ in, không đụng `errors` ⇒ không đổi exit code.
const summaryWarn = site.key === "work" ? formatSummaryWarnings(findSummaryOverlaps()) : "";
if (summaryWarn) console.warn("\n" + summaryWarn);
let bad = 0;
for (const [group, list] of Object.entries(errors)) {
  bad += list.length;
  console.error(`\n[${group}] ${list.length} lỗi`);
  for (const e of list.slice(0, 30)) console.error("  - " + e);
  if (list.length > 30) console.error(`  … và ${list.length - 30} lỗi nữa`);
}
process.exit(bad ? 1 : 0);
