// Kiểm nhóm `arcade` của spec 006 (research R8, build-contract §3): hàm thuần, không đọc đĩa — scripts/verify.mjs đọc
// output rồi gọi `verifyArcade`. Test: test/verify-arcade.test.js.
import { SITES } from "../src/_data/sites.js";

/** gzip -9 của `assets/main.css` trên `main` ngay trước spec 006 (đo 2026-12-18 — một file CSS chung cho 3 site). */
export const BASE = { blog: 11848, work: 11848, about: 11848 };
export const FONT_MAX = 16384;
export const CSS_DELTA_MAX = 4096;
const ITERATION_MAX = 4;
const FONT_FAMILY = "JetBrains Mono";

// ---- Tiện ích CSS (CSS đã minify) ----

/** Nội dung các khối `@<name> <điều kiện chứa cond> { … }` (khớp ngoặc nhọn). */
function atBlocks(css, atRe) {
  const out = [];
  for (const m of css.matchAll(atRe)) {
    const open = css.indexOf("{", m.index);
    if (open < 0) continue;
    let depth = 0;
    let i = open;
    for (; i < css.length; i++) {
      if (css[i] === "{") depth++;
      else if (css[i] === "}" && --depth === 0) break;
    }
    out.push(css.slice(open + 1, i));
  }
  return out;
}

const fontFaceBlocks = (css) => atBlocks(css, /@font-face\s*(?=\{)/g);

/** `url()` của @font-face JetBrains Mono (gồm `?v=`), hoặc null. */
function fontUrl(css) {
  for (const b of fontFaceBlocks(css)) {
    if (!b.includes(FONT_FAMILY)) continue;
    const m = /url\(\s*["']?([^)"']+?)["']?\s*\)/.exec(b);
    if (m) return m[1];
  }
  return null;
}

/** Mọi khai báo `animation` / `animation-iteration-count` có lặp vô hạn hoặc > 4: mảng mô tả. */
function badAnimations(css) {
  const bad = [];
  for (const m of css.matchAll(/(?:^|[;{}])\s*(animation|animation-iteration-count)\s*:\s*([^;}]*)/g)) {
    const prop = m[1];
    const value = m[2].replace(/!important/i, "").trim();
    if (!value || value === "none") continue;
    for (const part of value.replace(/\([^)]*\)/g, "").split(",")) {
      const tokens = part.trim().split(/\s+/);
      if (tokens.includes("infinite")) bad.push(`${prop}:${value} (infinite)`);
      else {
        const counts = tokens.filter((t) => /^\d+(\.\d+)?$/.test(t)).map(Number);
        if (counts.some((n) => n > ITERATION_MAX)) bad.push(`${prop}:${value} (> ${ITERATION_MAX} lần)`);
      }
    }
  }
  return bad;
}

// ---- Tiện ích HTML ----

const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
const VOID = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));

const attr = (attrs, name) => {
  const m = new RegExp(`(?:^|\\s)${name}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+)))?(?=\\s|/|$)`, "i").exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3] ?? "") : null;
};
const classes = (attrs) => (attr(attrs, "class") ?? "").split(/\s+/).filter(Boolean);

/** Với mỗi phần tử khớp `pick(name, attrs)`: HTML bên trong (đếm lồng cùng tên thẻ). */
function innerOf(html, pick) {
  const out = [];
  for (const m of html.matchAll(TAG)) {
    if (m[1] || VOID.has(m[2].toLowerCase()) || !pick(m[2].toLowerCase(), m[3])) continue;
    const name = m[2].toLowerCase();
    const start = m.index + m[0].length;
    let depth = 1;
    const re = new RegExp(`<(/?)${name}(?=[\\s>/])(?:"[^"]*"|'[^']*'|[^>"'])*>`, "gi");
    re.lastIndex = start;
    let end = html.length;
    for (let t; (t = re.exec(html)); ) {
      depth += t[1] ? -1 : 1;
      if (depth === 0) {
        end = t.index;
        break;
      }
    }
    out.push(html.slice(start, end));
  }
  return out;
}

const hasArcClass = (html) => [...html.matchAll(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].some((m) => (m[1] ?? m[2]).split(/\s+/).some((c) => c.startsWith("arc-")));

/** Trang danh sách có lưới + dòng lệnh (data-model §2) — xác định theo URL, không đoán từ layout. */
export function isDecorUrl(site, url) {
  const seg = url.split("/").filter(Boolean);
  if (!url.endsWith("/")) return false; // /404.html, /index.xml…
  if (site === "blog") {
    const tax = SITES.blog.taxonomies;
    if (seg.length === 0) return true;
    if (seg.length === 2 && seg[0] === "page") return /^\d+$/.test(seg[1]);
    if (seg.length === 1) return tax.includes(seg[0]);
    return seg.length === 2 && tax.includes(seg[0]);
  }
  if (site === "work") return seg.length === 0 || (seg[0] === "technologies" && seg.length <= 2);
  return false;
}

/** `.arc-prompt` của trang: mảng { hidden, n, cmd, anim } (đúng 1 phần tử mỗi dòng lệnh). */
function promptsOf(html) {
  const out = [];
  for (const m of html.matchAll(/<p\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/p>/gi)) {
    if (!classes(m[1]).includes("arc-prompt")) continue;
    const typed = /<span\b([^>]*)>([^<]*)<\/span>/gi;
    let t;
    let found = null;
    while ((t = typed.exec(m[2]))) if (classes(t[1]).includes("arc-typed")) found = t;
    const cmd = found ? found[2].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"') : "";
    const n = found ? /--n:\s*(\d+)/.exec(attr(found[1], "style") ?? "") : null;
    out.push({
      hidden: (attr(m[1], "aria-hidden") ?? "") === "true",
      n: n ? Number(n[1]) : null,
      cmd,
      anim: found ? classes(found[1]).includes("arc-typed--anim") : false,
    });
  }
  return out;
}

const READ_REGIONS = [
  [".prose", (_n, a) => classes(a).includes("prose")],
  [".toc", (_n, a) => classes(a).includes("toc")],
  ["#comments", (_n, a) => attr(a, "id") === "comments"],
];

/**
 * @param {{ site: "blog"|"work"|"about", css: string, cssGzip: number, fontSize: number|null,
 *           pages: { url: string, html: string }[] }} input
 * @returns {{ errors: string[], info: object }}
 */
export function verifyArcade({ site, css, cssGzip, fontSize, pages }) {
  const errors = [];

  // (1) font
  const ff = fontFaceBlocks(css).find((b) => b.includes(FONT_FAMILY));
  if (!ff) errors.push(`main.css thiếu @font-face "${FONT_FAMILY}"`);
  else if (!/font-display\s*:\s*optional/.test(ff)) errors.push(`@font-face "${FONT_FAMILY}" phải có font-display:optional`);
  if (fontSize == null) errors.push("thiếu file font assets/fonts/jbm-700.woff2");
  else if (fontSize > FONT_MAX) errors.push(`font ${fontSize} B > ${FONT_MAX} B`);

  // (5) animation + chế độ
  for (const a of badAnimations(css)) errors.push(`animation phải lặp hữu hạn ≤ ${ITERATION_MAX} lần, không infinite: ${a}`);
  if (!atBlocks(css, /@media[^{]*prefers-reduced-motion[^{]*(?=\{)/g).some((b) => /animation\s*:\s*none/.test(b)))
    errors.push("CSS thiếu khối prefers-reduced-motion tắt animation (animation:none)");
  if (!atBlocks(css, /@media[^{]*forced-colors[^{]*(?=\{)/g).some((b) => /box-shadow\s*:\s*none/.test(b)))
    errors.push("CSS thiếu khối forced-colors bỏ box-shadow");

  // (6) ngân sách
  const base = BASE[site];
  if (base == null) errors.push(`không có mốc BASE cho site "${site}"`);
  else if (cssGzip > base + CSS_DELTA_MAX) errors.push(`gzip main.css ${cssGzip} B > mốc ${base} + ${CSS_DELTA_MAX} B`);

  // theo trang
  const want = fontUrl(css);
  let readPages = 0;
  let decorPages = 0;
  for (const { url, html } of pages) {
    // (2) preload font
    const pre = [...html.matchAll(/<link\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/gi)]
      .map((m) => m[1])
      .find((a) => (attr(a, "rel") ?? "").toLowerCase() === "preload" && (attr(a, "as") ?? "").toLowerCase() === "font");
    if (!pre || attr(pre, "crossorigin") === null) errors.push(`${url}: thiếu <link rel="preload" as="font" crossorigin> cho font mono`);
    else if (want && attr(pre, "href") !== want) errors.push(`${url}: preload font ${attr(pre, "href")} ≠ url() trong CSS (${want}) — lệch ?v= ⇒ tải font 2 lần`);

    // (8) body
    const body = /<body\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/i.exec(html);
    if (!body || !classes(body[1]).includes(`arc-${site}`)) errors.push(`${url}: <body> thiếu class arc-${site}`);

    // (3)(4) lưới + dòng lệnh chỉ ở trang danh sách
    const grid = !!body && classes(body[1]).includes("arc-grid");
    const prompts = promptsOf(html);
    if (isDecorUrl(site, url)) {
      decorPages++;
      if (!grid) errors.push(`${url}: trang danh sách thiếu arc-grid trên <body>`);
      if (prompts.length !== 1) errors.push(`${url}: cần đúng 1 .arc-prompt, có ${prompts.length}`);
      for (const p of prompts) {
        if (!p.hidden) errors.push(`${url}: .arc-prompt thiếu aria-hidden="true"`);
        if (p.n !== p.cmd.length) errors.push(`${url}: .arc-prompt --n=${p.n} ≠ độ dài lệnh ${p.cmd.length}`);
        if (!/^[\x20-\x7e]*$/.test(p.cmd)) errors.push(`${url}: lệnh .arc-prompt phải là ASCII ("${p.cmd}")`);
        if (p.anim !== p.cmd.length <= 32) errors.push(`${url}: .arc-typed--anim chỉ khi lệnh ≤ 32 ký tự (có ${p.cmd.length})`);
      }
    } else {
      if (grid) errors.push(`${url}: trang đọc / còn lại không được có arc-grid`);
      if (prompts.length) errors.push(`${url}: trang đọc / còn lại không được có .arc-prompt`);
    }

    // (7) vùng đọc sạch
    let touched = false;
    for (const [label, pick] of READ_REGIONS) {
      for (const inner of innerOf(html, pick)) {
        touched = true;
        if (hasArcClass(inner)) errors.push(`${url}: có class arc-* trong ${label} (vùng đọc không được đụng)`);
      }
    }
    if (touched) readPages++;
  }

  return { errors, info: { cssGzip, base, delta: base == null ? null : cssGzip - base, fontSize, pages: pages.length, decorPages, readPages } };
}
