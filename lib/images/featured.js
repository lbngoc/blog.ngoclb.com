import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const isExternal = (s) => /^https?:\/\//.test(s);

/**
 * Ảnh đại diện = images[0] (data-model §6).
 * @returns {{src: string, url: string, isExternal: boolean} | null}
 *   src: giá trị đặt vào <img src> (eleventy-img tối ưu); url: URL công khai gốc (bản cũ vẫn truy cập được).
 */
export function resolveFeatured(post, { imagesRoot = "content/images" } = {}) {
  const data = post.data ?? post;
  const first = [].concat(data.images ?? [])[0];
  if (!first) return null;
  if (isExternal(first)) return { src: first, url: first, isExternal: true };

  const page = data.page ?? post.page ?? {};
  if (page.inputPath) {
    const bundleDir = dirname(page.inputPath);
    if (/\/index\.md$/.test(page.inputPath) && existsSync(join(bundleDir, first))) {
      return { src: first, url: `${page.url}${first}`, isExternal: false };
    }
  }
  const rel = first.replace(/^\/+/, "");
  if (existsSync(join(imagesRoot, rel))) {
    return { src: `/${imagesRoot}/${rel}`, url: `/images/${rel}`, isExternal: false };
  }
  throw new Error(`Không tìm thấy ảnh đại diện "${first}" của "${data.title ?? page.inputPath}"`);
}
