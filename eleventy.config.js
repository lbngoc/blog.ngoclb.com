import { postsCollection } from "./lib/collections/posts.js";
import { projectsCollection } from "./lib/collections/projects.js";
import { readableDate, isoDate } from "./lib/filters/date.js";
import { buildTaxonomies } from "./lib/collections/taxonomies.js";
import { parseLegacy } from "./src/_data/legacyRedirects.js";
import { redirectsFile } from "./lib/redirects-build.js";
import termData from "./src/_data/termData.js";
import { copyBundleAssets } from "./lib/bundle-assets.js";
import pluginRss from "@11ty/eleventy-plugin-rss";
import { excerpt } from "./lib/filters/excerpt.js";
import { xmlEscape } from "./lib/filters/xml.js";
import { createMarkdown } from "./lib/markdown/index.js";

export default function (eleventyConfig) {
  eleventyConfig.ignores.add("specs/**");
  eleventyConfig.ignores.add("scripts/**");
  eleventyConfig.ignores.add("lib/**");
  eleventyConfig.ignores.add("test/**");
  eleventyConfig.ignores.add("legacy/**");
  eleventyConfig.ignores.add("legacy-domain/**");
  eleventyConfig.ignores.add("content/images/**");
  eleventyConfig.ignores.add("content/static/**");
  eleventyConfig.ignores.add("node_modules/**");
  eleventyConfig.ignores.add("README.md");
  eleventyConfig.ignores.add("CLAUDE.md");
  eleventyConfig.ignores.add(".specify/**");
  eleventyConfig.ignores.add(".claude/**");
  eleventyConfig.ignores.add(".memsearch/**");

  eleventyConfig.addWatchTarget("src/assets/");
  eleventyConfig.addPassthroughCopy({ "src/assets/js": "assets/js" });
  eleventyConfig.addPassthroughCopy({
    "node_modules/alpinejs/dist/cdn.min.js": "assets/js/alpine.min.js",
  });

  eleventyConfig.addPassthroughCopy({ "content/static": "/" });
  eleventyConfig.addPassthroughCopy({ "content/images": "/images" });

  eleventyConfig.addCollection("posts", postsCollection);
  eleventyConfig.addCollection("projects", projectsCollection);

  const taxonomyTitles = { categories: "Categories", tags: "Tags", series: "Series", technologies: "Technologies", authors: "Authors" };
  const built = (api) => buildTaxonomies(postsCollection(api), projectsCollection(api), termData(), parseLegacy());
  eleventyConfig.addCollection("taxonomies", (api) =>
    Object.entries(built(api).taxonomies).map(([key, terms]) => ({ key, title: taxonomyTitles[key], url: `/${key}/`, terms })),
  );
  eleventyConfig.addCollection("terms", (api) => built(api).flatTerms);
  eleventyConfig.addFilter("redirectsFile", redirectsFile);

  eleventyConfig.addFilter("readableDate", readableDate);
  eleventyConfig.addFilter("isoDate", isoDate);
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addFilter("excerpt", excerpt);
  eleventyConfig.addFilter("xmlEscape", xmlEscape);
  eleventyConfig.addFilter("head", (arr, n) => (Array.isArray(arr) ? arr.slice(0, n) : arr));

  eleventyConfig.on("eleventy.after", ({ results }) => copyBundleAssets(results));

  eleventyConfig.setLibrary("md", createMarkdown());

  return {
    templateFormats: ["md", "njk", "11ty.js"],
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
    dir: {
      input: ".",
      output: "_site",
      includes: "src/_includes",
      data: "src/_data",
    },
  };
}
