// File trong static/ của repo Hugo cũ KHÔNG đem sang: thay bằng thành phần của giao diện mới
// (custom.css/js, up_btn.* → nút "back to top"). `css/css-heading-counter.css` được giữ vì bài ffmpeg dùng `customCSS`.
const DROP = new Set(["_redirects", "css/custom.css", "css/up_btn.css", "js/custom.js", "js/up_btn.js"]);

export function isDroppedStatic(rel) {
  const p = rel.split("\\").join("/");
  return DROP.has(p) || p.startsWith("uploads") || p.split("/").some((s) => s.startsWith("."));
}
