const ga = process.env.GA4_ID;
let ga4Id = null;
if (ga) {
  if (/^G-[A-Z0-9]+$/.test(ga)) ga4Id = ga;
  else console.warn(`[site] GA4_ID "${ga}" sai định dạng (G-XXXXXXXX) — bỏ qua`);
}

export default {
  url: "https://blog.ngoclb.com",
  title: "ngoclb",
  description: "Fullstack Developer and Freelancer",
  author: "ngoclb",
  lang: "en",
  dateFormat: "January 2, 2006",
  menu: [
    { name: "Home", url: "/" },
    { name: "Portfolio", url: "/portfolio/" },
    { name: "About", url: "/about/" },
  ],
  social: {
    email: "hi@ngoclb.com",
    linkedin: "https://www.linkedin.com/in/ngoclb/",
    stackoverflow: "https://stackoverflow.com/users/4715089/ng%E1%BB%8Dc-l%C6%B0%C6%A1ng",
    github: "https://github.com/lbngoc",
    rss: "/index.xml",
  },
  copyright: `Copyright © 2008–${new Date().getFullYear()}, <strong>⌈ ngoclb ⌋</strong> by <a href="https://luongbaongoc.com">Ngoc Luong</a>. All rights reserved.`,
  homepageImage: "/images/homepage-image.jpg",
  // giscus (Discussions của repo site). categoryId ghi cứng vào đây khi tạo xong category "Comments" (ID không phải secret);
  // env GISCUS_CATEGORY_ID chỉ để thử trước đó. Thiếu repoId/categoryId ⇒ commentsEnabled = false, ẩn khu bình luận.
  comments: {
    provider: "giscus",
    repo: "lbngoc/blog.ngoclb.com",
    repoId: "R_kgDOWLeCnA",
    category: "Comments",
    categoryId: process.env.GISCUS_CATEGORY_ID || "",
    mapping: "specific",
    strict: true,
    reactions: true,
    inputPosition: "top",
    lang: "en",
  },
  share: [
    { id: "x", label: "X", url: "https://twitter.com/intent/tweet?url={url}&text={title}" },
    { id: "facebook", label: "Facebook", url: "https://www.facebook.com/sharer/sharer.php?u={url}" },
    { id: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/sharing/share-offsite/?url={url}" },
  ],
  ga4Id,
  indexing: process.env.SITE_INDEXING === "true",
  drafts: process.env.DRAFTS === "true",
  postsPerPage: 12,
  get commentsEnabled() {
    const c = this.comments;
    return !!(c.provider && c.repoId && c.categoryId);
  },
};
