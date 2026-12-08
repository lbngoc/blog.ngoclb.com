// Hồ sơ tác giả. `ngoclb` đầy đủ; tác giả nguồn chỉ có tên hiển thị đúng như front matter (lấy từ inventory).
import { readFileSync, existsSync } from "node:fs";
import { splitFrontMatter } from "../../lib/front-matter.js";

const firstParagraph = () => {
  const f = "content/pages/about.md";
  if (!existsSync(f)) return "";
  const { body } = splitFrontMatter(readFileSync(f, "utf8"));
  return body.trim().split(/\n\s*\n/)[0].replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
};

export default function () {
  const authors = {};
  if (existsSync("legacy/url-inventory.json")) {
    for (const i of JSON.parse(readFileSync("legacy/url-inventory.json", "utf8"))) {
      if (i.kind === "term" && i.taxonomy === "authors" && i.name) {
        authors[i.path.split("/").filter(Boolean)[1]] = { name: i.name };
      }
    }
  }
  authors.ngoclb = {
    name: "Ngoc Luong",
    url: "https://luongbaongoc.com",
    bio: firstParagraph(),
  };
  return authors;
}
