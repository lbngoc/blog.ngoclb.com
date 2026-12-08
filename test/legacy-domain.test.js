import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "../legacy-domain/lib/resolve.js";
import { parseLegacy } from "../src/_data/legacyRedirects.js";

const legacy = parseLegacy();
const aliases = [
  { from: "/contact", to: "/about/" },
  { from: "/post", to: "/" },
  { from: "/page/1", to: "/" },
  { from: "/:section/index.xml", to: "/index.xml" },
  { from: "/:tax/:term/index.xml", to: "/index.xml" },
];
const r = (u) => resolve(u, { legacy, aliases });
const BLOG = "https://blog.ngoclb.com";

test("affiliate → 302 thẳng đối tác", () => {
  assert.deepEqual(r("/vultr-vps"), { status: 302, location: "https://www.vultr.com/?ref=6922713-3B" });
});

test("splat thay :splat, query gốc nối thêm bằng &", () => {
  assert.deepEqual(r("/namesilo/domain/search?x=1"), {
    status: 302,
    location: "https://www.namesilo.com/domain/search?rid=fbba864gf&x=1",
  });
});

test("envato/* giữ nguyên đường dẫn đối tác", () => {
  assert.deepEqual(r("/envato/codecanyon.net/item/1"), {
    status: 302,
    location: "https://1.envato.market/c/5012974/275988/4415?u=https://codecanyon.net/item/1",
  });
});

test("URL bài giữ path + query → 301 blog", () => {
  assert.deepEqual(r("/2022/07/fish-shell-abbr/?a=1"), { status: 301, location: `${BLOG}/2022/07/fish-shell-abbr/?a=1` });
});

test("trang chủ → 301 blog", () => {
  assert.deepEqual(r("/"), { status: 301, location: `${BLOG}/` });
});

test("alias đi thẳng URL chuẩn (1 bước)", () => {
  assert.deepEqual(r("/contact/"), { status: 301, location: `${BLOG}/about/` });
  assert.deepEqual(r("/contact"), { status: 301, location: `${BLOG}/about/` });
});

test("rule legacy nội bộ → 301 blog", () => {
  assert.deepEqual(r("/sitemap_index.xml"), { status: 301, location: `${BLOG}/sitemap.xml` });
});

test("path không đuôi file, không `/` cuối ⇒ thêm `/` (1 bước)", () => {
  assert.deepEqual(r("/2016/11/flexbox-cheat-sheet"), { status: 301, location: `${BLOG}/2016/11/flexbox-cheat-sheet/` });
  assert.deepEqual(r("/2016/11/flexbox-cheat-sheet?a=1"), { status: 301, location: `${BLOG}/2016/11/flexbox-cheat-sheet/?a=1` });
});

test("file có đuôi giữ nguyên", () => {
  assert.deepEqual(r("/ads.txt"), { status: 301, location: `${BLOG}/ads.txt` });
});

test("feed placeholder ⇒ 301 thẳng /index.xml", () => {
  assert.deepEqual(r("/tags/css/index.xml"), { status: 301, location: `${BLOG}/index.xml` });
  assert.deepEqual(r("/posts/index.xml"), { status: 301, location: `${BLOG}/index.xml` });
});

test("/page/1 ⇒ /", () => {
  assert.deepEqual(r("/page/1"), { status: 301, location: `${BLOG}/` });
});
