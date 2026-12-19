import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

// `/assets/*` được cache `immutable` 1 năm (src/_headers.njk) nhưng tên file không có hash, nên mỗi tham chiếu trong
// HTML phải mang `?v=<hash nội dung>`: nội dung đổi ⇒ URL đổi ⇒ CDN và trình duyệt tải bản mới.
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Regex tham chiếu `href|src="<prefix>…"`; prefix mặc định `/assets/` (hub dùng `/hub-assets/`). */
export const assetRef = (prefix = "/assets/") =>
  new RegExp(`\\b(href|src)="(${escapeRe(prefix)}[^"?#]+)(\\?v=[^"]*)?"`, "g");
export const ASSET_REF = assetRef();

export const hashContent = (buf) => createHash("sha256").update(buf).digest("hex").slice(0, 10);

/** Hash của file `/assets/...` trong `siteDir`, có cache; `null` nếu không có file. */
export function assetHasher(siteDir) {
  const cache = new Map();
  return (path) => {
    if (!cache.has(path)) {
      const f = join(siteDir, decodeURI(path));
      cache.set(path, existsSync(f) && statSync(f).isFile() ? hashContent(readFileSync(f)) : null);
    }
    return cache.get(path);
  };
}

/** Gắn/cập nhật `?v=` cho mọi `href|src="/assets/..."` có file thật; tham chiếu không có file giữ nguyên. */
export function fingerprintHtml(html, hashOf, prefix = "/assets/") {
  return html.replace(prefix === "/assets/" ? ASSET_REF : assetRef(prefix), (m, attr, path) => {
    const h = hashOf(path);
    return h ? `${attr}="${path}?v=${h}"` : m;
  });
}

/** Như fingerprintHtml nhưng cho `url(<prefix>…)` trong CSS (font của hub: /hub-assets/* là immutable). */
export function fingerprintCss(css, hashOf, prefix = "/assets/") {
  const re = new RegExp(`url\\((["']?)(${escapeRe(prefix)}[^"')?#]+)(\\?v=[^"')]*)?\\1\\)`, "g");
  return css.replace(re, (m, q, path) => {
    const h = hashOf(path);
    return h ? `url(${q}${path}?v=${h}${q})` : m;
  });
}

const walkFiles = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walkFiles(p) : [p];
  });

/**
 * Gắn `?v=` cho cả một thư mục output theo đúng thứ tự: (1) viết lại `url(<prefix>…)` trong mọi `*.css`; (2) SAU ĐÓ,
 * với cache hash mới, gắn `?v=` cho `href|src` trong mọi `*.html`. Đảo thứ tự ⇒ `?v=` của CSS trong HTML tính trên nội
 * dung CSS trước khi viết lại, nên đổi font không đổi URL CSS (mà `/assets/*` là immutable). Idempotent.
 * Trả `{ pages, pagesChanged, cssChanged, changed }`.
 */
export function fingerprintSite(dir, prefix = "/assets/") {
  const files = walkFiles(dir);
  const cssHashOf = assetHasher(dir);
  let cssChanged = 0;
  for (const f of files.filter((x) => x.endsWith(".css"))) {
    const css = readFileSync(f, "utf8");
    const out = fingerprintCss(css, cssHashOf, prefix);
    if (out !== css) {
      writeFileSync(f, out);
      cssChanged++;
    }
  }
  const hashOf = assetHasher(dir); // cache rỗng: băm CSS đã viết lại
  const pages = files.filter((x) => x.endsWith(".html"));
  let pagesChanged = 0;
  for (const f of pages) {
    const html = readFileSync(f, "utf8");
    const out = fingerprintHtml(html, hashOf, prefix);
    if (out !== html) {
      writeFileSync(f, out);
      pagesChanged++;
    }
  }
  return { pages: pages.length, pagesChanged, cssChanged, changed: pagesChanged + cssChanged };
}
