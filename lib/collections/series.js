// Bài cùng series (theo ngày tăng dần) và bài trước/sau trong collection `posts` (mới nhất trước).
export function seriesPosts(posts, series) {
  const name = [].concat(series ?? [])[0];
  if (!name) return [];
  return posts
    .filter((p) => [].concat(p.data.series ?? []).includes(name))
    .sort((a, b) => a.date - b.date);
}

export function prevNext(posts, url) {
  const i = posts.findIndex((p) => p.url === url);
  if (i < 0) return { newer: null, older: null };
  return { newer: posts[i - 1] ?? null, older: posts[i + 1] ?? null };
}

export function popularTerms(taxonomies, key, n = 8) {
  const tax = taxonomies.find((t) => t.key === key);
  return tax ? [...tax.terms].sort((a, b) => b.items.length - a.items.length || a.slug.localeCompare(b.slug)).slice(0, n) : [];
}

export const termsOf = (taxonomies, key) => taxonomies.find((t) => t.key === key)?.terms ?? [];
