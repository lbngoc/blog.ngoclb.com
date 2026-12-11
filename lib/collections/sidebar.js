// View-model cho sidebar, khối bài liên quan và tiến độ series (data-model §5). Hàm thuần, test ở test/sidebar.test.js.
import { seriesPosts, termsOf } from "./series.js";
import { collectAliases } from "../redirects-build.js";
import { parseLegacy } from "../../src/_data/legacyRedirects.js";
import { normalizePath } from "../url/normalize-path.js";

const isPublic = (item) => item.data?.draft !== true;
const asList = (v) => [].concat(v ?? []);
const byDateDesc = (a, b) => b.date - a.date;

export function sidebarCategories(taxonomies) {
  return termsOf(taxonomies, "categories")
    .filter((t) => t.items.length > 0)
    .sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name));
}

export function seriesList(taxonomies) {
  return termsOf(taxonomies, "series")
    .map((term) => ({ term, count: term.items.filter(isPublic).length }))
    .filter((s) => s.count >= 2)
    .sort((a, b) => b.count - a.count || a.term.name.localeCompare(b.term.name));
}

export function topTags(taxonomies, { min = 3, max = 10 } = {}) {
  return termsOf(taxonomies, "tags")
    .filter((t) => t.items.length >= min)
    .sort((a, b) => b.items.length - a.items.length || a.slug.localeCompare(b.slug))
    .slice(0, max);
}

/**
 * Bài ghim (`featured: true`, mới nhất trước) rồi bài theo lượt xem từ snapshot GA4 (đã gộp alias).
 * @param aliasMap Map path-cũ → path-mới (đã chuẩn hoá, có `/` cuối)
 */
export function popularPosts(posts, snapshot, aliasMap = new Map(), { max = 5 } = {}) {
  const byUrl = new Map(posts.map((p) => [normalizePath(p.url), p]));
  const views = new Map();
  const items = Array.isArray(snapshot?.items) ? snapshot.items : [];
  for (const it of items) {
    let path = normalizePath(it?.path);
    path = aliasMap.get(path) ?? path;
    const post = byUrl.get(normalizePath(path));
    const n = Number(it?.views);
    if (!post || !(n > 0)) continue;
    views.set(post, (views.get(post) ?? 0) + n);
  }
  const pinned = posts.filter((p) => p.data?.featured === true).sort(byDateDesc);
  const ranked = [...views.entries()]
    .filter(([p]) => !pinned.includes(p))
    .sort((a, b) => b[1] - a[1] || byDateDesc(a[0], b[0]))
    .map(([p]) => p);
  return [...pinned, ...ranked].slice(0, max);
}

export function relatedPosts(posts, page, { max = 3 } = {}) {
  const cur = posts.find((p) => p.url === page.url) ?? page;
  const tags = new Set(asList(cur.data?.tags));
  const cats = new Set(asList(cur.data?.categories));
  const series = new Set(asList(cur.data?.series));
  const candidates = posts.filter((p) => p.url !== cur.url && !asList(p.data?.series).some((s) => series.has(s)));
  const score = (p) =>
    3 * asList(p.data?.tags).filter((t) => tags.has(t)).length + asList(p.data?.categories).filter((c) => cats.has(c)).length;
  const scored = candidates.map((p) => ({ p, s: score(p) })).sort((a, b) => b.s - a.s || byDateDesc(a.p, b.p));
  const picked = scored.filter((x) => x.s > 0).slice(0, max).map((x) => x.p);
  const filler = scored.filter((x) => x.s === 0).map((x) => x.p).sort(byDateDesc);
  return [...picked, ...filler].slice(0, max);
}

export function seriesProgress(posts, page) {
  const cur = posts.find((p) => p.url === page.url) ?? page;
  const name = asList(cur.data?.series)[0];
  if (!name) return null;
  const list = seriesPosts(posts, name).filter(isPublic);
  if (list.length < 2) return null;
  const i = list.findIndex((p) => p.url === cur.url);
  if (i < 0) return null;
  return { name, index: i + 1, total: list.length, prev: list[i - 1] ?? null, next: list[i + 1] ?? null };
}

/** Map path cũ → path mới, từ alias front matter/term và rule 301 nội bộ của legacyRedirects. */
export function buildAliasMap({ posts = [], projects = [], pages = [], taxonomies = [] }) {
  const map = new Map();
  const add = (from, to) => {
    if (typeof from === "string" && from.startsWith("/") && !from.includes("*")) map.set(normalizePath(from), normalizePath(to));
  };
  for (const r of parseLegacy()) if (!r.external && r.to.startsWith("/")) add(r.from, r.to);
  for (const r of collectAliases({ posts, projects, pages, taxonomies })) add(r.from, r.to);
  return map;
}
