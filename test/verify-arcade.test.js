import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyArcade, BASE, FONT_MAX, CSS_DELTA_MAX } from "../lib/verify-arcade.js";

const FONT = "/assets/fonts/jbm-700.woff2?v=abc1234567";
const CSS_OK =
  '@font-face{font-family:"JetBrains Mono";font-style:normal;font-weight:700;font-display:optional;src:url(' + FONT + ') format("woff2")}' +
  ".arc-caret{animation:logo-blink 1s steps(1,end) 1.4s 4}.logo-cursor{animation:logo-blink 1s steps(1,end) 4}" +
  "@media (prefers-reduced-motion:reduce){*,:before,:after{animation:none!important;transition:none!important}}" +
  "@media (forced-colors:active){.arc-card,.arc-btn{box-shadow:none}}";
const page = (url = "/x/", { head, body = '<body class="min-h-screen arc-blog">', main = "<main><p>hi</p></main>" } = {}) => ({
  url,
  html: `<!doctype html><html><head>${head ?? `<link rel="preload" href="${FONT}" as="font" type="font/woff2" crossorigin="">`}</head>${body}${main}</body></html>`,
});
const input = (over = {}) => ({
  site: "blog",
  css: CSS_OK,
  cssGzip: BASE.blog + 100,
  fontSize: 4720,
  pages: [page()],
  ...over,
});
const errs = (over) => verifyArcade(input(over)).errors;

test("đầu vào hợp lệ ⇒ không lỗi; có số đo", () => {
  const r = verifyArcade(input());
  assert.deepEqual(r.errors, []);
  assert.equal(r.info.cssGzip, BASE.blog + 100);
  assert.equal(r.info.fontSize, 4720);
});

test("(1) thiếu @font-face JetBrains Mono ⇒ lỗi", () => {
  assert.ok(errs({ css: CSS_OK.replace("JetBrains Mono", "Other") }).some((e) => /@font-face/.test(e)));
});
test("(1) font-display khác optional ⇒ lỗi", () => {
  assert.ok(errs({ css: CSS_OK.replace("font-display:optional", "font-display:swap") }).some((e) => /font-display/.test(e)));
});
test("(1) font > 16 384 B hoặc thiếu file ⇒ lỗi; đúng 16 384 ⇒ ok", () => {
  assert.ok(errs({ fontSize: FONT_MAX + 1 }).some((e) => /font/.test(e)));
  assert.ok(errs({ fontSize: null }).some((e) => /font/.test(e)));
  assert.deepEqual(errs({ fontSize: FONT_MAX }), []);
});

test("(2) trang thiếu preload font ⇒ lỗi", () => {
  const e = errs({ pages: [page("/a/", { head: "" })] });
  assert.ok(e.some((m) => m.includes("/a/") && /preload/.test(m)));
});
test("(2) preload thiếu crossorigin hoặc sai as ⇒ lỗi", () => {
  const nocors = `<link rel="preload" href="${FONT}" as="font" type="font/woff2">`;
  assert.ok(errs({ pages: [page("/a/", { head: nocors })] }).some((m) => /preload/.test(m)));
});
test("(2) ?v= của preload ≠ url() trong CSS ⇒ lỗi", () => {
  const stale = '<link rel="preload" href="/assets/fonts/jbm-700.woff2?v=zzzzzzzzzz" as="font" type="font/woff2" crossorigin="">';
  const e = errs({ pages: [page("/a/", { head: stale })] });
  assert.ok(e.some((m) => m.includes("/a/") && /\?v=/.test(m)));
});

test("(5) thiếu khối reduced-motion tắt animation ⇒ lỗi", () => {
  const css = CSS_OK.replace(/@media \(prefers-reduced-motion:reduce\)\{.*?\}\}/, "");
  assert.ok(errs({ css }).some((e) => /reduced-motion/.test(e)));
});
test("(5) thiếu khối forced-colors bỏ box-shadow ⇒ lỗi", () => {
  const css = CSS_OK.replace("@media (forced-colors:active){.arc-card,.arc-btn{box-shadow:none}}", "@media (forced-colors:active){.a{color:red}}");
  assert.ok(errs({ css }).some((e) => /forced-colors/.test(e)));
});
test("(5) animation infinite hoặc lặp > 4 ⇒ lỗi; lặp 4 hoặc không ghi ⇒ ok", () => {
  assert.ok(errs({ css: CSS_OK + ".x{animation:spin 1s linear infinite}" }).some((e) => /animation/.test(e)));
  assert.ok(errs({ css: CSS_OK + ".x{animation:a 1s steps(2) 5}" }).some((e) => /animation/.test(e)));
  assert.ok(errs({ css: CSS_OK + ".x{animation-iteration-count:infinite}" }).some((e) => /animation/.test(e)));
  assert.deepEqual(errs({ css: CSS_OK + ".x{animation:a 1s steps(2) 4}.y{animation:b .5s ease}.z{animation:none}" }), []);
});
test("(5) animation vô hạn của .arc-caret / .logo-cursor bị bắt", () => {
  assert.ok(errs({ css: CSS_OK.replace("1.4s 4}", "1.4s infinite}") }).some((e) => /arc-caret|animation/.test(e)));
  assert.ok(errs({ css: CSS_OK.replace("steps(1,end) 4}@media", "steps(1,end) infinite}@media") }).some((e) => /animation/.test(e)));
});

test("(6) gzip CSS > BASE + 4096 ⇒ lỗi; = BASE + 4096 ⇒ ok", () => {
  assert.ok(errs({ cssGzip: BASE.blog + CSS_DELTA_MAX + 1 }).some((e) => /gzip/.test(e)));
  assert.deepEqual(errs({ cssGzip: BASE.blog + CSS_DELTA_MAX }), []);
});

test("(7) class arc- trong .prose / .toc / #comments ⇒ lỗi; ngoài vùng đọc ⇒ ok", () => {
  const bad = (inner) => errs({ pages: [page("/2020/01/x/", { main: `<main><div class="prose prose-lg"><p>a</p>${inner}</div></main>` })] });
  assert.ok(bad('<a class="arc-chip" href="/">t</a>').some((e) => /\.prose/.test(e) && e.includes("/2020/01/x/")));
  assert.ok(errs({ pages: [page("/y/", { main: '<main><nav class="toc"><ol><li><a class="x arc-btn">t</a></li></ol></nav></main>' })] }).some((e) => /\.toc/.test(e)));
  assert.ok(errs({ pages: [page("/y/", { main: '<main><section id="comments"><div><span class="arc-tag">c</span></div></section></main>' })] }).some((e) => /#comments/.test(e)));
  assert.deepEqual(errs({ pages: [page("/y/", { main: '<main><div class="prose"><p>a</p></div><a class="arc-chip" href="/">ok</a></main>' })] }), []);
});

test("(8) <body> thiếu arc-<site> ⇒ lỗi; đủ ⇒ ok (không nhầm arc-blogger)", () => {
  assert.ok(errs({ pages: [page("/z/", { body: '<body class="min-h-screen">' })] }).some((e) => /arc-blog/.test(e) && e.includes("/z/")));
  assert.ok(errs({ pages: [page("/z/", { body: '<body class="arc-blogger">' })] }).some((e) => /arc-blog/.test(e)));
  assert.ok(errs({ site: "work", cssGzip: BASE.work, pages: [page("/z/", { body: '<body class="arc-blog">' })] }).some((e) => /arc-work/.test(e)));
});

// ---- (3)(4) trang trí: lưới + dòng lệnh (research R8) ----
import { isDecorUrl } from "../lib/verify-arcade.js";

test("isDecorUrl: đúng tập trang danh sách theo URL (data-model §2)", () => {
  for (const u of ["/", "/page/2/", "/page/13/", "/categories/", "/tags/", "/series/", "/authors/", "/tags/javascript/", "/categories/web/", "/series/x-y/", "/authors/ngoc/"])
    assert.equal(isDecorUrl("blog", u), true, `blog ${u}`);
  for (const u of ["/2020/01/x/", "/404.html", "/page/", "/page/x/", "/tags/a/b/", "/about/", "/technologies/", "/index.xml", "/technologies/php/"])
    assert.equal(isDecorUrl("blog", u), false, `blog ${u}`);
  for (const u of ["/", "/technologies/", "/technologies/php/"]) assert.equal(isDecorUrl("work", u), true, `work ${u}`);
  for (const u of ["/page/2/", "/tags/", "/storywoolf/", "/project/x/", "/404.html", "/technologies/php/x/"]) assert.equal(isDecorUrl("work", u), false, `work ${u}`);
  for (const u of ["/", "/cv/", "/404.html"]) assert.equal(isDecorUrl("about", u), false, `about ${u}`);
});

const prompt = (cmd = "cd /tags/", { n = cmd.length, hidden = true, anim = cmd.length <= 32 } = {}) =>
  `<p class="arc-prompt"${hidden ? ' aria-hidden="true"' : ""}><span>&gt; </span><span class="arc-typed${anim ? " arc-typed--anim" : ""}" style="--n: ${n}">${cmd}</span><span class="arc-caret"></span></p>`;
const decor = (url, extra = {}) =>
  page(url, { body: '<body class="min-h-screen arc-blog arc-grid">', main: `<main>${extra.prompt ?? prompt("cd " + url)}<h1>t</h1></main>` });

test("(3) trang thuộc tập trang trí: đủ arc-grid + 1 .arc-prompt ⇒ ok, đếm vào decorPages", () => {
  const r = verifyArcade(input({ pages: [decor("/tags/"), decor("/"), page("/2020/01/x/")] }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.info.decorPages, 2);
});
test("(3) trang thuộc tập thiếu arc-grid hoặc số .arc-prompt ≠ 1 ⇒ lỗi", () => {
  const nogrid = page("/tags/", { main: `<main>${prompt("cd /tags/")}</main>` });
  assert.ok(errs({ pages: [nogrid] }).some((e) => e.includes("/tags/") && /arc-grid/.test(e)));
  const none = page("/tags/", { body: '<body class="arc-blog arc-grid">', main: "<main><h1>t</h1></main>" });
  assert.ok(errs({ pages: [none] }).some((e) => e.includes("/tags/") && /arc-prompt/.test(e)));
  const two = decor("/tags/", { prompt: prompt("cd /tags/") + prompt("cd /tags/") });
  assert.ok(errs({ pages: [two] }).some((e) => e.includes("/tags/") && /arc-prompt/.test(e)));
});
test("(3) trang ngoài tập (bài, project, about, 404) có arc-grid hoặc .arc-prompt ⇒ lỗi", () => {
  const grid = page("/2020/01/x/", { body: '<body class="arc-blog arc-grid">' });
  assert.ok(errs({ pages: [grid] }).some((e) => e.includes("/2020/01/x/") && /arc-grid/.test(e)));
  const pr = page("/404.html", { main: `<main>${prompt("cd /404.html")}</main>` });
  assert.ok(errs({ pages: [pr] }).some((e) => e.includes("/404.html") && /arc-prompt/.test(e)));
  assert.ok(errs({ site: "about", cssGzip: BASE.about, pages: [page("/", { body: '<body class="arc-about arc-grid">' })] }).some((e) => /arc-grid/.test(e)));
});
test("(4) .arc-prompt thiếu aria-hidden, --n sai độ dài, lệnh không ASCII, gõ khi n > 32 ⇒ lỗi", () => {
  const e = (p) => errs({ pages: [decor("/tags/", { prompt: p })] });
  assert.ok(e(prompt("cd /tags/", { hidden: false })).some((m) => /aria-hidden/.test(m)));
  assert.ok(e(prompt("cd /tags/", { n: 3 })).some((m) => /--n/.test(m)));
  assert.ok(e(prompt("cd /tags/é/")).some((m) => /ASCII/.test(m)));
  const long = "cd /tags/" + "x".repeat(30);
  assert.ok(e(prompt(long, { anim: true })).some((m) => /32/.test(m)));
  assert.deepEqual(e(prompt(long, { anim: false })), []);
  assert.deepEqual(e(prompt("cd /tags/" + "x".repeat(23), { anim: true })), []); // đúng 32 ký tự ⇒ vẫn gõ
});
