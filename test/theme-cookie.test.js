import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { THEME_COOKIE } from "../lib/theme-cookie.js";

const FILES = ["src/_includes/partials/theme-script.njk", "src/assets/js/main.js", "src/sites/hub/hub.js"];

for (const f of FILES) {
  test(`cookie theme trong ${f} khớp THEME_COOKIE`, () => {
    const src = readFileSync(f, "utf8");
    assert.ok(src.includes("Path=/"), "Path=/");
    assert.ok(src.includes(`Max-Age=${THEME_COOKIE.maxAge}`) || /maxAge|31536000/.test(src), "Max-Age 1 năm");
    assert.ok(src.includes("SameSite=Lax"), "SameSite=Lax");
    assert.ok(src.includes(`Domain=${THEME_COOKIE.domain}`), "Domain=ngoclb.com");
    assert.ok(src.includes("theme=(light|dark)"), "regex đọc cookie");
    assert.ok(src.includes("ngoclb\\.com$"), "mẫu host ngoclb.com");
  });
}

test("THEME_COOKIE.attrs gồm đủ 3 thuộc tính", () => {
  for (const a of ["Path=/", "Max-Age=31536000", "SameSite=Lax"]) assert.ok(THEME_COOKIE.attrs.includes(a));
  assert.equal(new RegExp(THEME_COOKIE.hostPattern).test("blog.ngoclb.com"), true);
  assert.equal(new RegExp(THEME_COOKIE.hostPattern).test("ngoclb.com.evil.io"), false);
});
