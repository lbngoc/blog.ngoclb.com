import { test } from "node:test";
import assert from "node:assert/strict";
import { createMarkdown } from "../lib/markdown/index.js";

const md = createMarkdown();
const render = (s) => md.render(s, {});

test("HTML thô inline được escape", () => {
  const html = render("|via multiple <script> tags|");
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
});

test("HTML thô dạng khối được escape", () => {
  const html = render("<script>alert(1)</script>\n\nSau");
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /Sau/);
});

test("output shortcode raw-html giữ nguyên", () => {
  assert.match(render("{{< raw-html >}}<div>x</div>{{< /raw-html >}}"), /<div>x<\/div>/);
});

test("comment <!--more--> không bị escape", () => {
  const html = render("A\n\n<!--more-->\n\nB");
  assert.match(html, /<!--more-->/);
  assert.doesNotMatch(html, /&lt;!--/);
});

test("math: true ⇒ $$…$$ và \\(…\\) dựng KaTeX; math tắt ⇒ giữ nguyên", () => {
  const src = "Inline \\(a+b\\) và $x^2$.\n\n$$\n\\frac{1}{2}\n$$\n\nGiá $5 và $6.";
  const on = md.render(src, { math: true });
  assert.equal((on.match(/class="katex"/g) || []).length, 3);
  assert.match(on, /katex-display/);
  assert.match(on, /Giá \$5 và \$6/);
  assert.doesNotMatch(on, /\$\$/);
  assert.doesNotMatch(md.render(src, {}), /katex/);
});

test("math không đụng code block", () => {
  const on = md.render("```\n$$x$$\n```\n\n`$y$`", { math: true });
  assert.doesNotMatch(on, /katex/);
});
