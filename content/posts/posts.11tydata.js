import { readFileSync } from "node:fs";
import { rawDateOf } from "../../lib/front-matter.js";
import { postPermalink } from "../../lib/url/permalink.js";

const hidden = (data) => data.draft === true && !data.site.drafts;

export default {
  layout: "layouts/post.njk",
  lang: "en",
  eleventyComputed: {
    // Chuỗi date nguyên văn từ front matter thô: parser YAML đã đổi sang Date UTC (F3).
    rawDate: (data) => rawDateOf(readFileSync(data.page.inputPath, "utf8")),
    permalink: (data) =>
      hidden(data)
        ? false
        : postPermalink({
            rawDate: rawDateOf(readFileSync(data.page.inputPath, "utf8")),
            slug: data.slug,
            title: data.title,
          }),
    eleventyExcludeFromCollections: (data) => hidden(data),
  },
};
