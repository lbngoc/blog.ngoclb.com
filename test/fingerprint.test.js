import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assetHasher, fingerprintHtml, fingerprintCss, hashContent } from "../lib/fingerprint.js";

const hashes = { "/assets/main.css": "aaaa111111", "/assets/js/main.js": "bbbb222222" };
const hashOf = (p) => hashes[p] ?? null;

test("gắn ?v= cho href/src trỏ /assets/ có file", () => {
  const html = '<link rel="stylesheet" href="/assets/main.css"><script defer src="/assets/js/main.js"></script>';
  assert.equal(
    fingerprintHtml(html, hashOf),
    '<link rel="stylesheet" href="/assets/main.css?v=aaaa111111"><script defer src="/assets/js/main.js?v=bbbb222222"></script>',
  );
});

test("cập nhật ?v= cũ, chạy lại không đổi kết quả", () => {
  const once = fingerprintHtml('<link href="/assets/main.css?v=old">', hashOf);
  assert.equal(once, '<link href="/assets/main.css?v=aaaa111111">');
  assert.equal(fingerprintHtml(once, hashOf), once);
});

test("giữ nguyên tham chiếu không có file, ngoài /assets/, hoặc nằm trong text", () => {
  const html =
    '<img src="/img/x.avif"><script src="/assets/missing.js"></script><code>href=&quot;/assets/main.css&quot;</code>';
  assert.equal(fingerprintHtml(html, hashOf), html);
});

test("assetHasher băm theo nội dung file trong thư mục site", () => {
  const dir = mkdtempSync(join(tmpdir(), "fp-"));
  mkdirSync(join(dir, "assets/js"), { recursive: true });
  writeFileSync(join(dir, "assets/js/main.js"), "console.log(1)");
  const h = assetHasher(dir);
  assert.equal(h("/assets/js/main.js"), hashContent("console.log(1)"));
  assert.match(h("/assets/js/main.js"), /^[0-9a-f]{10}$/);
  assert.equal(h("/assets/nope.js"), null);
});

test("tiền tố tuỳ chọn /hub-assets/ gắn ?v=, không đụng /assets/", () => {
  const hh = (p) => (p === "/hub-assets/hub.css" ? "cccc333333" : null);
  const html = '<link rel="stylesheet" href="/hub-assets/hub.css"><script src="/assets/js/main.js"></script>';
  assert.equal(
    fingerprintHtml(html, hh, "/hub-assets/"),
    '<link rel="stylesheet" href="/hub-assets/hub.css?v=cccc333333"><script src="/assets/js/main.js"></script>',
  );
});

test("fingerprintCss gắn ?v= cho url() trỏ prefix có file, idempotent, giữ url ngoài/không có file", () => {
  const h = (p) => (p === "/hub-assets/jbm-700.woff2" ? "cccc333333" : null);
  const css = '@font-face{src:url(/hub-assets/jbm-700.woff2) format("woff2")}a{background:url("/hub-assets/nope.png")}';
  const once = fingerprintCss(css, h, "/hub-assets/");
  assert.match(once, /url\(\/hub-assets\/jbm-700\.woff2\?v=cccc333333\) format/);
  assert.match(once, /url\("\/hub-assets\/nope\.png"\)/);
  assert.equal(fingerprintCss(once, h, "/hub-assets/"), once);
});
