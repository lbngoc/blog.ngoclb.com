import { imageSourceFor } from "../images/paths.js";

const SELF = /^https?:\/\/(?:www\.)?ngoclb\.com(\/[^\s]*)?$/i;

export const selfLinkToPath = (href) => {
  const m = SELF.exec(href);
  return m ? m[1] || "/" : href;
};

const imgSrc = (src) => imageSourceFor(src) ?? src;

function rewriteHtml(html) {
  return html
    .replace(/(<img\b[^>]*?\bsrc=")([^"]+)(")/gi, (_, a, src, c) => a + imgSrc(src) + c)
    .replace(/(<a\b[^>]*?\bhref=")([^"]+)(")/gi, (_, a, href, c) => a + selfLinkToPath(href) + c);
}

// Rewrite link nội bộ (ngoclb.com → path tương đối, FR-027) và đường dẫn ảnh `/images/…` → file nguồn cho eleventy-img.
export default function rewrite(md) {
  md.core.ruler.push("hugo_rewrite", (state) => {
    for (const block of state.tokens) {
      if (block.type === "html_block") block.content = rewriteHtml(block.content);
      if (block.type !== "inline" || !block.children) continue;
      for (const t of block.children) {
        if (t.type === "image") t.attrSet("src", imgSrc(t.attrGet("src")));
        else if (t.type === "link_open") t.attrSet("href", selfLinkToPath(t.attrGet("href")));
        else if (t.type === "html_inline") t.content = rewriteHtml(t.content);
      }
    }
  });
}
