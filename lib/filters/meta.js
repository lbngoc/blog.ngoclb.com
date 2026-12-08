import { excerpt } from "./excerpt.js";

// Mô tả ≤ 160 ký tự, cắt ở ranh giới từ.
export function metaDescription(text, max = 160) {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length).replace(/[\s,.;:–-]+$/, "")}…`;
}

export const pickDescription = (data, content) =>
  metaDescription(data.description || data.summary || excerpt(content, 40));
