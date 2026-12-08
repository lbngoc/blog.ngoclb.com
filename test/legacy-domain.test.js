import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "../legacy-domain/lib/resolve.js";
import { parseLegacy } from "../src/_data/legacyRedirects.js";

const legacy = parseLegacy();
const aliases = [
  { from: "/contact", to: "/about/" },
  { from: "/post", to: "/" },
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
