// Registry site: 3 site nội dung (blog / work / about) + hub (ngoclb.com, riêng — không vào menu / verify của 3 site) — nguồn duy nhất cho origin, tên, feed, bình luận, taxonomy, thư mục.
// export default = registry (Eleventy nạp thành biến global `sites`); named export dùng cho config / scripts / lib.
export const SITES = {
  blog: {
    key: "blog",
    origin: "https://blog.ngoclb.com",
    name: "Blog",
    description: "Notes on web development, tooling and side projects by Ngoc Luong, Fullstack Developer.",
    blurb: "Notes on web dev, tooling and side projects",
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
    description: "Selected projects by Ngoc Luong — web, WordPress and mobile apps.",
    blurb: "Selected projects, web to mobile",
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
    description: "Ngoc Luong — Fullstack Developer. Developer. Mostly vibe-coding at home these days.",
    blurb: "Profile, experience and contact",
    feed: false,
    comments: false,
    outDir: "_site/about",
    templates: "src/sites/about/",
    content: ["content/about"],
    taxonomies: [],
  },
};

// Hub tại ngoclb.com — build `SITE=hub`, output commit vào legacy-domain/public/ (spec 004).
export const HUB = {
  key: "hub",
  origin: "https://ngoclb.com",
  name: "ngoclb",
  description:
    "Ngoc Luong, Fullstack Developer. Mostly remote, coding from the farm these days. Find my blog, work and profile here.",
  feed: false,
  comments: false,
  indexing: true,
  outDir: "_site/hub",
  templates: "src/sites/hub/",
  content: [],
  taxonomies: [],
  assetPrefix: "/hub-assets/",
  deployDir: "legacy-domain/public",
};

export const ALL_SITES = { ...SITES, hub: HUB };

export function resolveSite(value) {
  if (typeof value !== "string" || !Object.hasOwn(ALL_SITES, value)) {
    throw new Error("SITE phải là một trong blog|work|about|hub");
  }
  return ALL_SITES[value];
}

export function currentSite() {
  return resolveSite(process.env.SITE);
}

export default SITES;
