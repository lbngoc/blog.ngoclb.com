import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRedirects } from "../lib/redirects.js";

const legacy = [
  { from: "/sitemap_index.xml", to: "/sitemap.xml", status: 301, external: false, raw: "/sitemap_index.xml /sitemap.xml 301" },
  { from: "/vultr-vps", to: "https://www.vultr.com/?ref=1", status: 302, external: true, raw: "/vultr-vps https://www.vultr.com/?ref=1" },
];
const pages = new Set(["/", "/about/", "/portfolio/", "/sitemap.xml", "/index.xml", "/2016/11/x/"]);
const base = () => ({
  legacy,
  pages,
  aliases: [{ from: "/contact/", to: "/about/" }, { from: "/2016/11/old", to: "/2016/11/x/" }],
  sections: [{ from: "/post/", to: "/" }, { from: "/projects/", to: "/portfolio/" }],
  feeds: [{ from: "/:section/index.xml", to: "/index.xml" }],
});

test("thứ tự 4 nhóm: legacy → alias → section → feed", () => {
  const { lines } = buildRedirects(base());
  const idx = (s) => lines.findIndex((l) => l.startsWith(s));
  assert.ok(idx("/sitemap_index.xml") < idx("/contact/"));
  assert.ok(idx("/contact/") < idx("/post/"));
  assert.ok(idx("/post/") < idx("/:section/index.xml"));
});

test("alias sinh cả biến thể có và không có / cuối", () => {
  const { lines } = buildRedirects(base());
  assert.ok(lines.includes("/contact /about/ 301"));
  assert.ok(lines.includes("/contact/ /about/ 301"));
  assert.ok(lines.includes("/2016/11/old /2016/11/x/ 301"));
});

test("legacy in nguyên văn", () => {
  const { lines } = buildRedirects(base());
  assert.ok(lines.includes("/vultr-vps https://www.vultr.com/?ref=1"));
});

test("from trùng ⇒ throw", () => {
  const b = base();
  b.aliases.push({ from: "/contact/", to: "/about/" });
  assert.throws(() => buildRedirects(b), /duplicate|trùng/i);
});

test("đích nội bộ không tồn tại ⇒ throw", () => {
  const b = base();
  b.aliases.push({ from: "/zzz/", to: "/not-a-page/" });
  assert.throws(() => buildRedirects(b), /not-a-page/);
});

test("from trùng một trang 200 ⇒ throw", () => {
  const b = base();
  b.aliases.push({ from: "/about/", to: "/portfolio/" });
  assert.throws(() => buildRedirects(b), /\/about\//);
});

test("alias trỏ vào from của rule legacy thì đi thẳng tới đích cuối (không chain)", () => {
  const b = base();
  b.legacy = [...legacy, { from: "/categories/devtools", to: "/tags/devtools", status: 301, external: false, raw: "/categories/devtools /tags/devtools 301" }];
  b.pages = new Set([...pages, "/tags/devtools/"]);
  b.aliases.push({ from: "/categories/developer-tools/", to: "/categories/devtools/" });
  const { lines } = buildRedirects(b);
  assert.ok(lines.includes("/categories/developer-tools/ /tags/devtools/ 301"));
});

test("đếm static/dynamic và giới hạn", () => {
  const { stats } = buildRedirects(base());
  assert.equal(stats.dynamic, 1);
  assert.ok(stats.static >= 7);
  const b = base();
  for (let i = 0; i < 2000; i++) b.aliases.push({ from: `/a${i}/`, to: "/about/" });
  assert.throws(() => buildRedirects(b), /2000|static/i);
  const c = base();
  for (let i = 0; i < 100; i++) c.feeds.push({ from: `/:a${i}/x.xml`, to: "/index.xml" });
  assert.throws(() => buildRedirects(c), /100|dynamic/i);
});

test("section có cả biến thể không `/` cuối", () => {
  const { lines } = buildRedirects(base());
  assert.ok(lines.includes("/post / 301"));
  assert.ok(lines.includes("/projects /portfolio/ 301"));
});
