import { readFileSync } from "node:fs";
import { getShortcode } from "../shortcodes/index.js";

// Nhận dạng {{< name args >}} / {{% name args %}} / cặp đóng {{< /name >}} / hậu tố `.inline` / escape {{</* … */>}}.

const ARG_RE = /([\w-]+)=("([^"]*)"|'([^']*)'|\S+)|"([^"]*)"|'([^']*)'|\S+/g;

export function parseArgs(text) {
  const args = [];
  const named = {};
  for (const m of text.matchAll(ARG_RE)) {
    if (m[1]) named[m[1]] = m[3] ?? m[4] ?? m[2];
    else args.push(m[5] ?? m[6] ?? m[0]);
  }
  return { args, named };
}

export function parseTag(src, pos) {
  if (src[pos] !== "{" || src[pos + 1] !== "{" || (src[pos + 2] !== "<" && src[pos + 2] !== "%")) return null;
  const kind = src[pos + 2];
  const closeCh = kind === "<" ? ">" : "%";
  if (src[pos + 3] === "/" && src[pos + 4] === "*") {
    const close = src.indexOf(`*/${closeCh}}}`, pos + 5);
    if (close < 0) return null;
    return { escaped: true, literal: `{{${kind}${src.slice(pos + 5, close)}${closeCh}}}`, end: close + 5 };
  }
  const endIdx = src.indexOf(`${closeCh}}}`, pos + 3);
  if (endIdx < 0) return null;
  let inner = src.slice(pos + 3, endIdx).trim();
  const end = endIdx + 3;
  const closing = inner.startsWith("/");
  if (closing) inner = inner.slice(1).trim();
  const selfClosing = inner.endsWith("/");
  if (selfClosing) inner = inner.slice(0, -1).trim();
  const m = /^([\w.-]+)\s*([\s\S]*)$/.exec(inner);
  if (!m) return null;
  return { kind, name: m[1], rest: m[2], closing, selfClosing, start: pos, end };
}

function findClose(src, from, kind, name) {
  const closeCh = kind === "<" ? ">" : "%";
  const re = new RegExp(`\\{\\{${kind}\\s*/\\s*${name.replace(/[.]/g, "\\.")}\\s*${closeCh}\\}\\}`, "g");
  re.lastIndex = from;
  const m = re.exec(src);
  return m ? { start: m.index, end: m.index + m[0].length } : null;
}

export default function hugoShortcodes(md) {
  const locate = (state, pos) => {
    const env = state.env ?? {};
    const file = env.page?.inputPath;
    let line = state.src.slice(0, pos).split("\n").length;
    if (file) {
      try {
        const text = readFileSync(file, "utf8");
        const probe = state.src.slice(0, 60);
        const at = probe ? text.indexOf(probe) : 0;
        if (at > 0) line += text.slice(0, at).split("\n").length - 1;
      } catch {}
    }
    return `${file ?? "<markdown>"}:${line}`;
  };

  const run = (state, tag, inner, pos) => {
    const sc = getShortcode(tag.name);
    if (!sc) throw new Error(`Unknown shortcode "${tag.name}" (${locate(state, pos)})`);
    const { args, named } = parseArgs(tag.rest);
    const markdown = tag.kind === "%";
    const body = inner === undefined ? undefined : markdown ? md.render(inner, state.env).trim() : inner;
    try {
      return sc.handler({ args, named, inner: body, env: state.env ?? {}, md });
    } catch (err) {
      throw new Error(`${err.message} (${tag.name} @ ${locate(state, pos)})`);
    }
  };

  const trimInner = (s) => s.replace(/^\r?\n/, "").replace(/\r?\n[ \t]*$/, "");

  function block(state, startLine, endLine, silent) {
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    const pos = state.bMarks[startLine] + state.tShift[startLine];
    if (state.src.charCodeAt(pos) !== 0x7b) return false;
    const tag = parseTag(state.src, pos);
    if (!tag || tag.escaped || tag.closing) return false;
    const sc = getShortcode(tag.name);
    if (!sc) throw new Error(`Unknown shortcode "${tag.name}" (${locate(state, pos)})`);

    let consumedTo = tag.end;
    let inner;
    if (sc.paired && !tag.selfClosing) {
      const close = findClose(state.src, tag.end, tag.kind, tag.name);
      if (!close) throw new Error(`Shortcode "${tag.name}" thiếu thẻ đóng (${locate(state, pos)})`);
      inner = trimInner(state.src.slice(tag.end, close.start));
      consumedTo = close.end;
    }
    // phần còn lại của dòng cuối phải trống, nếu không để paragraph/inline xử lý
    let last = startLine;
    while (last < endLine && state.eMarks[last] < consumedTo) last++;
    if (state.src.slice(consumedTo, state.eMarks[last]).trim() !== "") return false;
    if (silent) return true;

    const token = state.push("html_block", "", 0);
    token.content = `${run(state, tag, inner, pos)}\n`;
    token.meta = { shortcode: true };
    token.map = [startLine, last + 1];
    state.line = last + 1;
    return true;
  }

  function inline(state, silent) {
    const pos = state.pos;
    if (state.src.charCodeAt(pos) !== 0x7b) return false;
    const tag = parseTag(state.src, pos);
    if (!tag) return false;
    if (tag.escaped) {
      if (!silent) state.push("text", "", 0).content = tag.literal;
      state.pos = tag.end;
      return true;
    }
    if (tag.closing) return false;
    const sc = getShortcode(tag.name);
    if (!sc) throw new Error(`Unknown shortcode "${tag.name}" (${locate(state, pos)})`);
    let end = tag.end;
    let inner;
    if (sc.paired && !tag.selfClosing) {
      const close = findClose(state.src, tag.end, tag.kind, tag.name);
      if (!close || close.end > state.posMax) return false;
      inner = trimInner(state.src.slice(tag.end, close.start));
      end = close.end;
    }
    if (!silent) {
      const token = state.push("html_inline", "", 0);
      token.content = run(state, tag, inner, pos);
      token.meta = { shortcode: true };
    }
    state.pos = end;
    return true;
  }

  md.block.ruler.before("fence", "hugo_shortcode", block, { alt: ["paragraph", "reference", "blockquote", "list"] });
  md.inline.ruler.before("escape", "hugo_shortcode", inline);
}
