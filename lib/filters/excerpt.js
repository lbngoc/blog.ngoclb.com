// 30 từ đầu của HTML, không tag. Có `<!--more-->` (như Hugo) ⇒ lấy nguyên phần trước nó, không cắt theo số từ.
export function excerpt(html, words = 30) {
  const source = String(html ?? "");
  const more = /<!--\s*more\s*-->/i.exec(source);
  const text = (more ? source.slice(0, more.index) : source)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  const parts = text.split(" ");
  return !more && parts.length > words ? `${parts.slice(0, words).join(" ")}…` : text;
}
