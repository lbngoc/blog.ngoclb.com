/**
 * Gom project theo năm cho timeline /portfolio/.
 * @returns {{ year: number, items: object[] }[]} năm giảm dần; trong năm, ngày giảm dần; không có nhóm rỗng.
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
    .map(([year, items]) => ({ year, items: items.sort((a, b) => b.date - a.date) }));
}
