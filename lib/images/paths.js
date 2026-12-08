import { existsSync } from "node:fs";
import { join } from "node:path";

// URL công khai `/images/<p>` có file gốc ở content/images/<p> hoặc content/static/images/<p>.
// Trả đường dẫn nguồn (tính từ gốc project, bắt đầu bằng `/`) để eleventy-img đọc được; không thấy ⇒ null.
export function imageSourceFor(url, { root = "." } = {}) {
  if (!url.startsWith("/images/")) return null;
  const rel = decodeURI(url.slice("/images/".length).split(/[?#]/)[0]);
  for (const base of ["content/images", "content/static/images"]) {
    if (existsSync(join(root, base, rel))) return `/${base}/${rel}`;
  }
  return null;
}
