// Hồ sơ tác giả. `ngoclb` đầy đủ; tác giả nguồn chỉ có tên hiển thị đúng như front matter (lấy từ inventory).
import { readFileSync, existsSync } from "node:fs";

import profile from "./profile.js";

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
    name: profile.name,
    url: "https://about.ngoclb.com/",
    bio: `${profile.tagline} ${profile.role}.`,
  };
  return authors;
}
