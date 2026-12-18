import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyHub } from "../lib/verify-hub.js";

const sites = {
  blog: { origin: "https://blog.ngoclb.com" },
  work: { origin: "https://work.ngoclb.com" },
  about: { origin: "https://about.ngoclb.com" },
};
const hub = { origin: "https://ngoclb.com" };
const profile = { email: "hi@ngoclb.com", social: [{ label: "GitHub", url: "https://github.com/x" }] };
const sameAs = ["https://github.com/x", ...Object.values(sites).map((s) => s.origin + "/")];

function build(over = {}) {
  const dir = mkdtempSync(join(tmpdir(), "vh-"));
  mkdirSync(join(dir, "hub-assets"));
  const ld = JSON.stringify({ "@graph": [{ "@type": "WebSite" }, { "@type": "Person", sameAs }] });
  const links = Object.values(sites).map((s) => `<a href="${s.origin}/">x</a>`).join("");
  const html =
    over.html ??
    `<!doctype html><title>T</title><meta name="description" content="d"><link rel="canonical" href="https://ngoclb.com/"><meta property="og:url" content="https://ngoclb.com/"><meta property="og:image" content="https://about.ngoclb.com/a.jpg"><script type="application/ld+json">${ld}</script><link rel="stylesheet" href="/hub-assets/hub.css"><main><h1>N</h1>${links}<a href="https://github.com/x">g</a><a href="mailto:hi@ngoclb.com">m</a></main>`;
  writeFileSync(join(dir, "index.html"), html);
  writeFileSync(join(dir, "robots.txt"), "User-agent: *\nAllow: /\nSitemap: https://ngoclb.com/sitemap.xml\n");
  writeFileSync(join(dir, "sitemap.xml"), "<urlset><url><loc>https://ngoclb.com/</loc></url></urlset>");
  writeFileSync(join(dir, "hub-assets/hub.css"), over.css ?? "a{color:red}");
  writeFileSync(join(dir, "hub-assets/hub.js"), "//");
  return dir;
}
const run = (dir, extra = {}) => verifyHub({ dir, hub, sites, profile, ...extra }).errors;

test("output hợp lệ ⇒ không lỗi", () => assert.deepEqual(run(build()), {}));

test("bắt từng vi phạm contract", () => {
  assert.ok(run(build({ html: "<h1>x</h1>" })).entries);
  assert.ok(run(build({ css: "a{background:url(https://cdn.x/y.png)}" })).external);
  assert.ok(run(build({ css: "/* alpine */" })).external);
  const d = build();
  writeFileSync(join(d, "stray.txt"), "x");
  assert.ok(run(d).owned);
  assert.ok(run(build(), { reserved: new Set(["/hub-assets/hub.css"]) }).collision);
  assert.ok(run(build({ html: build().length ? "<title>freelancer</title>" : "" })).branding);
  const d2 = build();
  writeFileSync(join(d2, "robots.txt"), "User-agent: *\nDisallow: /\n");
  assert.ok(run(d2).indexing);
});

test("ngoại lệ `/`, robots, sitemap không bị coi là trùng legacy", () => {
  assert.equal(run(build(), { reserved: new Set(["/", "/robots.txt", "/sitemap.xml", "/index.html"]) }).collision, undefined);
});
