import { createHash } from "node:crypto";
import { readFileSync, existsSync, statSync } from "node:fs";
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
