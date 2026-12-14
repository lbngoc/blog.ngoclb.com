import { hugoUrlize } from "../url/hugo-urlize.js";

export const TAXONOMIES = ["categories", "tags", "series", "technologies", "authors"];

const norm = (p) => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p);

// Alias tương đối của term tính từ thư mục cha của URL term (như Hugo): `/tags/devtools/` + `x` → `/tags/x/`.
function resolveAlias(tax, alias) {
  return alias.startsWith("/") ? alias : `/${tax}/${hugoUrlize(alias)}/`;
}

/**
 * @param posts     item collection `posts` (url, date, data)
 * @param projects  item collection `projects`
 * @param termData  { [taxonomy]: { [slug]: { title?, name?, description?, aliases? } } } từ content/terms
 * @param legacy    mảng rule legacy ({from}) — term trùng from bị loại khỏi flatTerms
 * @param enabled   taxonomy của site hiện tại (registry `taxonomies`); mặc định cả 5. Blog: categories/tags/series/authors,
 *                  work: technologies, about: không có.
 */
export function buildTaxonomies(posts, projects, termData = {}, legacy = [], enabled = TAXONOMIES) {
  const keys = TAXONOMIES.filter((t) => enabled.includes(t));
  const taxonomies = Object.fromEntries(keys.map((t) => [t, new Map()]));

  const touch = (tax, name, extra = {}) => {
    const slug = hugoUrlize(String(name));
    if (!slug) return null;
    const map = taxonomies[tax];
    if (!map.has(slug)) {
      map.set(slug, { taxonomy: tax, name: String(name), slug, url: `/${tax}/${slug}/`, items: [], aliases: [], description: "" });
    }
    const term = map.get(slug);
    Object.assign(term, extra);
    return term;
  };
  const attach = (item, tax, names) => {
    for (const name of [].concat(names ?? [])) {
      const term = touch(tax, name);
      if (term && !term.items.includes(item)) term.items.push(item);
    }
  };

  for (const post of posts) for (const tax of keys) if (tax !== "technologies") attach(post, tax, post.data[tax]);
  if (keys.includes("technologies")) for (const project of projects) attach(project, "technologies", project.data.technologies);

  for (const [tax, bySlug] of Object.entries(termData)) {
    if (!taxonomies[tax]) continue;
    for (const [slug, meta] of Object.entries(bySlug)) {
      const existing = taxonomies[tax].get(slug);
      const term = existing ?? touch(tax, meta.name || meta.title || slug);
      if (!term) continue;
      term.description = meta.description || "";
      term.aliases = [].concat(meta.aliases ?? []).map((a) => resolveAlias(tax, a));
    }
  }

  const result = {};
  for (const tax of keys) {
    const terms = [...taxonomies[tax].values()].sort((a, b) => a.slug.localeCompare(b.slug));
    for (const t of terms) t.items.sort((a, b) => b.date - a.date);
    result[tax] = terms;
  }

  const blocked = new Set(legacy.map((r) => norm(r.from)));
  const flatTerms = keys.flatMap((tax) => result[tax]).filter((t) => !blocked.has(norm(t.url)));
  return { taxonomies: result, flatTerms };
}
