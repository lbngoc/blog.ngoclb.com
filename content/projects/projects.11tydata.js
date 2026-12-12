import { projectPermalink, legacyProjectPath } from "../../lib/url/permalink.js";
import { validateFile } from "../../lib/validate-front-matter.js";
import SITES, { currentSite } from "../../src/_data/sites.js";

// Project chỉ render trên work (`/<slug>/`); blog/about vẫn đọc dữ liệu (Recent work, link kinh nghiệm) nhưng `permalink: false`.
export default {
  layout: "layouts/project.njk",
  eleventyComputed: {
    permalink: (data) => {
      validateFile(data.page.inputPath, "project");
      return currentSite().key === "work" ? projectPermalink({ slug: data.slug, title: data.title }) : false;
    },
    legacyPath: (data) => legacyProjectPath({ slug: data.slug, title: data.title }),
    workUrl: (data) => SITES.work.origin + projectPermalink({ slug: data.slug, title: data.title }),
    commentTerm: (data) => legacyProjectPath({ slug: data.slug, title: data.title }),
  },
};
