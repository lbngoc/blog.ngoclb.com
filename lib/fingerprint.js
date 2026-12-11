import { createHash } from "node:crypto";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

// `/assets/*` được cache `immutable` 1 năm (src/_headers.njk) nhưng tên file không có hash, nên mỗi tham chiếu trong
// HTML phải mang `?v=<hash nội dung>`: nội dung đổi ⇒ URL đổi ⇒ CDN và trình duyệt tải bản mới.
export const ASSET_REF = /\b(href|src)="(\/assets\/[^"?#]+)(\?v=[^"]*)?"/g;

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
export function fingerprintHtml(html, hashOf) {
  return html.replace(ASSET_REF, (m, attr, path) => {
    const h = hashOf(path);
    return h ? `${attr}="${path}?v=${h}"` : m;
  });
}
