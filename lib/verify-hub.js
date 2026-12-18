// Kiểm output hub (`_site/hub`) theo contracts/build-contract.md §2 — logic thuần, scripts/verify.mjs gọi cho `--site hub`.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

export const JS_BUDGET = 5 * 1024;
export const TOTAL_BUDGET = 50 * 1024;
export const FONT_BUDGET = 16 * 1024;
export const HUB_ROOT_FILES = ["index.html", "404.html", "robots.txt", "sitemap.xml"];

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const gz = (buf) => gzipSync(buf, { level: 9 }).length;
const EXTERNAL = /^(?:https?:)?\/\//i;

/**
 * @param o.dir        thư mục output hub
 * @param o.hub        HUB (registry)
 * @param o.sites      SITES (blog/work/about)
 * @param o.profile    profile (social, email, name)
 * @param o.reserved   Set path đã dùng bởi legacy (inventory + `from` của _rules.js)
 * @param o.siteDirExists (key) => boolean — site đó đã build chưa
 * @param o.pageExists (key, path) => boolean — trang đích tồn tại ở site đó
 * @returns { errors: {group: string[]}, info: string[] }
 */
export function verifyHub({ dir, hub, sites, profile, reserved = new Set(), siteDirExists = () => false, pageExists = () => true }) {
  const errors = {};
  const info = [];
  const fail = (g, m) => (errors[g] ??= []).push(m);
  const read = (p) => readFileSync(join(dir, p), "utf8");
  const files = walk(dir).map((f) => f.slice(dir.length + 1).replace(/\\/g, "/"));

  if (!files.includes("index.html")) {
    fail("hub", "thiếu index.html");
    return { errors, info };
  }
  const html = read("index.html");

  // (1) lối vào + social
  const bodyHtml = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  for (const k of ["blog", "work", "about"]) {
    if (!bodyHtml.includes(`href="${sites[k].origin}/"`)) fail("entries", `thiếu lối vào ${sites[k].origin}/`);
  }
  for (const s of profile.social) if (!bodyHtml.includes(`href="${s.url}"`)) fail("entries", `thiếu link social ${s.label} (${s.url})`);
  if (!bodyHtml.includes(`href="mailto:${profile.email}"`)) fail("entries", `thiếu link mailto:${profile.email}`);

  // (7) nội dung chính nằm trong HTML tĩnh
  if (!/<main\b[^>]*>[\s\S]*<h1\b[^>]*>[^<]+<\/h1>/i.test(html)) fail("static", "h1 không nằm trong <main> của HTML tĩnh");

  // (7b) dòng lệnh + câu phụ (profile.hub) nằm trong HTML tĩnh
  const text = (h) => h.replace(/<[^>]*>/g, "").replace(/&gt;/g, ">");
  const mainText = text(/<main\b[\s\S]*<\/main>/i.exec(html)?.[0] ?? "");
  for (const k of ["command", "line"]) {
    const v = profile.hub?.[k];
    if (!v) fail("static", `profile.hub.${k} trống`);
    else if (!mainText.includes(v)) fail("static", `HTML tĩnh thiếu profile.hub.${k} ("${v}")`);
  }

  // (2) SEO
  const canon = [...html.matchAll(/<link[^>]+rel="canonical"[^>]*href="([^"]*)"/gi)].map((m) => m[1]);
  if (canon.length !== 1 || canon[0] !== `${hub.origin}/`) fail("seo", `canonical phải là ${hub.origin}/ (có ${canon.join(",") || "không"})`);
  const ogUrl = /<meta[^>]+property="og:url"[^>]+content="([^"]*)"/i.exec(html)?.[1];
  if (ogUrl !== `${hub.origin}/`) fail("seo", `og:url phải là ${hub.origin}/ (có ${ogUrl ?? "không"})`);
  const title = /<title>([^<]+)<\/title>/i.exec(html)?.[1];
  if (!title) fail("seo", "thiếu <title>");
  else if (profile.hub?.command && !title.includes(profile.hub.command)) fail("seo", `<title> thiếu profile.hub.command ("${profile.hub.command}")`);
  if (!/<meta[^>]+name="description"[^>]+content="[^"]+"/i.test(html)) fail("seo", "thiếu meta description");
  if (!/<meta[^>]+property="og:image"[^>]+content="[^"]+"/i.test(html)) fail("seo", "thiếu og:image");

  // (3) JSON-LD
  const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/i.exec(html)?.[1];
  let graph = null;
  try {
    graph = JSON.parse(ld ?? "null")?.["@graph"] ?? null;
  } catch {
    /* graph null ⇒ báo lỗi bên dưới */
  }
  if (!graph) fail("jsonld", "JSON-LD thiếu hoặc không parse được");
  else {
    if (!graph.some((n) => n["@type"] === "WebSite")) fail("jsonld", "JSON-LD thiếu WebSite");
    const person = graph.find((n) => n["@type"] === "Person");
    if (!person) fail("jsonld", "JSON-LD thiếu Person");
    else {
      const want = [...profile.social.map((s) => s.url), ...["blog", "work", "about"].map((k) => `${sites[k].origin}/`)];
      for (const u of want) if (!person.sameAs?.includes(u)) fail("jsonld", `Person.sameAs thiếu ${u}`);
    }
  }

  // (4) index / robots / sitemap
  if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html)) fail("indexing", "index.html có noindex");
  if (!files.includes("robots.txt")) fail("indexing", "thiếu robots.txt");
  else {
    const robots = read("robots.txt");
    if (/^\s*Disallow:\s*\/\s*$/im.test(robots)) fail("indexing", "robots.txt có Disallow: /");
    if (!robots.includes(`Sitemap: ${hub.origin}/sitemap.xml`)) fail("indexing", "robots.txt thiếu dòng Sitemap");
  }
  if (!files.includes("sitemap.xml")) fail("indexing", "thiếu sitemap.xml");
  else {
    const locs = [...read("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    if (locs.length !== 1 || locs[0] !== `${hub.origin}/`) fail("indexing", `sitemap phải đúng 1 URL ${hub.origin}/ (có ${locs.join(", ")})`);
  }

  // (5) freelancer; (6) host ngoài / alpine
  const textFiles = files.filter((f) => /\.(html|css|js|svg|txt|xml|json)$/.test(f));
  for (const f of textFiles) {
    const t = read(f);
    if (/freelanc/i.test(t)) fail("branding", `${f}: còn chữ "freelancer"`);
    if (/alpine/i.test(t)) fail("external", `${f}: có chuỗi alpine`);
  }
  for (const f of files.filter((x) => x.endsWith(".html"))) {
    const t = read(f).replace(/<script(?![^>]*\bsrc=)[\s\S]*?<\/script>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
    for (const m of t.matchAll(/<script\b[^>]*\ssrc="([^"]*)"/gi)) if (EXTERNAL.test(m[1])) fail("external", `${f}: <script src> ngoài ${m[1]}`);
    for (const m of t.matchAll(/<link\b[^>]*>/gi)) {
      const href = /\bhref="([^"]*)"/i.exec(m[0])?.[1];
      if (href && EXTERNAL.test(href) && !/rel="(?:canonical|alternate)"/i.test(m[0])) fail("external", `${f}: <link> ngoài ${href}`);
    }
    for (const m of t.matchAll(/<(?:img|source|iframe|video|audio)\b[^>]*\ssrc="([^"]*)"/gi)) if (EXTERNAL.test(m[1])) fail("external", `${f}: tài nguyên ngoài ${m[1]}`);
  }
  for (const f of files.filter((x) => x.endsWith(".css"))) {
    const t = read(f);
    for (const m of t.matchAll(/url\(\s*["']?([^"')\s]+)/gi)) if (EXTERNAL.test(m[1])) fail("external", `${f}: url() ngoài ${m[1]}`);
    for (const m of t.matchAll(/@import\s+(?:url\()?\s*["']?([^"')\s;]+)/gi)) if (EXTERNAL.test(m[1])) fail("external", `${f}: @import ngoài ${m[1]}`);
  }

  // (8) tham chiếu /hub-assets/ có file; file thuộc tập sở hữu
  for (const f of files.filter((x) => x.endsWith(".html"))) {
    for (const m of read(f).matchAll(/\b(?:href|src)="(\/hub-assets\/[^"?#]+)/g)) {
      if (!existsSync(join(dir, decodeURI(m[1])))) fail("assets", `${f}: ${m[1]} không có file`);
    }
  }
  for (const f of files) {
    if (!(HUB_ROOT_FILES.includes(f) || f.startsWith("hub-assets/"))) fail("owned", `file ngoài tập sở hữu: ${f}`);
  }

  // (8b) url() trong CSS trỏ /hub-assets/ phải có file
  for (const f of files.filter((x) => x.endsWith(".css"))) {
    for (const m of read(f).matchAll(/url\(\s*["']?(\/hub-assets\/[^"')?#\s]+)/g)) {
      if (!existsSync(join(dir, decodeURI(m[1])))) fail("assets", `${f}: url(${m[1]}) không có file`);
    }
  }

  // (9) không trùng path legacy (trừ `/`, `/index.html`, `/robots.txt`, `/sitemap.xml` là ngoại lệ có chủ đích)
  const EXCEPT = new Set(["/", "/index.html", "/robots.txt", "/sitemap.xml"]);
  for (const f of files) {
    const path = "/" + f;
    if (EXCEPT.has(path)) continue;
    if (reserved.has(path) || reserved.has(path.replace(/\/$/, ""))) fail("collision", `${path} trùng URL/rule của legacy`);
  }

  // (10) ngân sách: JS ≤ 5 KB gzip; font tính nguyên kích thước (woff2 đã nén) ≤ 16 KB; tổng ≤ 50 KB
  const js = files.find((f) => f === "hub-assets/hub.js");
  const jsGz = js ? gz(readFileSync(join(dir, js))) : 0;
  const fonts = files.filter((f) => f.endsWith(".woff2"));
  const fontBytes = fonts.reduce((n, f) => n + statSync(join(dir, f)).size, 0);
  const total =
    ["index.html", "hub-assets/hub.css", "hub-assets/hub.js", "hub-assets/icon.svg"]
      .filter((f) => files.includes(f))
      .reduce((n, f) => n + gz(readFileSync(join(dir, f))), 0) + fontBytes;
  if (jsGz > JS_BUDGET) fail("budget", `hub.js ${jsGz} B gzip > ${JS_BUDGET} B`);
  for (const f of fonts) {
    const sz = statSync(join(dir, f)).size;
    if (sz > FONT_BUDGET) fail("budget", `${f} ${sz} B > ${FONT_BUDGET} B`);
  }
  if (total > TOTAL_BUDGET) fail("budget", `tổng ${total} B > ${TOTAL_BUDGET} B`);
  info.push(
    `budget: hub.js ${(jsGz / 1024).toFixed(2)} KB gzip (≤ 5), font ${(fontBytes / 1024).toFixed(2)} KB (≤ 16), tổng ${(total / 1024).toFixed(2)} KB gồm font (≤ 50)`,
  );

  // (11) đích lối vào tồn tại khi site đó đã build
  for (const k of ["blog", "work", "about"]) if (siteDirExists(k) && !pageExists(k, "/")) fail("entries", `${sites[k].origin}/ không tồn tại trong _site/${k}`);

  return { errors, info };
}
