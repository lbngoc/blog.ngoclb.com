// Không để thứ tự heading nhảy cấp (h1 → h3): hạ cấp heading về `trước + 1` (WCAG "heading-order").
// Tiêu đề trang là h1 nằm ngoài Markdown nên cấp bắt đầu là 1.
export default function headingOrder(md) {
  md.core.ruler.push("heading_order", (state) => {
    let prev = 1;
    for (let i = 0; i < state.tokens.length; i++) {
      const t = state.tokens[i];
      if (t.type !== "heading_open") continue;
      let level = Number(t.tag.slice(1));
      if (level > prev + 1) {
        level = prev + 1;
        t.tag = `h${level}`;
        const close = state.tokens.slice(i + 1).find((x) => x.type === "heading_close");
        if (close) close.tag = `h${level}`;
      }
      prev = level;
    }
  });
}
