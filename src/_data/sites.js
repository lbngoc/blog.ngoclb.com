// Registry 3 site (blog / work / about) — nguồn duy nhất cho origin, tên, feed, bình luận, taxonomy, thư mục.
// export default = registry (Eleventy nạp thành biến global `sites`); named export dùng cho config / scripts / lib.
export const SITES = {
  blog: {
    key: "blog",
    origin: "https://blog.ngoclb.com",
    name: "Blog",
    description: "Fullstack Developer and Freelancer",
    feed: true,
    comments: true,
    outDir: "_site/blog",
    templates: "src/sites/blog/",
    content: ["content/posts", "content/terms", "content/pages"],
    taxonomies: ["categories", "tags", "series", "authors"],
  },
  work: {
    key: "work",
    origin: "https://work.ngoclb.com",
    name: "Work",
    description: "Fullstack Developer and Freelancer",
    feed: false,
    comments: true,
    outDir: "_site/work",
    templates: "src/sites/work/",
    content: ["content/projects"],
    taxonomies: ["technologies"],
  },
  about: {
    key: "about",
    origin: "https://about.ngoclb.com",
    name: "About",
    description: "Fullstack Developer and Freelancer",
    feed: false,
    comments: false,
    outDir: "_site/about",
    templates: "src/sites/about/",
    content: ["content/about"],
    taxonomies: [],
  },
};

export function resolveSite(value) {
  if (typeof value !== "string" || !Object.hasOwn(SITES, value)) {
    throw new Error("SITE phải là một trong blog|work|about");
  }
  return SITES[value];
}

export function currentSite() {
  return resolveSite(process.env.SITE);
}

export default SITES;
