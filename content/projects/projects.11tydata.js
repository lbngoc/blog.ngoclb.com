import { projectPermalink } from "../../lib/url/permalink.js";
import { validateFile } from "../../lib/validate-front-matter.js";

export default {
  layout: "layouts/project.njk",
  eleventyComputed: {
    permalink: (data) => {
      validateFile(data.page.inputPath, "project");
      return projectPermalink({ slug: data.slug, title: data.title });
    },
  },
};
