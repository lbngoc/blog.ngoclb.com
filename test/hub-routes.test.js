import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HUB } from "../src/_data/sites.js";
import { legacy, aliases } from "../legacy-domain/functions/_rules.js";

const routes = JSON.parse(readFileSync("legacy-domain/public/_routes.json", "utf8"));
const inventory = JSON.parse(readFileSync("legacy/url-inventory.json", "utf8"));

test("_routes.json: include /*, exclude đúng tiền tố asset hub", () => {
  assert.equal(routes.version, 1);
  assert.deepEqual(routes.include, ["/*"]);
  assert.deepEqual(routes.exclude, [`${HUB.assetPrefix}*`]);
});

test("tiền tố asset hub không đụng URL inventory hay rule legacy/alias", () => {
  const urls = (Array.isArray(inventory) ? inventory : (inventory.urls ?? inventory.items ?? [])).map((u) => u.path ?? u.url ?? u);
  assert.ok(urls.length > 0, "inventory rỗng?");
  for (const u of urls) assert.ok(!String(u).startsWith(HUB.assetPrefix), u);
  for (const r of [...legacy, ...aliases]) assert.ok(!r.from.startsWith(HUB.assetPrefix), r.from);
});

test("_headers: /hub-assets/* immutable", () => {
  const h = readFileSync("legacy-domain/public/_headers", "utf8");
  const block = h.split(/\n(?=\S)/).find((b) => b.startsWith("/hub-assets/*"));
  assert.ok(block, "thiếu khối /hub-assets/*");
  assert.match(block, /Cache-Control: public, max-age=31536000, immutable/);
});
