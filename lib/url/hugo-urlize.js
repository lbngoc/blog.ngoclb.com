// Tương thích Hugo `urlize`: giữ chữ/số Unicode và `._~-`, khoảng trắng → `-`.
export function hugoUrlize(str) {
  return String(str ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}\p{M}._~-]/gu, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}
