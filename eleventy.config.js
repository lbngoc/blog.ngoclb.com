import { postsCollection } from "./lib/collections/posts.js";
import { projectsCollection } from "./lib/collections/projects.js";
import { readableDate, isoDate } from "./lib/filters/date.js";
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

  eleventyConfig.addFilter("readableDate", readableDate);
  eleventyConfig.addFilter("isoDate", isoDate);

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
