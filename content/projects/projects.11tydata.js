import { projectPermalink } from "../../lib/url/permalink.js";

export default {
  layout: "layouts/project.njk",
  eleventyComputed: {
    permalink: (data) => projectPermalink({ slug: data.slug, title: data.title }),
  },
};
