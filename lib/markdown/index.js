import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItFootnote from "markdown-it-footnote";
import headingOrder from "./heading-order.js";
import math from "./math.js";
import rewrite from "./rewrite.js";
import hugoShortcodes from "./hugo-shortcodes.js";
import { hugoUrlize } from "../url/hugo-urlize.js";

export function createMarkdown() {
  const md = markdownIt({ html: true, linkify: false, typographer: false });
  // Eleventy tự `disable("code")` khi nhận thư viện; nội dung Hugo cũ dùng khối code thụt 4 dấu cách ⇒ giữ bật.
  const disable = md.disable.bind(md);
  md.disable = (rules, ignoreInvalid) => disable([].concat(rules).filter((r) => r !== "code"), ignoreInvalid);
  md.use(markdownItAnchor, {
    slugify: hugoUrlize,
    level: [2, 3, 4],
    tabIndex: false,
  });
  md.use(markdownItFootnote);
  md.use(hugoShortcodes);
  md.use(math);
  md.use(rewrite);
  md.use(headingOrder);
  // HTML thô trong nguồn Markdown (Hugo không bật `unsafe`) ⇒ escape; chỉ giữ output shortcode và comment HTML.
  for (const rule of ["html_block", "html_inline"]) {
    md.renderer.rules[rule] = (tokens, idx) => {
      const { content, meta } = tokens[idx];
      if (meta?.shortcode || /^\s*<!--[\s\S]*-->\s*$/.test(content)) return content;
      return md.utils.escapeHtml(content);
    };
  }
  // nhãn quay về của footnote là "^" thay vì ↩︎
  md.renderer.rules.footnote_anchor = (tokens, idx, options, env, slf) => {
    let id = slf.rules.footnote_anchor_name(tokens, idx, options, env, slf);
    if (tokens[idx].meta.subId > 0) id += `:${tokens[idx].meta.subId}`;
    return ` <a href="#fnref${id}" class="footnote-backref" aria-label="Back to reference">^</a>`;
  };
  return md;
}
