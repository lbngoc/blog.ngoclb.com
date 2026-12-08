import { parse as parseToml } from "smol-toml";
import { load as yamlLoad, JSON_SCHEMA } from "js-yaml";

const FM_RE = /^(\+\+\+|---)\r?\n([\s\S]*?)\r?\n\1[ \t]*(?:\r?\n|$)/;

// Tách front matter (TOML `+++` hoặc YAML `---`) và thân bài nguyên văn.
export function splitFrontMatter(text) {
  const m = FM_RE.exec(text);
  if (!m) return { data: {}, raw: "", body: text, format: null };
  let data = {};
  try {
    data = (m[1] === "+++" ? parseToml(m[2]) : yamlLoad(m[2], { schema: JSON_SCHEMA })) || {};
  } catch (err) {
    throw new Error(`Front matter không parse được: ${err.message}`);
  }
  return { data, raw: m[2], body: text.slice(m[0].length), format: m[1] === "+++" ? "toml" : "yaml" };
}

export function frontMatter(text) {
  try {
    return splitFrontMatter(text).data;
  } catch {
    return {};
  }
}

// Chuỗi `date` gốc đọc từ front matter thô (không qua parser — F3).
export function rawDateOf(text) {
  const { raw } = splitFrontMatter(text);
  const d = /^\s*date\s*[:=]\s*["']?([^"'\r\n#]+?)["']?\s*$/m.exec(raw);
  return d ? d[1].trim() : null;
}
