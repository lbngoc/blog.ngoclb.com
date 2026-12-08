// Dữ liệu term (alias, mô tả) từ content/terms/<taxonomy>/<slug>.md
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, basename } from "node:path";
import { splitFrontMatter } from "../../lib/front-matter.js";

const root = "content/terms";

export default function () {
  const out = {};
  if (!existsSync(root)) return out;
  for (const tax of readdirSync(root, { withFileTypes: true })) {
    if (!tax.isDirectory()) continue;
    out[tax.name] = {};
    for (const f of readdirSync(join(root, tax.name))) {
      if (!f.endsWith(".md")) continue;
      const { data } = splitFrontMatter(readFileSync(join(root, tax.name, f), "utf8"));
      out[tax.name][basename(f, ".md")] = {
        name: data.name || data.title,
        description: data.description || "",
        aliases: [].concat(data.aliases ?? []),
      };
    }
  }
  return out;
}
