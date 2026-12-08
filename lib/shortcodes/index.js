import codepen from "./codepen.js";
import iframe from "./iframe.js";
import rawHtml from "./raw-html.js";
import figure from "./figure.js";
import highlight from "./highlight.js";
import youtube from "./youtube.js";
import vimeoSimple from "./vimeo_simple.js";
import twitterSimple from "./twitter_simple.js";
import instagramSimple from "./instagram_simple.js";
import math from "./math.js";
import css from "./css.js";

const registry = new Map();

export function registerShortcode(name, handler, { paired = false } = {}) {
  registry.set(name, { handler, paired });
}
export const getShortcode = (name) => registry.get(name);
export const isKnown = (name) => registry.has(name);

registerShortcode("codepen", codepen);
registerShortcode("iframe", iframe);
registerShortcode("raw-html", rawHtml, { paired: true });
registerShortcode("figure", figure);
registerShortcode("highlight", highlight, { paired: true });
registerShortcode("youtube", youtube);
registerShortcode("vimeo_simple", vimeoSimple);
registerShortcode("twitter_simple", twitterSimple);
registerShortcode("instagram_simple", instagramSimple);
registerShortcode("math.inline", math, { paired: true });
registerShortcode("css.inline", css, { paired: true });

// Dạng khối của math/css (không hậu tố .inline)
registerShortcode("math", ({ inner }) => math({ inner: `$$${inner}$$` }), { paired: true });
registerShortcode("css", css, { paired: true });
