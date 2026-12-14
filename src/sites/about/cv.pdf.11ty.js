import { readFileSync } from "node:fs";
import profile from "../../_data/profile.js";
import { buildCv } from "../../../lib/cv/build-cv.js";
import { splitFrontMatter } from "../../../lib/front-matter.js";

// /cv.pdf — sinh từ profile + phần giới thiệu của content/about/index.md (cùng nguồn với trang).
export default class {
  data() {
    return { permalink: "/cv.pdf", eleventyExcludeFromCollections: true };
  }
  async render() {
    const { body } = splitFrontMatter(readFileSync("content/about/index.md", "utf8"));
    return buildCv(profile, body);
  }
}
