import { hugoUrlize } from "./hugo-urlize.js";

// Lấy năm/tháng từ chuỗi `date` gốc (không đổi múi giờ — F3).
export function yearMonthFromRaw(raw) {
  const m = /^(\d{4})-(\d{2})/.exec(String(raw ?? "").trim());
  if (!m) throw new Error(`Invalid date "${raw}"`);
  return { year: m[1], month: m[2] };
}

export function postPermalink({ rawDate, slug, title }) {
  const { year, month } = yearMonthFromRaw(rawDate);
  return `/${year}/${month}/${slug || hugoUrlize(title)}/`;
}

// Project sống ở work.ngoclb.com ⇒ permalink `/<slug>/` (chỉ work render; site khác `permalink: false`).
export function projectPermalink({ slug, title }) {
  return `/${slug || hugoUrlize(title)}/`;
}

// Đường dẫn cũ trên blog `/project/<slug>/` — dùng cho redirect, alias tương đối và term giscus (giữ thread bình luận).
export function legacyProjectPath(arg) {
  return `/project/${arg.slug || hugoUrlize(arg.title)}/`;
}
