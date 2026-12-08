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
  disqus: { shortname: "ngoclb", threadBaseUrl: "https://ngoclb.com" },
  ga4Id,
  indexing: process.env.SITE_INDEXING === "true",
  drafts: process.env.DRAFTS === "true",
  postsPerPage: 10,
};
