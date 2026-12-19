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

// ---- Spec 006 (build-contract §2): url() của /assets/ + thứ tự CSS → HTML ----
import { fingerprintSite } from "../lib/fingerprint.js";
import { readFileSync } from "node:fs";

test("fingerprintCss với tiền tố mặc định /assets/: 3 kiểu ngoặc, giữ url ngoài /assets/ và data:, idempotent", () => {
  const h = (p) => (p === "/assets/fonts/x.woff2" ? "dddd444444" : null);
  const css =
    "a{src:url(/assets/fonts/x.woff2)}b{src:url(\"/assets/fonts/x.woff2\")}c{src:url('/assets/fonts/x.woff2')}" +
    "d{background:url(/img/y.png)}e{background:url(data:image/png;base64,AAAA)}";
  const once = fingerprintCss(css, h);
  assert.match(once, /a\{src:url\(\/assets\/fonts\/x\.woff2\?v=dddd444444\)\}/);
  assert.match(once, /b\{src:url\("\/assets\/fonts\/x\.woff2\?v=dddd444444"\)\}/);
  assert.match(once, /c\{src:url\('\/assets\/fonts\/x\.woff2\?v=dddd444444'\)\}/);
  assert.match(once, /url\(\/img\/y\.png\)/);
  assert.match(once, /url\(data:image\/png;base64,AAAA\)/);
  assert.equal(fingerprintCss(once, h), once);
});

for (const [prefix, cssName] of [["/assets/", "main.css"], ["/hub-assets/", "hub.css"]]) {
  const dirName = prefix.replaceAll("/", "");
  const setup = (fontBytes) => {
    const dir = mkdtempSync(join(tmpdir(), "fps-"));
    mkdirSync(join(dir, dirName, "fonts"), { recursive: true });
    writeFileSync(join(dir, dirName, "fonts/x.woff2"), fontBytes);
    writeFileSync(join(dir, dirName, cssName), `@font-face{src:url(${prefix}fonts/x.woff2) format("woff2")}`);
    writeFileSync(join(dir, "index.html"), `<link rel="stylesheet" href="${prefix}${cssName}">`);
    return dir;
  };
  const read = (dir, rel) => readFileSync(join(dir, rel), "utf8");
  const cssHash = (dir) => hashContent(readFileSync(join(dir, dirName, cssName)));

  test(`fingerprintSite(${prefix}): CSS viết lại trước, ?v= của CSS trong HTML = hash CSS SAU khi viết lại`, () => {
    const dir = setup("font-v1");
    fingerprintSite(dir, prefix);
    const css = read(dir, `${dirName}/${cssName}`);
    assert.match(css, new RegExp(`url\\(${prefix}fonts/x\\.woff2\\?v=${hashContent("font-v1")}\\)`));
    assert.match(read(dir, "index.html"), new RegExp(`href="${prefix}${cssName}\\?v=${cssHash(dir)}"`));
  });

  test(`fingerprintSite(${prefix}): đổi byte font ⇒ ?v= font trong CSS lẫn ?v= CSS trong HTML đổi`, () => {
    const a = setup("font-v1");
    const b = setup("font-v2");
    fingerprintSite(a, prefix);
    fingerprintSite(b, prefix);
    assert.notEqual(read(a, `${dirName}/${cssName}`), read(b, `${dirName}/${cssName}`));
    assert.notEqual(read(a, "index.html"), read(b, "index.html"));
  });

  test(`fingerprintSite(${prefix}): chạy 2 lần không đổi gì`, () => {
    const dir = setup("font-v1");
    fingerprintSite(dir, prefix);
    const snap = [read(dir, `${dirName}/${cssName}`), read(dir, "index.html")];
    const second = fingerprintSite(dir, prefix);
    assert.deepEqual([read(dir, `${dirName}/${cssName}`), read(dir, "index.html")], snap);
    assert.equal(second.changed, 0);
  });
}
