import { readRawDate } from "../../lib/url/raw-date.js";
import { postPermalink } from "../../lib/url/permalink.js";
import { validateFile } from "../../lib/validate-front-matter.js";

const hidden = (data) => data.draft === true && !data.site.drafts;

export default {
  layout: "layouts/post.njk",
  lang: "en",
  eleventyComputed: {
    // Chuỗi date nguyên văn từ front matter thô: parser YAML đã đổi sang Date UTC (F3).
    rawDate: (data) => {
      validateFile(data.page.inputPath, "post"); // sai schema ⇒ build lỗi kèm tên file
      return readRawDate(data.page.inputPath);
    },
    permalink: (data) =>
      hidden(data)
        ? false
        : postPermalink({ rawDate: readRawDate(data.page.inputPath), slug: data.slug, title: data.title }),
    eleventyExcludeFromCollections: (data) => hidden(data),
  },
};
