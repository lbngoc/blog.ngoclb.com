import { hugoUrlize } from "../url/hugo-urlize.js";

/**
 * Gom project theo năm cho timeline /portfolio/.
 * @returns {{ year: number, items: object[], techs: string }[]} năm giảm dần; trong năm, ngày giảm dần; không có nhóm rỗng.
 * `techs` = slug công nghệ không trùng của mọi project trong năm, cách nhau 1 khoảng trắng ("" nếu không có).
 */
export function groupByYear(projects) {
  const byYear = new Map();
  for (const item of projects ?? []) {
    const year = item.date.getFullYear();
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push(item);
  }
  return [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, items]) => ({
      year,
      items: items.sort((a, b) => b.date - a.date),
      techs: [...new Set(items.flatMap((i) => (i.data?.technologies ?? []).map(hugoUrlize)).filter(Boolean))].join(" "),
    }));
}

/**
 * Chip bộ lọc công nghệ: chỉ đếm project (url /project/…), bỏ term không có project.
 * @returns {{ name: string, slug: string, url: string, count: number, rank: number }[]}
 *   count giảm dần, bằng nhau theo tên A–Z không phân biệt hoa/thường; rank = index 0-based sau sắp.
 */
export function techFilterTerms(terms) {
  return (terms ?? [])
    .map((t) => ({ name: t.name, slug: t.slug, url: t.url, count: (t.items ?? []).filter((i) => i.url?.startsWith("/project/")).length }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en", { sensitivity: "base" }))
    .map((t, rank) => ({ ...t, rank }));
}
