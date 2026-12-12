// URL đã chuyển khỏi blog sang site khác (work / about) — nguồn duy nhất cho `_redirects` của blog và
// `legacy-domain`. Tính từ content, không cần build. Xem specs/003-multi-site-split/data-model.md §Move rule.
import { SITES } from "../../src/_data/sites.js";
import { hugoUrlize } from "../url/hugo-urlize.js";

const WORK = SITES.work.origin;
const ABOUT = SITES.about.origin;

const withSlash = (p) => (p.endsWith("/") ? p : `${p}/`);
const dirOf = (path) => path.replace(/[^/]*\/?$/, "");
// Alias tương đối resolve từ thư mục cha của đường dẫn cũ (như Hugo): `/project/x/` + `y` → `/project/y/`.
const resolveRelative = (alias, fromPath) => (alias.startsWith("/") ? withSlash(alias) : withSlash(`${dirOf(fromPath)}${alias}`));

/**
 * @param projects     `{ legacyPath, workUrl, aliases? }[]` — legacyPath `/project/<slug>/`, workUrl URL tuyệt đối trên work
 * @param technologies slug term technologies (từ project)
 * @returns `{ from, to, kind }[]` — `from` dạng có `/` cuối, `to` URL tuyệt đối; `from` duy nhất, `to` không bao giờ là `from` khác.
 */
export function buildMoves({ projects = [], technologies = [] } = {}) {
  const moves = [];
  const seen = new Set();
  const add = (from, to, kind) => {
    const key = withSlash(from);
    if (seen.has(key)) throw new Error(`Move trùng from: ${key}`);
    seen.add(key);
    moves.push({ from: key, to, kind });
  };

  for (const from of ["/portfolio/", "/project/", "/projects/"]) add(from, `${WORK}/`, "section");
  for (const p of projects) {
    add(p.legacyPath, p.workUrl, "project");
    for (const a of [].concat(p.aliases ?? [])) add(resolveRelative(a, p.legacyPath), p.workUrl, "project-alias");
  }
  add("/technologies/", `${WORK}/technologies/`, "taxonomy");
  for (const slug of [...new Set(technologies)].sort()) add(`/technologies/${slug}/`, `${WORK}/technologies/${slug}/`, "term");
  return moves;
}

// Đích của hồ sơ about (dùng bởi `buildMoves` ở bước about, giữ ở đây để một nguồn).
export const ABOUT_ORIGIN = ABOUT;

/** Gom `{ legacyPath, workUrl, aliases }` và slug technologies từ item của collection `projects`. */
export function movesInput(projectItems) {
  const projects = projectItems.map((i) => ({ legacyPath: i.data.legacyPath, workUrl: i.data.workUrl, aliases: i.data.aliases }));
  const technologies = projectItems.flatMap((i) => [].concat(i.data.technologies ?? []).map((t) => hugoUrlize(String(t)))).filter(Boolean);
  return { projects, technologies };
}
