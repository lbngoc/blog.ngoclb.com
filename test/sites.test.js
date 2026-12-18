import { test } from "node:test";
import assert from "node:assert/strict";
import { SITES, HUB, ALL_SITES, resolveSite } from "../src/_data/sites.js";
import profile from "../src/_data/profile.js";

test("resolveSite hợp lệ cho 3 key", () => {
  for (const key of ["blog", "work", "about"]) assert.equal(resolveSite(key).key, key);
});

test("resolveSite ném lỗi với thiếu / rỗng / sai", () => {
  for (const v of [undefined, "", "x", "constructor"]) {
    assert.throws(() => resolveSite(v), /SITE phải là một trong blog\|work\|about\|hub/);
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

test("SITES vẫn đúng 3 site; hub nằm riêng trong ALL_SITES", () => {
  assert.deepEqual(Object.keys(SITES), ["blog", "work", "about"]);
  assert.deepEqual(Object.keys(ALL_SITES), ["blog", "work", "about", "hub"]);
});

test("resolveSite('hub') trả HUB", () => {
  const hub = resolveSite("hub");
  assert.equal(hub, HUB);
  assert.equal(hub.origin, "https://ngoclb.com");
  assert.equal(hub.assetPrefix, "/hub-assets/");
  assert.equal(hub.indexing, true);
  assert.ok(hub.description.length <= 160 && /Fullstack Developer/.test(hub.description));
  assert.ok(!/freelanc/i.test(hub.description));
});

test("mỗi site nội dung có blurb ≤ 60 ký tự", () => {
  for (const s of Object.values(SITES)) {
    assert.ok(s.blurb && s.blurb.length <= 60, `${s.key}: ${s.blurb}`);
  }
});

test("menu của site.js (SITE=blog) không có hub", async () => {
  const { default: site } = await import("../src/_data/site.js");
  assert.ok(!site.menu.some((m) => m.url === "https://ngoclb.com/"));
  assert.equal(site.menu.length, 3);
});

test("hub: dòng lệnh + câu phụ hợp lệ, HUB.description chứa role + câu phụ (≤ 160, không freelancer)", () => {
  assert.match(profile.hub.command, /^[\x20-\x7e]{1,32}$/);
  assert.ok(profile.hub.line.length > 0 && profile.hub.line.length <= 80);
  assert.doesNotMatch(JSON.stringify([profile.hub, HUB.description]), /freelanc/i);
  assert.ok(HUB.description.length <= 160);
  assert.ok(HUB.description.includes(profile.role));
  assert.ok(HUB.description.includes(profile.hub.line));
});
