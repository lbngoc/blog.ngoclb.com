// Đọc content/projects thành item `{ data: {…front matter, legacyPath, workUrl}, slugPath }` mà không cần Eleventy —
// cho script (verify, check-live) và test dùng chung với lib/sites/moves.js.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { splitFrontMatter } from "../front-matter.js";
import { legacyProjectPath, projectPermalink } from "../url/permalink.js";
import { SITES } from "../../src/_data/sites.js";

export function loadProjectItems(dir = "content/projects") {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const { data } = splitFrontMatter(readFileSync(join(dir, f), "utf8"));
      const arg = { slug: data.slug != null ? String(data.slug) : undefined, title: data.title };
      const slugPath = projectPermalink(arg);
      return { data: { ...data, legacyPath: legacyProjectPath(arg), workUrl: SITES.work.origin + slugPath }, slugPath };
    });
}
