const visible = (item) => item.data.page?.url !== false && !item.data.eleventyExcludeFromCollections;

export function postsCollection(api) {
  return api
    .getFilteredByGlob("content/posts/**/*.md")
    .filter(visible)
    .sort((a, b) => b.date - a.date);
}
