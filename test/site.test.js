import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import site from "../src/_data/site.js";

test("pagination.size của index.njk bằng site.postsPerPage", () => {
  const fm = readFileSync("src/pages/index.njk", "utf8");
  const size = Number(/pagination:[\s\S]*?size:\s*(\d+)/.exec(fm)?.[1]);
  assert.equal(size, site.postsPerPage);
});
