import { readFileSync } from "node:fs";
import { splitFrontMatter } from "./front-matter.js";
import { hugoUrlize } from "./url/hugo-urlize.js";

const ISO = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
const BOOLS = ["draft", "toc", "math", "showFeaturedImage", "featured"];
const ARRAYS = ["categories", "tags", "series", "authors", "aliases", "images", "technologies", "customCSS", "highlights"];
const STATUSES = ["live", "offline", "archived"];
// Slug project không được trùng route/file có sẵn ở gốc work.ngoclb.com (FR-010).
export const RESERVED_WORK_SLUGS = ["technologies", "404", "img", "images", "assets", "sitemap.xml", "robots.txt", "_redirects", "_headers", "cv.pdf"];
const PROJECT_STRINGS = ["summary", "type", "role", "client", "industry"];

/**
 * Kiểm front matter của file theo contracts/content-schema.md §2.
 * Vi phạm ⇒ throw "<file>: <field> <lỗi>". `description` > 160 ký tự chỉ cảnh báo.
 * @param kind "post" | "project"
 */
export function validateData(data, file, kind = "post") {
  const bad = (field, msg) => {
    throw new Error(`${file}: ${field} ${msg}`);
  };
  if (typeof data.title !== "string" || !data.title.trim()) bad("title", "bắt buộc và phải là chuỗi");
  const rawDate = typeof data.date === "string" ? data.date.trim() : data.date instanceof Date ? data.date.toISOString() : null;
  if (!rawDate) bad("date", "bắt buộc (ISO, vd. 2024-11-02T10:00:00+07:00)");
  else if (!ISO.test(rawDate) || Number.isNaN(Date.parse(rawDate))) bad("date", `không phải ISO hợp lệ: "${rawDate}"`);
  for (const k of BOOLS) if (k in data && typeof data[k] !== "boolean") bad(k, "phải là true/false");
  for (const k of ARRAYS) {
    if (!(k in data) || data[k] === null || data[k] === undefined) continue;
    if (!Array.isArray(data[k]) || data[k].some((x) => typeof x !== "string" && typeof x !== "number")) {
      bad(k, "phải là danh sách chuỗi");
    }
  }
  if ("lang" in data && !["en", "vi"].includes(data.lang)) bad("lang", `phải là "en" hoặc "vi", nhận "${data.lang}"`);
  if (typeof data.description === "string" && data.description.length > 160) {
    console.warn(`[front-matter] ${file}: description dài ${data.description.length} ký tự (> 160)`);
  }
  if (kind === "project" && "preview" in data && data.preview && typeof data.preview !== "string") {
    bad("preview", "phải là URL (chuỗi)");
  }
  if (kind === "project") {
    if ("status" in data && !STATUSES.includes(data.status)) bad("status", `phải là ${STATUSES.join(" | ")}, nhận "${data.status}"`);
    for (const k of PROJECT_STRINGS) if (k in data && data[k] != null && typeof data[k] !== "string") bad(k, "phải là chuỗi");
  }
}

export function validateFile(file, kind) {
  const { data } = splitFrontMatter(readFileSync(file, "utf8"));
  validateData(data, file, kind);
  if (kind === "project" && process.env.SITE === "work") {
    const slug = data.slug != null && data.slug !== "" ? String(data.slug) : hugoUrlize(data.title);
    if (RESERVED_WORK_SLUGS.includes(slug)) {
      throw new Error(`${file}: slug "${slug}" trùng đường dẫn dành riêng của work (${RESERVED_WORK_SLUGS.join(", ")})`);
    }
  }
  return data;
}
