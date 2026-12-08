const strip = (html) => String(html ?? "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");

export function wordCount(html) {
  const t = strip(html).trim();
  return t ? t.split(/\s+/).length : 0;
}

// Mục lục h2–h3 (id lấy từ markdown-it-anchor). Rỗng khi bài ≤ minWords từ hoặc toc === false (F8).
export function toc(html, { minWords = 400, enabled = true } = {}) {
  if (enabled === false || wordCount(html) <= minWords) return "";
  const items = [...String(html).matchAll(/<h([23])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    id: m[2],
    text: strip(m[3]).replace(/\s+/g, " ").trim(),
  }));
  if (!items.length) return "";
  let out = "<ol>";
  let open = false; // đang mở <ol> con
  items.forEach((it, i) => {
    const li = `<li><a href="#${it.id}">${it.text}</a>`;
    if (it.level === 2) {
      if (open) (out += "</ol></li>"), (open = false);
      else if (i > 0) out += "</li>";
      out += li;
    } else if (!open && i > 0 && items[i - 1].level === 2) {
      out += "<ol>" + li.replace(/^/, "") + "</li>";
      open = true;
    } else {
      out += li + "</li>";
    }
  });
  if (open) out += "</ol></li>";
  else if (items.length) out += "</li>";
  return out + "</ol>";
}
