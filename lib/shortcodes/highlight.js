import HighlightPaired from "@11ty/eleventy-plugin-syntaxhighlight/src/HighlightPairedShortcode.js";
import { esc, pick, isTrue } from "./util.js";

// {{< highlight lang linenos=true hl_lines="1 3-4" >}}…{{< /highlight >}}
export default function highlight(ctx) {
  const lang = ctx.args[0] ?? "text";
  // Hugo: {{< highlight go "linenos=table,hl_lines=8 15-17" >}} — tuỳ chọn nằm trong tham số vị trí thứ 2
  const opts = { ...ctx.named };
  for (const part of String(ctx.args[1] ?? "").split(",")) {
    const m = /^\s*(\w+)\s*=\s*(.*?)\s*$/.exec(part);
    if (m) opts[m[1]] = m[2];
  }
  ctx = { ...ctx, named: opts };
  const hl = ctx.named.hl_lines ? String(ctx.named.hl_lines).trim().split(/[\s,]+/).join(",") : undefined;
  const html = HighlightPaired(ctx.inner, lang, hl, {
    preAttributes: { tabindex: 0, class: `language-${lang}` },
    codeAttributes: { class: `language-${lang}` },
    lineSeparator: "\n",
  });
  const linenos = isTrue(ctx.named.linenos) || ["table", "inline", "true"].includes(ctx.named.linenos);
  if (!linenos) return html;
  return html.replace(/<code([^>]*)>([\s\S]*)<\/code>/, (_, attrs, body) => {
    const lines = body.split("\n").map((l) => `<span class="ln">${l}</span>`).join("\n");
    return `<code${attrs}>${lines}</code>`;
  }).replace("<pre ", '<pre data-linenos="" ');
}
