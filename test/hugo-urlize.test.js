import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { hugoUrlize } from "../lib/url/hugo-urlize.js";

test("hugoUrlize các ca bắt buộc", () => {
  assert.equal(hugoUrlize("DCorp Global Ltd."), "dcorp-global-ltd.");
  assert.equal(
    hugoUrlize("command-failed-node-pre-gyp-install---fallback-to-build"),
    "command-failed-node-pre-gyp-install-fallback-to-build",
  );
  assert.equal(hugoUrlize("Ionic Framework"), "ionic-framework");
  assert.equal(hugoUrlize("query_posts"), "query_posts");
  assert.equal(hugoUrlize("dev.to"), "dev.to");
  assert.equal(hugoUrlize("Luke Duncan"), "luke-duncan");
});

test("hugoUrlize giữ dấu tiếng Việt", () => {
  assert.equal(hugoUrlize("Lương Bảo Ngọc"), "lương-bảo-ngọc");
});

test("inventory: term slug khớp hugoUrlize(name)", () => {
  const f = new URL("../legacy/url-inventory.json", import.meta.url);
  if (!existsSync(f)) return;
  const inv = JSON.parse(readFileSync(f, "utf8"));
  const items = Array.isArray(inv) ? inv : inv.items;
  for (const it of items.filter((i) => i.kind === "term" && i.name)) {
    const slug = it.path.split("/").filter(Boolean).pop();
    assert.equal(hugoUrlize(it.name), slug, it.path);
  }
});
