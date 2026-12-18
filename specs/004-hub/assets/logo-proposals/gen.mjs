// Sinh các phương án logo ngoclb (SVG) + ảnh preview PNG.
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(new URL("../../../../package.json", import.meta.url));
const sharp = require("sharp");
const OUT = new URL("./", import.meta.url).pathname; // chạy: node specs/004-hub/assets/logo-proposals/gen.mjs

const C = { p: "#1d63d1", p4: "#5aa2ff", a: "#e0561f", ink: "#18181b", paper: "#ffffff", inkD: "#f4f4f5", paperD: "#0b0b0d" };
// Chữ ngoclb dựng bằng nét (centerline), x-height 12..28, ascender 2, descender ~36; stroke 4.
const letters = (x0) => {
  const t = (x, d) => `<g transform="translate(${x0 + x} 0)"><path d="${d}"/></g>`;
  return [
    t(0, "M0 28V12M0 19A7 7 0 0 1 14 19V28"), // n
    t(20, "M8 12A8 8 0 1 0 8 28A8 8 0 1 0 8 12ZM16 12V31A6 6 0 0 1 4 34"), // g
    t(42, "M8 12A8 8 0 1 0 8 28A8 8 0 1 0 8 12Z"), // o
    t(64, "M13.66 14.34A8 8 0 1 0 13.66 25.66"), // c
    t(84, "M0 2V28"), // l
    t(90, "M0 2V28M0 20A8 8 0 1 0 16 20A8 8 0 1 0 0 20"), // b
  ].join("");
};
const word = (x0, color) => `<g fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${letters(x0)}</g>`;

const V = {
  A: {
    name: "A · Brackets ⌈ ⌋",
    note: "Kế thừa ⌈ ngoclb ⌋ đang dùng: góc vuông kiểu ceil/floor (toán, code) đóng khung chữ.",
    logo: (ink) => ({ w: 140, h: 40, body:
      `<path d="M10 12V4H18" fill="none" stroke="${C.a}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
      word(18, ink) +
      `<path d="M130 28V36H122" fill="none" stroke="${C.a}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` }),
    icon: (ink, paper) =>
      `<rect width="32" height="32" rx="7" fill="${paper}"/>` +
      `<path d="M5 12V5H12M27 20V27H20" fill="none" stroke="${C.a}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M10.5 23V12M10.5 16.5A5.5 5.5 0 0 1 21.5 16.5V23" fill="none" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>`,
  },
  B: {
    name: "B · Prompt >_",
    note: "Dấu nhắc terminal + con trỏ khối: 'mostly vibe-coding at home' trong terminal.",
    logo: (ink) => ({ w: 148, h: 40, body:
      `<path d="M2 13L10 20L2 27" fill="none" stroke="${C.a}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
      word(20, ink) + `<rect x="134" y="22" width="10" height="6" rx="1" fill="${C.p}"/>` }),
    icon: (ink, paper) =>
      `<rect width="32" height="32" rx="7" fill="${C.p}"/>` +
      `<path d="M8 10L15 16L8 22" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<rect x="17" y="20" width="8" height="3.2" rx="1" fill="#fff"/>`,
  },
  C: {
    name: "C · Tag <ngoclb/>",
    note: "Thẻ tự đóng kiểu JSX/HTML: tên là một component.",
    logo: (ink) => ({ w: 156, h: 40, body:
      `<path d="M10 12L2 20L10 28" fill="none" stroke="${C.p}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` +
      word(18, ink) +
      `<path d="M138 10L132 30M146 12L154 20L146 28" fill="none" stroke="${C.p}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` }),
    icon: (ink, paper) =>
      `<rect width="32" height="32" rx="7" fill="${paper}"/>` +
      `<path d="M9 10L3.5 16L9 22M23 10L28.5 16L23 22" fill="none" stroke="${C.p}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M12 21.5V12.5M12 16.2A4 4 0 0 1 20 16.2V21.5" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`,
  },
  D: {
    name: "D · Braces {nb}",
    note: "Ngoặc nhọn khối code + monogram n·b (Ngọc · LB) đối xứng làm icon.",
    logo: (ink) => ({ w: 152, h: 40, body:
      `<path d="M12 4C6 4 7 12 7 15S4 20 2 20C4 20 7 21 7 25S6 36 12 36" fill="none" stroke="${C.a}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` +
      word(22, ink) +
      `<path d="M140 4C146 4 145 12 145 15S148 20 150 20C148 20 145 21 145 25S146 36 140 36" fill="none" stroke="${C.a}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` }),
    icon: (ink, paper) =>
      `<rect width="32" height="32" rx="7" fill="${ink}"/>` +
      `<path d="M7 7C4 7 5 12 5 14S3.5 16 2.5 16C3.5 16 5 16.8 5 18.5S4 25 7 25M25 7C28 7 27 12 27 14S28.5 16 29.5 16C28.5 16 27 16.8 27 18.5S28 25 25 25" fill="none" stroke="${C.a}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M8.6 23V15.2M8.6 18.2A3 3 0 0 1 14.6 18.2V23M17.6 23V8.5M17.6 19.8A3.3 3.3 0 1 0 24.2 19.8A3.3 3.3 0 1 0 17.6 19.8" fill="none" stroke="${paper}" stroke-width="2.4" stroke-linecap="round"/>`,
  },
};

const svgLogo = (v, ink) => { const l = V[v].logo(ink); return { ...l, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l.w} ${l.h}">${l.body}</svg>` }; };
const svgIcon = (v, ink = C.ink, paper = C.paper) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${V[v].icon(ink, paper)}</svg>`;

for (const k of Object.keys(V)) {
  writeFileSync(`${OUT}logo-${k}.svg`, svgLogo(k, C.ink).svg);
  writeFileSync(`${OUT}logo-${k}-dark.svg`, svgLogo(k, C.inkD).svg);
  writeFileSync(`${OUT}icon-${k}.svg`, svgIcon(k));
  writeFileSync(`${OUT}icon-${k}-dark.svg`, svgIcon(k, C.inkD, C.paperD));
}

// Preview: mỗi phương án 1 hàng — logo light, logo dark, icon 64/32/16 light + dark.
const rowH = 150, W = 1100;
let rows = "";
const keys = Object.keys(V);
keys.forEach((k, i) => {
  const y = i * rowH;
  const L = svgLogo(k, C.ink), D = svgLogo(k, C.inkD);
  const inner = (s) => s.replace(/^<svg[^>]*>|<\/svg>$/g, "");
  rows += `<g transform="translate(0 ${y})">
  <text x="16" y="22" font-family="Helvetica, Arial" font-size="15" font-weight="700" fill="#18181b">${V[k].name.replace("<","&lt;").replace(">","&gt;").replace("<","&lt;").replace(">","&gt;")}</text>
  <rect x="16" y="32" width="330" height="100" rx="10" fill="#fff" stroke="#e4e4e7"/>
  <g transform="translate(36 52) scale(${290 / L.w})">${inner(L.svg)}</g>
  <rect x="360" y="32" width="330" height="100" rx="10" fill="${C.paperD}"/>
  <g transform="translate(380 52) scale(${290 / D.w})">${inner(D.svg)}</g>
  <g transform="translate(710 50)"><svg width="64" height="64" viewBox="0 0 32 32">${V[k].icon(C.ink, C.paper)}</svg></g>
  <rect x="709" y="49" width="66" height="66" rx="14" fill="none" stroke="#e4e4e7"/>
  <g transform="translate(790 66)"><svg width="32" height="32" viewBox="0 0 32 32">${V[k].icon(C.ink, C.paper)}</svg></g>
  <g transform="translate(836 74)"><svg width="16" height="16" viewBox="0 0 32 32">${V[k].icon(C.ink, C.paper)}</svg></g>
  <rect x="870" y="40" width="210" height="84" rx="10" fill="${C.paperD}"/>
  <g transform="translate(884 50)"><svg width="64" height="64" viewBox="0 0 32 32">${V[k].icon(C.inkD, C.paperD)}</svg></g>
  <g transform="translate(962 66)"><svg width="32" height="32" viewBox="0 0 32 32">${V[k].icon(C.inkD, C.paperD)}</svg></g>
  <g transform="translate(1010 74)"><svg width="16" height="16" viewBox="0 0 32 32">${V[k].icon(C.inkD, C.paperD)}</svg></g>
  </g>`;
});
const preview = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${keys.length * rowH}" viewBox="0 0 ${W} ${keys.length * rowH}"><rect width="100%" height="100%" fill="#fafafa"/>${rows}</svg>`;
writeFileSync(`${OUT}preview.svg`, preview);
await sharp(Buffer.from(preview)).png().toFile(`${OUT}preview.png`);
// Favicon thực tế 16px phóng to để soi
for (const k of keys) await sharp(Buffer.from(svgIcon(k))).resize(16, 16).png().toFile(`${OUT}fav16-${k}.png`);
console.log("ok");

// ---- Trang duyệt (HTML) ----
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const pros = {
  A: ["Liền mạch với brand ⌈ ngoclb ⌋ hiện tại — người quen nhận ra ngay", "Góc ceil/floor gợi toán/code mà không sáo", "Favicon: chữ n trong khung góc, đọc được ở 16px"],
  B: ["Favicon mạnh nhất ở 16px (khối màu đặc, 2 nét)", "Gắn với câu tagline 'vibe-coding at home' + Claude Code trong terminal", "Con trỏ khối có thể nhấp nháy nhẹ trên hub (tắt khi reduced-motion)"],
  C: ["Đọc ra ngay là 'web developer'", "Màu xanh primary đồng bộ link/nút của 3 site", "Ký hiệu </> phổ biến nên ít riêng biệt hơn"],
  D: ["Monogram nb riêng biệt, dễ nhớ", "Ngoặc nhọn cam nổi trên nền tối", "Favicon chật nhất ở 16px — cần đơn giản hoá nếu chọn"],
};
const card = (k) => {
  const L = svgLogo(k, C.ink).svg, Dk = svgLogo(k, C.inkD).svg;
  const ic = svgIcon(k), icD = svgIcon(k, C.inkD, C.paperD);
  const sized = (s, n) => s.replace("<svg ", `<svg width="${n}" height="${n}" `);
  return `<article class="opt" id="opt-${k}">
  <h2>${esc(V[k].name)}</h2>
  <p class="note">${esc(V[k].note)}</p>
  <div class="pair">
    <div class="tile light">${L}</div>
    <div class="tile dark">${Dk}</div>
  </div>
  <div class="row">
    <div class="icons light">${sized(ic,64)}${sized(ic,32)}${sized(ic,16)}</div>
    <div class="icons dark">${sized(icD,64)}${sized(icD,32)}${sized(icD,16)}</div>
  </div>
  <div class="ctx">
    <div class="tab">${sized(ic,16)}<span>ngoclb — Blog</span></div>
    <div class="hdr"><span class="brand">${L.replace("<svg ", '<svg height="26" ')}</span><nav><b>Blog</b><span>Work</span><span>About</span></nav></div>
  </div>
  <ul>${pros[k].map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
</article>`;
};
const html = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Logo ngoclb — phương án</title>
<meta name="claude:search" content="Bảng duyệt bốn phương án logo và favicon cho thương hiệu ngoclb: chữ ngoclb dựng bằng nét hình học kèm ký hiệu lập trình (ngoặc góc, dấu nhắc terminal, thẻ code, ngoặc nhọn). Mỗi phương án có logo nền sáng và tối, favicon ở 64, 32, 16 px và ví dụ đặt trong tab trình duyệt và header site. Giống một trang brand review.">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fafafa,#0b0b0d);--card:light-dark(#fff,#18181b);--ink:light-dark(#18181b,#f4f4f5);--mute:light-dark(#52525b,#a1a1aa);--line:light-dark(#e4e4e7,#27272a);--p:#1d63d1;--a:#e0561f}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:clip}
header,main,footer{max-width:1240px;margin:0 auto;padding:0 max(16px,4vw)}
header{padding-top:40px;padding-bottom:8px}
h1{font-size:clamp(32px,5vw,48px);line-height:1.05;margin:0 0 10px}
header p{color:var(--mute);max-width:70ch;margin:0}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:20px;padding-top:24px;padding-bottom:24px}
.opt{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:20px}
h2{margin:0;font-size:22px}.note{color:var(--mute);margin:4px 0 14px}
.pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}
.tile{border-radius:12px;padding:22px 18px;display:grid;place-items:center}
.tile svg{width:100%;height:auto;max-height:64px}
.light{background:#fff;border:1px solid #e4e4e7}.dark{background:#0b0b0d;border:1px solid #27272a}
.row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:10px}
.icons{border-radius:12px;padding:12px 16px;display:flex;align-items:center;gap:18px}
.ctx{margin-top:10px;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;background:#fff;color:#18181b}
.tab{display:flex;align-items:center;gap:8px;background:#f4f4f5;padding:8px 12px;font-size:13px;border-bottom:1px solid #e4e4e7}
.hdr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;flex-wrap:wrap}
.hdr nav{display:flex;gap:14px;font-size:14px;color:#3f3f46}.hdr b{color:#18181b}
.brand svg{display:block;width:auto}
ul{margin:14px 0 0;padding-left:20px}li{margin:2px 0}
footer{padding-bottom:40px;color:var(--mute);font-size:14px}
</style></head><body>
<header><h1>Logo ngoclb — 4 phương án</h1>
<p>Chữ ngoclb dựng bằng nét tròn đầu (không phụ thuộc font, xuất SVG gọn), màu lấy từ token của site: xanh primary #1d63d1, cam accent #e0561f, mực #18181b. Mỗi phương án: logo nền sáng/tối, favicon 64·32·16 px, đặt thử trong tab trình duyệt và header.</p></header>
<main>${Object.keys(V).map(card).join("")}</main>
<footer>Bản phác để chọn hướng; phương án được chọn sẽ được tinh chỉnh (độ dày nét, khoảng chữ, bản favicon 16px riêng) trước khi đưa vào site.</footer>
</body></html>`;
writeFileSync(`${OUT}review.html`, html);
