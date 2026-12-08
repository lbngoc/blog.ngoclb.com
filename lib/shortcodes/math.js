import katex from "katex";

export function renderTex(tex, displayMode) {
  return katex.renderToString(tex, { displayMode, throwOnError: false, output: "html" });
}

// Dựng công thức trong HTML thô: \( … \) inline, $$ … $$ và \[ … \] dạng khối.
export function renderMathIn(html) {
  let found = false;
  const out = html
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => ((found = true), renderTex(t, true)))
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => ((found = true), renderTex(t, true)))
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, t) => ((found = true), renderTex(t, false)));
  return { html: out, found };
}

// {{< math.inline >}}…{{< /math.inline >}} — inner là HTML; bỏ phần template Hugo/CDN cũ, dựng KaTeX lúc build.
export default function math({ inner }) {
  const cleaned = inner
    .replace(/\{\{[\s\S]*?\}\}/g, "")
    .replace(/<link[^>]*>|<script[\s\S]*?<\/script>/gi, "");
  return renderMathIn(cleaned).html.trim();
}
