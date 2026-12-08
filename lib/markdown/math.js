import { renderTex } from "../shortcodes/math.js";

// Công thức KaTeX lúc build, chỉ khi front matter `math: true` (env.math):
//  - khối: dòng bắt đầu bằng `$$` … `$$`
//  - inline: `\( … \)` và `$ … $` (không có khoảng trắng sát dấu, dấu đóng không đứng trước chữ số)
// Code block/code span không bị đụng vì rule block/inline của chúng chạy trước hoặc không lặp lại ở đây.
export default function math(md) {
  const enabled = (state) => Boolean(state.env?.math);

  function block(state, startLine, endLine, silent) {
    if (!enabled(state)) return false;
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    const start = state.bMarks[startLine] + state.tShift[startLine];
    if (state.src.slice(start, start + 2) !== "$$") return false;
    let tex;
    let last = startLine;
    const first = state.src.slice(start + 2, state.eMarks[startLine]);
    if (first.includes("$$")) {
      if (first.slice(first.indexOf("$$") + 2).trim() !== "") return false;
      tex = first.slice(0, first.indexOf("$$"));
    } else {
      const lines = [first];
      let found = false;
      for (last = startLine + 1; last < endLine; last++) {
        const text = state.src.slice(state.bMarks[last] + state.tShift[last], state.eMarks[last]);
        if (text.includes("$$")) {
          if (text.slice(text.indexOf("$$") + 2).trim() !== "") return false;
          lines.push(text.slice(0, text.indexOf("$$")));
          found = true;
          break;
        }
        lines.push(text);
      }
      if (!found) return false;
      tex = lines.join("\n");
    }
    if (silent) return true;
    const token = state.push("html_block", "", 0);
    token.content = `${renderTex(tex.trim(), true)}\n`;
    token.meta = { shortcode: true };
    token.map = [startLine, last + 1];
    state.line = last + 1;
    return true;
  }

  function inline(state, silent) {
    if (!enabled(state)) return false;
    const { src, pos } = state;
    let open;
    let close;
    if (src.startsWith("\\(", pos)) {
      open = 2;
      const end = src.indexOf("\\)", pos + 2);
      if (end < 0 || end >= state.posMax) return false;
      close = end;
    } else if (src[pos] === "$" && src[pos + 1] !== "$") {
      open = 1;
      const next = src[pos + 1];
      if (!next || /\s/.test(next)) return false;
      let end = pos + 1;
      for (;;) {
        end = src.indexOf("$", end);
        if (end < 0 || end >= state.posMax) return false;
        if (src[end - 1] === "\\") {
          end++;
          continue;
        }
        break;
      }
      if (/\s/.test(src[end - 1]) || /\d/.test(src[end + 1] ?? "")) return false;
      close = end;
    } else return false;
    const tex = src.slice(pos + open, close);
    if (!tex.trim()) return false;
    if (!silent) {
      const token = state.push("html_inline", "", 0);
      token.content = renderTex(tex, false);
      token.meta = { shortcode: true };
    }
    state.pos = close + (open === 2 ? 2 : 1);
    return true;
  }

  md.block.ruler.before("fence", "math_block", block, { alt: ["paragraph", "reference", "blockquote", "list"] });
  md.inline.ruler.before("escape", "math_inline", inline);
}
