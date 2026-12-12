// Mọi project (kể cả `permalink: false` trên blog/about — vẫn là dữ liệu). Trên work dùng `project.url`, site khác dùng
// `project.data.workUrl`.
export function projectsCollection(api) {
  return api.getFilteredByGlob("content/projects/*.md").sort((a, b) => b.date - a.date);
}
