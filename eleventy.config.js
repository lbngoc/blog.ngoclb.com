import { postsCollection } from "./lib/collections/posts.js";
import { projectsCollection } from "./lib/collections/projects.js";
import { groupByYear, techFilterTerms } from "./lib/collections/portfolio.js";
import { readableDate, isoDate } from "./lib/filters/date.js";
import { buildTaxonomies } from "./lib/collections/taxonomies.js";
import { parseLegacy } from "./src/_data/legacyRedirects.js";
import { redirectsFile } from "./lib/redirects-build.js";
import termData from "./src/_data/termData.js";
import { copyBundleAssets } from "./lib/bundle-assets.js";
import pluginRss from "@11ty/eleventy-plugin-rss";
import { excerpt } from "./lib/filters/excerpt.js";
import { xmlEscape } from "./lib/filters/xml.js";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import { toc } from "./lib/filters/toc.js";
import { readingTime } from "./lib/filters/reading-time.js";
import { hoistedCss, withoutHoisted, hasKatex } from "./lib/filters/hoist.js";
import { seriesPosts, prevNext, popularTerms, termsOf } from "./lib/collections/series.js";
import { resolveFeatured, resolveImages } from "./lib/images/featured.js";
import { imageSourceFor } from "./lib/images/paths.js";
import { imageCacheDir, copyCachedImages } from "./lib/images/cache.js";
import { hugoUrlize } from "./lib/url/hugo-urlize.js";
import site from "./src/_data/site.js";
import { jsonLd, hubJsonLd } from "./lib/filters/json-ld.js";
import { metaDescription, pickDescription } from "./lib/filters/meta.js";
import { createMarkdown } from "./lib/markdown/index.js";
import { sidebarCategories, seriesList, topTags, popularPosts, relatedPosts, seriesProgress, buildAliasMap } from "./lib/collections/sidebar.js";
import { normalizePath } from "./lib/url/normalize-path.js";
import { readFileSync } from "node:fs";
import profile from "./src/_data/profile.js";
import SITES, { ALL_SITES, currentSite } from "./src/_data/sites.js";

export default function (eleventyConfig) {
  const SITE = currentSite(); // thiếu / sai biến SITE ⇒ ném lỗi, build dừng
  eleventyConfig.ignores.add("specs/**");
  eleventyConfig.ignores.add("scripts/**");
  eleventyConfig.ignores.add("lib/**");
  eleventyConfig.ignores.add("test/**");
  eleventyConfig.ignores.add("legacy/**");
  eleventyConfig.ignores.add("assets/**");
  eleventyConfig.ignores.add("legacy-domain/**");
  eleventyConfig.ignores.add("content/images/**");
  eleventyConfig.ignores.add("content/static/**");
  eleventyConfig.ignores.add("node_modules/**");
  eleventyConfig.ignores.add("README.md");
  eleventyConfig.ignores.add("giscus.json");
  eleventyConfig.ignores.add("CLAUDE.md");
  eleventyConfig.ignores.add(".specify/**");
  eleventyConfig.ignores.add(".claude/**");
  eleventyConfig.ignores.add(".memsearch/**");

  // Template của site khác và content không thuộc site này. content/projects luôn được đọc (blog: "Recent work",
  // about: link kinh nghiệm → work) nên không ignore; permalink của project do projects.11tydata.js quyết định.
  for (const other of Object.values(ALL_SITES)) {
    if (other.key === SITE.key) continue;
    eleventyConfig.ignores.add(`${other.templates}**`);
    for (const dir of other.content) if (dir !== "content/projects") eleventyConfig.ignores.add(`${dir}/**`);
  }

  eleventyConfig.addWatchTarget("src/assets/");
  if (SITE.key === "hub") {
    // Hub: không nội dung, không Alpine/KaTeX/static; chỉ JS + icon của chính nó (output vào /hub-assets/).
    for (const g of ["content/**", "src/shared/_redirects.njk", "src/shared/_headers.njk", "src/shared/404.njk"]) {
      eleventyConfig.ignores.add(g);
    }
    eleventyConfig.addPassthroughCopy({ "src/sites/hub/hub.js": "hub-assets/hub.js" });
    eleventyConfig.addPassthroughCopy({ "src/assets/fonts/jetbrains-mono-700.woff2": "hub-assets/jbm-700.woff2" });
    // Icon thương hiệu: một nguồn (src/assets/brand/icon.svg) cho cả 4 site; apple-touch-icon sinh bởi `npm run brand`.
    eleventyConfig.addPassthroughCopy({ "src/assets/brand/icon.svg": "hub-assets/icon.svg" });
    eleventyConfig.addPassthroughCopy({ "content/static/apple-touch-icon.png": "hub-assets/apple-touch-icon.png" });
  } else {
    eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
    eleventyConfig.addPassthroughCopy({
      "node_modules/alpinejs/dist/cdn.min.js": "assets/js/alpine.min.js",
    });

    eleventyConfig.addPassthroughCopy({ "content/static": "/" });
    eleventyConfig.addPassthroughCopy({ "src/assets/brand/icon.svg": "favicon.svg" });
    // Ảnh bài/project: blog (bài + thumbnail "Recent work") và work. About chỉ có ảnh chân dung (thêm ở profile).
    if (SITE.key !== "about") eleventyConfig.addPassthroughCopy({ "content/images": "/images" });
    else if (profile.avatar) eleventyConfig.addPassthroughCopy({ [`content${profile.avatar}`]: profile.avatar });
    eleventyConfig.addPassthroughCopy({ "node_modules/katex/dist": "assets/katex" });
    // Font mono arcade (spec 006): cùng file nguồn với hub; giấy phép OFL đi kèm file font phân phối.
    eleventyConfig.addPassthroughCopy({ "src/assets/fonts/jetbrains-mono-700.woff2": "assets/fonts/jbm-700.woff2" });
    eleventyConfig.addPassthroughCopy({ "src/assets/fonts/OFL.txt": "assets/fonts/OFL.txt" });
  }

  eleventyConfig.addFilter("groupByYear", groupByYear);
  eleventyConfig.addFilter("techFilterTerms", techFilterTerms);
  eleventyConfig.addCollection("posts", postsCollection);
  eleventyConfig.addCollection("projects", projectsCollection);

  const taxonomyTitles = { categories: "Categories", tags: "Tags", series: "Series", technologies: "Technologies", authors: "Authors" };
  const built = (api) => buildTaxonomies(postsCollection(api), projectsCollection(api), termData(), parseLegacy(), SITE.taxonomies);
  eleventyConfig.addCollection("taxonomies", (api) =>
    Object.entries(built(api).taxonomies).map(([key, terms]) => ({ key, title: taxonomyTitles[key], url: `/${key}/`, terms })),
  );
  eleventyConfig.addCollection("terms", (api) => built(api).flatTerms);
  eleventyConfig.addCollection("popularPosts", (api) => {
    let snapshot = null;
    try {
      snapshot = JSON.parse(readFileSync("src/_data/popular.json", "utf8"));
    } catch {
      console.warn("[popular] snapshot thiếu/hỏng — chỉ dùng bài ghim");
    }
    const posts = postsCollection(api);
    const taxonomies = Object.entries(built(api).taxonomies).map(([key, terms]) => ({ key, terms }));
    const pages = api.getAll().filter((i) => (i.inputPath ?? "").replace(/^\.\//, "").startsWith("content/pages/"));
    const aliasMap = buildAliasMap({ posts, projects: projectsCollection(api), pages, taxonomies });
    const urls = new Set(posts.map((p) => normalizePath(p.url)));
    const items = Array.isArray(snapshot?.items) ? snapshot.items : [];
    const unmatched = items.filter((it) => {
      const path = normalizePath(it?.path);
      return !urls.has(aliasMap.get(path) ?? path);
    }).length;
    if (unmatched) console.warn(`[popular] ${unmatched} path trong snapshot không khớp bài nào (bỏ qua)`);
    return popularPosts(posts, snapshot, aliasMap, { max: 5 });
  });
  eleventyConfig.addFilter("redirectsFile", redirectsFile);

  eleventyConfig.addFilter("readableDate", readableDate);
  eleventyConfig.addFilter("isoDate", isoDate);
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPlugin(syntaxHighlight, { preAttributes: { tabindex: 0 } });
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "auto"],
    widths: [480, 800, 1200, "auto"],
    urlPath: "/img/",
    outputDir: imageCacheDir(SITE.key), // cache bền, copy sang _site/<site>/img ở eleventy.after
    svgShortCircuit: true,
    failOnError: false,
    sharpOptions: { animated: true, limitInputPixels: false },
    cacheOptions: { directory: ".cache", duration: "1w" },
    htmlOptions: {
      imgAttributes: { loading: "lazy", decoding: "async", sizes: "(min-width: 768px) 720px, 100vw" },
    },
  });
  eleventyConfig.addFilter("urlize", hugoUrlize);
  eleventyConfig.addFilter("metaDescription", (text) => metaDescription(text));
  eleventyConfig.addFilter("jsonLd", function () {
    const ctx = this.ctx ?? this.context?.ctx ?? {};
    return jsonLd(ctx.page, { ...ctx, metaDescription: pickDescription(ctx, ctx.content) }, site);
  });
  eleventyConfig.addFilter("hubJsonLd", hubJsonLd);
  eleventyConfig.addFilter("toc", (html, opts) => toc(html, opts));
  eleventyConfig.addFilter("readingTime", readingTime);
  eleventyConfig.addFilter("hoistedCss", hoistedCss);
  eleventyConfig.addFilter("withoutHoisted", withoutHoisted);
  eleventyConfig.addFilter("hasKatex", hasKatex);
  eleventyConfig.addFilter("featured", (post) => resolveFeatured(post));
  eleventyConfig.addFilter("images", (post) => resolveImages(post));
  eleventyConfig.addFilter("seriesPosts", seriesPosts);
  eleventyConfig.addFilter("prevNext", prevNext);
  eleventyConfig.addFilter("popularTerms", popularTerms);
  eleventyConfig.addFilter("termsOf", termsOf);
  eleventyConfig.addFilter("sidebarCategories", sidebarCategories);
  eleventyConfig.addFilter("seriesList", seriesList);
  eleventyConfig.addFilter("topTags", topTags);
  eleventyConfig.addFilter("relatedPosts", relatedPosts);
  eleventyConfig.addFilter("seriesProgress", seriesProgress);
  eleventyConfig.addFilter("imgSrc", (url) => imageSourceFor(url) ?? url);
  eleventyConfig.addFilter("excerpt", excerpt);
  eleventyConfig.addFilter("xmlEscape", xmlEscape);
  eleventyConfig.addFilter("head", (arr, n) => (Array.isArray(arr) ? arr.slice(0, n) : arr));

  eleventyConfig.on("eleventy.after", ({ results }) => {
    copyBundleAssets(results);
    copyCachedImages(results, { cacheDir: imageCacheDir(SITE.key), outDir: SITE.outDir });
  });

  eleventyConfig.setLibrary("md", createMarkdown());

  return {
    templateFormats: ["md", "njk", "11ty.js"],
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
    dir: {
      input: ".",
      output: SITE.outDir,
      includes: "src/_includes",
      data: "src/_data",
    },
  };
}
