import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItFootnote from "markdown-it-footnote";
import headingOrder from "./heading-order.js";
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
  md.use(rewrite);
  md.use(headingOrder);
  // nhãn quay về của footnote là "^" thay vì ↩︎
  md.renderer.rules.footnote_anchor = (tokens, idx, options, env, slf) => {
    let id = slf.rules.footnote_anchor_name(tokens, idx, options, env, slf);
    if (tokens[idx].meta.subId > 0) id += `:${tokens[idx].meta.subId}`;
    return ` <a href="#fnref${id}" class="footnote-backref" aria-label="Back to reference">^</a>`;
  };
  return md;
}
