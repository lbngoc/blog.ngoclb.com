import { readFileSync, existsSync } from "node:fs";
import { buildRedirects } from "./redirects.js";
import site from "../src/_data/site.js";
import { parseLegacy } from "../src/_data/legacyRedirects.js";
import { buildMoves, movesInput } from "./sites/moves.js";

const SECTIONS = [
  ...["/post/", "/posts/", "/articles/", "/blog/", "/showcase/", "/showcases/", "/docs/"].map((from) => ({ from, to: "/" })),
  { from: "/page/1/", to: "/" },
  { from: "/page/1", to: "/" },
];
const FEEDS = [
  { from: "/:section/index.xml", to: "/index.xml" },
  { from: "/:tax/:term/index.xml", to: "/index.xml" },
];

const dirOf = (url) => url.replace(/[^/]*\/?$/, "");
const resolveRelative = (alias, pageUrl) => (alias.startsWith("/") ? alias : `${dirOf(pageUrl)}${alias}`.replace(/\/*$/, "/"));

export function collectAliases({ posts = [], pages = [], taxonomies = [] }) {
  const out = [];
  // Project không còn url trên blog: alias của chúng nằm trong moves (lib/sites/moves.js).
  for (const item of [...posts, ...pages]) {
    if (item.data.draft === true) continue;
    for (const a of [].concat(item.data.aliases ?? [])) out.push({ from: resolveRelative(a, item.url), to: item.url });
  }
  for (const tax of taxonomies) for (const term of tax.terms) for (const a of term.aliases) out.push({ from: a, to: term.url });
  return out;
}

// Alias đã đóng băng trong inventory (bản live cũ) mà content không còn khai báo.
function inventoryAliases(path = "legacy/url-inventory.json") {
  if (!existsSync(path)) return [];
  return JSON.parse(readFileSync(path, "utf8"))
    .filter((i) => i.kind === "alias" && i.target)
    .map((i) => ({ from: i.path, to: i.target }));
}

export function redirectsFile(collections) {
  // Work / about không có rule nội bộ: mọi URL cũ đã chuyển được blog + legacy-domain redirect thẳng tới đích cuối.
  if (site.key !== "blog") return "";
  const all = collections.all.filter((i) => typeof i.url === "string");
  const pageUrls = new Set(all.map((i) => i.url));
  // Trang sinh bằng pagination chỉ có trang đầu trong collections.all — bổ sung phần còn lại.
  for (const tax of collections.taxonomies ?? []) {
    pageUrls.add(tax.url);
    for (const term of tax.terms) pageUrls.add(term.url);
  }
  for (const term of collections.terms ?? []) pageUrls.add(term.url);
  const pageCount = Math.ceil((collections.posts ?? []).length / site.postsPerPage);
  for (let n = 2; n <= pageCount; n++) pageUrls.add(`/page/${n}/`);
  pageUrls.add("/index.xml");
  pageUrls.add("/sitemap.xml");
  const byGlob = (prefix) => all.filter((i) => i.inputPath.replace(/^\.\//, "").startsWith(prefix));
  const aliases = collectAliases({
    posts: collections.posts ?? [],
    pages: byGlob("content/pages/"), // trang about đã sang site about; còn lại (nếu có) giữ alias
    taxonomies: collections.taxonomies ?? [],
  });
  const have = new Set(aliases.map((a) => a.from.replace(/\/$/, "")));
  for (const a of inventoryAliases()) if (!have.has(a.from.replace(/\/$/, ""))) aliases.push(a);

  const { lines, stats } = buildRedirects({
    legacy: parseLegacy(),
    pages: pageUrls,
    moves: buildMoves(movesInput(collections.projects ?? [])),
    aliases,
    sections: SECTIONS,
    feeds: FEEDS,
  });
  return `${lines.join("\n")}\n`;
}
