import { test } from "node:test";
import assert from "node:assert/strict";
import { createMarkdown } from "../lib/markdown/index.js";
import { registerShortcode } from "../lib/shortcodes/index.js";

const md = createMarkdown();
const render = (s, env = {}) => md.render(s, env);

test("codepen: facade, bấm mới nạp iframe; không JS vẫn có link tới pen", () => {
  const html = render('{{< codepen id="JuLjg" user="jtholloran" >}}');
  assert.match(html, /<figure class="embed embed-codepen">/);
  assert.match(html, /x-data="embedFacade"/);
  assert.match(html, /data-embed="https:\/\/codepen\.io\/jtholloran\/embed\/JuLjg\?default-tab=result&amp;theme-id=8862"/);
  assert.match(html, /data-height="500"/);
  assert.match(html, /<a href="https:\/\/codepen\.io\/jtholloran\/pen\/JuLjg"[^>]*x-on:click\.prevent="load"/);
  assert.doesNotMatch(html, /<iframe/);
  assert.doesNotMatch(html, /\{\{/);
});

test("codepen: tham số height/tab", () => {
  const html = render('{{< codepen id="x1" user="u" height="300" tab="html" >}}');
  assert.match(html, /data-height="300"/);
  assert.match(html, /default-tab=html/);
});

test("youtube: tham số vị trí → facade", () => {
  const html = render("{{< youtube ZJthWmvUzzc >}}");
  assert.match(html, /x-data="embedFacade"/);
  assert.match(html, /youtube\.com\/watch\?v=ZJthWmvUzzc/);
  assert.match(html, /youtube-nocookie\.com\/embed\/ZJthWmvUzzc/);
});

test("instagram_simple với cờ hidecaption", () => {
  const html = render("{{< instagram_simple BGvuInzyFAe hidecaption >}}");
  assert.match(html, /instagram\.com\/p\/BGvuInzyFAe\//);
});

test("raw-html: HTML nguyên văn nhiều dòng, kể cả dòng trống", () => {
  const html = render("Trước\n\n{{< raw-html >}}\n<div>x</div>\n\n<p>y</p>\n{{< /raw-html >}}\n\nSau");
  assert.match(html, /<div>x<\/div>\n\n<p>y<\/p>/);
  assert.match(html, /<p>Trước<\/p>/);
  assert.match(html, /<p>Sau<\/p>/);
});

test("highlight: tô màu bằng Prism", () => {
  const html = render('{{< highlight html >}}\n<p class="a">x</p>\n{{< /highlight >}}');
  assert.match(html, /<pre[^>]*class="language-html"/);
  assert.match(html, /token tag/);
});

test("css.inline: <style> được đánh dấu hoist", () => {
  const html = render("{{< css.inline >}}\n<style>.a{color:red}</style>\n{{< /css.inline >}}");
  assert.match(html, /<style data-hoist>\.a\{color:red\}<\/style>/);
});

test("{{% %}}: inner render Markdown", () => {
  registerShortcode("testbox", ({ inner }) => `<aside>${inner}</aside>`, { paired: true });
  const html = render("{{% testbox %}}\n**đậm**\n{{% /testbox %}}");
  assert.match(html, /<aside><p><strong>đậm<\/strong><\/p><\/aside>/);
});

test("escape {{</* … */>}} in nguyên văn", () => {
  const html = render('Dùng {{</* codepen id="x" */>}} nhé');
  assert.match(html, /\{\{&lt; codepen id=&quot;x&quot; &gt;\}\}/);
  assert.doesNotMatch(html, /embed-codepen/);
});

test("shortcode trong code fence không bị xử lý", () => {
  const html = render('```\n{{< codepen id="x" >}}\n```');
  assert.doesNotMatch(html, /embed-codepen/);
  assert.match(html, /codepen id=&quot;x&quot;|codepen id="x"/);
});

test("shortcode lạ ⇒ throw kèm file", () => {
  assert.throws(
    () => render("{{< nope a >}}", { page: { inputPath: "content/posts/x.md" } }),
    /Unknown shortcode "nope".*content\/posts\/x\.md/,
  );
});

test("shortcode inline trong đoạn văn", () => {
  const html = render("Xem {{< youtube abc123 >}} nhé");
  assert.match(html, /<p>Xem <div/);
  assert.doesNotMatch(html, /\{\{/);
});

test("figure + iframe", () => {
  const f = render('{{< figure src="a.jpg" alt="Alt" caption="Cap" >}}');
  assert.match(f, /<img src="a\.jpg" alt="Alt">/);
  assert.match(f, /<figcaption>Cap<\/figcaption>/);
  const i = render('{{< iframe src="https://videopress.com/embed/abc" height="315" >}}');
  assert.match(i, /<iframe src="https:\/\/videopress\.com\/embed\/abc"/);
  assert.match(i, /title="Embedded content from videopress\.com"/);
});

test("link ngoclb.com → path tương đối; ảnh /images/ → file nguồn", () => {
  const html = render("[a](https://ngoclb.com/2022/07/x/?a=1#h) [b](https://www.ngoclb.com) [c](https://blog.ngoclb.com/x/)");
  assert.match(html, /href="\/2022\/07\/x\/\?a=1#h"/);
  assert.match(html, /href="\/"/);
  assert.match(html, /href="https:\/\/blog\.ngoclb\.com\/x\/"/);
  const img = render("![x](/images/homepage-image.jpg)");
  assert.match(img, /src="\/content\/static\/images\/homepage-image\.jpg"/);
});

test("highlight: tuỳ chọn Hugo trong tham số vị trí", () => {
  const html = render('{{< highlight js "linenos=table,hl_lines=2" >}}\na\nb\n{{< /highlight >}}');
  assert.match(html, /data-linenos/);
  assert.match(html, /highlight-line/);
});

test("heading-order: h1 → h3 được hạ về h2, không nhảy cấp", () => {
  const html = render("### A\n\ntext\n\n#### B\n\n## C\n\n##### D");
  assert.match(html, /<h2 id="a">A<\/h2>/);
  assert.match(html, /<h3 id="b">B<\/h3>/);
  assert.match(html, /<h2 id="c">C<\/h2>/);
  assert.match(html, /<h3>D<\/h3>/);
});
