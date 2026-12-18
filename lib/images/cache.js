import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Ảnh tối ưu (eleventy-img) ghi vào cache bền `.cache/img/<site>/` thay vì `_site/<site>/img/`: `build:*` xoá `_site/<site>`
// nhưng cache còn ⇒ eleventy-img bỏ qua ảnh đã encode (tên file = hash nguồn + tuỳ chọn). Sau build chỉ copy file mà
// output thực sự tham chiếu sang `_site/<site>/img/`, nên bản cũ còn trong cache không bị deploy.
export const imageCacheDir = (siteKey) => `.cache/img/${siteKey}/`;

const IMG_REF = /\/img\/([\w-]+\.(?:avif|webp|png|jpe?g|gif|svg))/g;

export function referencedImages(results) {
  const names = new Set();
  for (const r of results) {
    if (typeof r.content !== "string") continue;
    for (const m of r.content.matchAll(IMG_REF)) names.add(m[1]);
  }
  return names;
}

export function copyCachedImages(results, { cacheDir, outDir }) {
  const dest = join(outDir, "img");
  let copied = 0;
  const missing = [];
  for (const name of referencedImages(results)) {
    const src = join(cacheDir, name);
    if (!existsSync(src)) {
      missing.push(name);
      continue;
    }
    const target = join(dest, name);
    if (existsSync(target) && statSync(target).size === statSync(src).size) continue; // --serve: đã copy ở lần trước
    mkdirSync(dest, { recursive: true });
    copyFileSync(src, target);
    copied++;
  }
  if (missing.length) console.warn(`[img] ${missing.length} ảnh được tham chiếu nhưng không có trong ${cacheDir}: ${missing.slice(0, 5).join(", ")}`);
  return copied;
}
