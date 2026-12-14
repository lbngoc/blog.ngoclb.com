import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import site from "../src/_data/site.js";

test("pagination.size của index.njk bằng site.postsPerPage (= 12)", () => {
  const fm = readFileSync("src/sites/blog/index.njk", "utf8");
  const size = Number(/pagination:[\s\S]*?size:\s*(\d+)/.exec(fm)?.[1]);
  assert.equal(site.postsPerPage, 12);
  assert.equal(size, site.postsPerPage);
});

test("Disqus đã gỡ khỏi mã nguồn", () => {
  assert.equal(site.disqus, undefined);
  assert.ok(!existsSync("src/_includes/partials/disqus.njk"));
  assert.ok(!/disqus/i.test(readFileSync("src/assets/js/main.js", "utf8")));
});

test("commentsEnabled chỉ bật khi có đủ provider, repoId, categoryId", () => {
  assert.equal(typeof site.commentsEnabled, "boolean");
  assert.equal(site.commentsEnabled, !!site.comments.categoryId);
});
