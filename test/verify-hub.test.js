import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyHub } from "../lib/verify-hub.js";

const sites = {
  blog: { origin: "https://blog.ngoclb.com" },
  work: { origin: "https://work.ngoclb.com" },
  about: { origin: "https://about.ngoclb.com" },
};
const hub = { origin: "https://ngoclb.com" };
const profile = { email: "hi@ngoclb.com", hub: { command: "vibe-coder --fullstack", line: "Mostly remote." }, social: [{ label: "GitHub", url: "https://github.com/x" }] };
const sameAs = ["https://github.com/x", ...Object.values(sites).map((s) => s.origin + "/")];

function build(over = {}) {
  const dir = mkdtempSync(join(tmpdir(), "vh-"));
  mkdirSync(join(dir, "hub-assets"));
  const ld = JSON.stringify({ "@graph": [{ "@type": "WebSite" }, { "@type": "Person", sameAs }] });
  const links = Object.values(sites).map((s) => `<a href="${s.origin}/">x</a>`).join("");
  const html =
    over.html ??
    `<!doctype html><title>N — vibe-coder --fullstack · ngoclb</title><meta name="description" content="d"><link rel="canonical" href="https://ngoclb.com/"><meta property="og:url" content="https://ngoclb.com/"><meta property="og:image" content="https://about.ngoclb.com/a.jpg"><script type="application/ld+json">${ld}</script><link rel="stylesheet" href="/hub-assets/hub.css"><main><h1>N</h1><p><span aria-hidden="true">&gt; </span><span>vibe-coder --fullstack</span></p><p>Mostly remote.</p>${links}<a href="https://github.com/x">g</a><a href="mailto:hi@ngoclb.com">m</a></main>`;
  writeFileSync(join(dir, "index.html"), html);
  writeFileSync(join(dir, "robots.txt"), "User-agent: *\nAllow: /\nSitemap: https://ngoclb.com/sitemap.xml\n");
  writeFileSync(join(dir, "sitemap.xml"), "<urlset><url><loc>https://ngoclb.com/</loc></url></urlset>");
  writeFileSync(join(dir, "hub-assets/hub.css"), over.css ?? "a{color:red}");
  writeFileSync(join(dir, "hub-assets/hub.js"), "//");
  writeFileSync(join(dir, "hub-assets/jbm-700.woff2"), Buffer.alloc(over.fontBytes ?? 5000, 1));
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

test("hub.command/hub.line phải có trong HTML tĩnh", () => {
  const noCmd = build({ html: "<main><h1>N</h1><p>Mostly remote.</p></main>" });
  assert.ok(run(noCmd).static?.some((m) => /command/.test(m)));
  const noLine = build({ html: "<main><h1>N</h1><p>vibe-coder --fullstack</p></main>" });
  assert.ok(run(noLine).static?.some((m) => /line/.test(m)));
});

test("<title> phải chứa profile.hub.command", () => {
  const d = build();
  const bad = readFileSync(join(d, "index.html"), "utf8").replace(/<title>[^<]*<\/title>/, "<title>Ngoc Luong, Fullstack Developer</title>");
  assert.ok(run(build({ html: bad })).seo?.some((m) => /hub\.command/.test(m)));
  assert.equal(run(build()).seo, undefined);
});

test("font vượt 16 KB ⇒ lỗi budget; font ≤ 16 KB thì không", () => {
  assert.ok(run(build({ fontBytes: 17 * 1024 })).budget?.some((m) => /jbm-700\.woff2/.test(m)));
  assert.equal(run(build({ fontBytes: 16 * 1024 })).budget, undefined);
});

test("url() font trong CSS và preload phải trỏ tới file có thật", () => {
  assert.ok(run(build({ css: "@font-face{src:url(/hub-assets/missing.woff2)}" })).assets);
  assert.equal(run(build({ css: "@font-face{src:url(/hub-assets/jbm-700.woff2?v=abc)}" })).assets, undefined);
});

test("ngoại lệ `/`, robots, sitemap không bị coi là trùng legacy", () => {
  assert.equal(run(build(), { reserved: new Set(["/", "/robots.txt", "/sitemap.xml", "/index.html"]) }).collision, undefined);
});
