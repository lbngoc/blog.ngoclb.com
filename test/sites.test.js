import { test } from "node:test";
import assert from "node:assert/strict";
import { SITES, resolveSite } from "../src/_data/sites.js";

test("resolveSite hợp lệ cho 3 key", () => {
  for (const key of ["blog", "work", "about"]) assert.equal(resolveSite(key).key, key);
});

test("resolveSite ném lỗi với thiếu / rỗng / sai", () => {
  for (const v of [undefined, "", "hub", "constructor"]) {
    assert.throws(() => resolveSite(v), /SITE phải là một trong blog\|work\|about/);
  }
});

test("origin không có / cuối", () => {
  for (const s of Object.values(SITES)) assert.ok(!s.origin.endsWith("/"), s.origin);
});

test("chỉ blog có feed; about không có bình luận", () => {
  assert.deepEqual(Object.values(SITES).filter((s) => s.feed).map((s) => s.key), ["blog"]);
  assert.equal(SITES.about.comments, false);
  assert.equal(SITES.work.comments && SITES.blog.comments, true);
});

test("outDir và taxonomy theo registry", () => {
  assert.equal(SITES.work.outDir, "_site/work");
  assert.deepEqual(SITES.work.taxonomies, ["technologies"]);
  assert.deepEqual(SITES.about.taxonomies, []);
});
