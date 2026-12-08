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

export function projectPermalink({ slug, title }) {
  return `/project/${slug || hugoUrlize(title)}/`;
}
