import { existsSync } from "node:fs";
import { dirname, join, relative, isAbsolute } from "node:path";

const isExternal = (s) => /^https?:\/\//.test(s);
// Đường dẫn nguồn tính từ gốc project, bắt đầu bằng `/` — dùng được ở mọi trang (kể cả trang danh sách).
const fromRoot = (p) => {
  const rel = relative(process.cwd(), p);
  return `/${rel.startsWith("..") || isAbsolute(rel) ? p : rel}`.replace(/\/{2,}/g, "/");
};

/**
 * Giải một phần tử `images` của bài/project (data-model §6).
 * @returns {{src: string, url: string, isExternal: boolean}}
 *   src: giá trị đặt vào <img src> (eleventy-img tối ưu); url: URL công khai gốc (bản cũ vẫn truy cập được).
 */
export function resolveImage(post, image, { imagesRoot = "content/images" } = {}) {
  const data = post.data ?? post;
  if (isExternal(image)) return { src: image, url: image, isExternal: true };

  const page = data.page ?? post.page ?? {};
  if (page.inputPath && /\/index\.md$/.test(page.inputPath)) {
    const file = join(dirname(page.inputPath), image);
    if (existsSync(file)) return { src: fromRoot(file), url: `${page.url}${image}`, isExternal: false };
  }
  const rel = image.replace(/^\/+/, "");
  if (existsSync(join(imagesRoot, rel))) {
    return { src: fromRoot(join(imagesRoot, rel)), url: `/images/${rel}`, isExternal: false };
  }
  throw new Error(`Không tìm thấy ảnh "${image}" của "${data.title ?? page.inputPath}"`);
}

// Ảnh đại diện = images[0]; không có ⇒ null.
export function resolveFeatured(post, opts) {
  const first = [].concat((post.data ?? post).images ?? [])[0];
  return first ? resolveImage(post, first, opts) : null;
}

export function resolveImages(post, opts) {
  return [].concat((post.data ?? post).images ?? []).map((i) => resolveImage(post, i, opts));
}
