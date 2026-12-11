import { readdirSync, readFileSync } from "node:fs";
import { join, basename } from "node:path";
import { splitFrontMatter } from "./front-matter.js";

// Chuẩn hoá để so khớp: bỏ HTML/markdown, hạ chữ thường, bỏ dấu câu, gộp khoảng trắng, bỏ mạo từ đầu.
function normalize(text) {
  return String(text ?? "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[*_`#>]/g, " ")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(a|an|the) /, "");
}

// Ngưỡng theo FR-015 (chủ site chốt 2026-12-11): các ca diễn đạt lại sát nghĩa cũng là trùng thật, cần viết lại.
const DICE_MIN = 0.8;
const CONTAIN_MIN = 0.6; // tỉ lệ độ dài tối thiểu khi chuỗi ngắn nằm trọn trong chuỗi dài

// Hệ số Dice trên bigram ký tự, trong [0, 1].
function dice(a, b) {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const grams = (s) => {
    const m = new Map();
    for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) ?? 0) + 1);
    return m;
  };
  const ga = grams(a);
  const gb = grams(b);
  let hit = 0;
  for (const [g, n] of ga) hit += Math.min(n, gb.get(g) ?? 0);
  return (2 * hit) / (a.length - 1 + b.length - 1);
}

/**
 * Summary có gần trùng đoạn đầu (hoặc câu đầu) của nội dung không.
 * Trùng ⇔ bằng nhau ∨ (chứa trọn ∧ tỉ lệ độ dài ≥ 0.6) ∨ Dice ≥ 0.8. Summary/nội dung rỗng ⇒ không trùng.
 * @returns {{ match: boolean, score: number, lead: string }} lead = đoạn gốc (chưa chuẩn hoá) đã so khớp tốt nhất.
 */
export function summaryOverlap(summary, body) {
  const s = normalize(summary);
  const paragraph = String(body ?? "").split(/\r?\n\s*\r?\n/).find((p) => normalize(p)) ?? "";
  if (!s || !paragraph) return { match: false, score: 0, lead: paragraph.trim() };
  const firstSentence = paragraph.trim().split(/(?<=[.!?])\s+/)[0];
  let best = { match: false, score: 0, lead: paragraph.trim() };
  for (const raw of [firstSentence, paragraph]) {
    const l = normalize(raw);
    if (!l) continue;
    const score = dice(s, l);
    const [short, long] = s.length <= l.length ? [s, l] : [l, s];
    const match = s === l || (long.includes(short) && short.length / long.length >= CONTAIN_MIN) || score >= DICE_MIN;
    if (match || score > best.score) best = { match: match || best.match, score: Math.max(score, best.score), lead: raw.trim() };
    if (match) break;
  }
  return best;
}

/** Quét dir/*.md, trả [{ slug, summary, lead, score }] cho project có summary trùng đoạn đầu. */
export function findSummaryOverlaps(dir = "content/projects") {
  const out = [];
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
    const { data, body } = splitFrontMatter(readFileSync(join(dir, f), "utf8"));
    const r = summaryOverlap(data.summary, body);
    if (r.match) out.push({ slug: data.slug ?? basename(f, ".md"), summary: data.summary, lead: r.lead, score: r.score });
  }
  return out;
}

const cut = (t) => (t.length > 80 ? `${t.slice(0, 79)}…` : t);

/** Chuỗi cảnh báo cho verify; "" khi không có gì. */
export function formatSummaryWarnings(list) {
  if (!list?.length) return "";
  const lines = list.map((x) => `  - ${x.slug}: summary "${cut(x.summary)}" ≈ "${cut(x.lead)}" (score ${x.score.toFixed(2)})`);
  return [`cảnh báo: ${list.length} project có summary trùng đoạn đầu nội dung`, ...lines].join("\n");
}
