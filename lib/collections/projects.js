export function projectsCollection(api) {
  return api
    .getFilteredByGlob("content/projects/*.md")
    .filter((item) => item.data.page?.url !== false)
    .sort((a, b) => b.date - a.date);
}
