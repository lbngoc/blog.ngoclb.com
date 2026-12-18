# Contract — Giao diện & HTML của hub

Đây là thứ `verify --site hub` và kiểm thủ công (quickstart §4–§6) dựa vào. Câu chữ cuối cùng chủ site duyệt trước merge.

## 1. Cấu trúc HTML (`/`, đọc được không cần JS)

```text
<html lang="en" class="[dark]">                 ← class do theme-script.njk inline đặt trước khi vẽ
<head>
  meta charset, viewport, color-scheme
  theme-script.njk (inline, dùng lại)
  <title>Ngoc Luong — vibe-coder --fullstack · ngoclb</title>
  meta description, canonical https://ngoclb.com/, OG/Twitter (§4)
  <link rel="icon" href="/hub-assets/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/hub-assets/hub.css?v=<hash>">
  <script defer src="/hub-assets/hub.js?v=<hash>"></script>
  <script type="application/ld+json">…</script>
<body>
  <div class="decor" aria-hidden="true"> 4–6 hình khối tĩnh (SVG/div) </div>
  <canvas class="decor-canvas" aria-hidden="true"></canvas>
  <button class="theme-toggle" type="button" hidden aria-label="Theme: system">…icon…</button>   ← góc trên phải
  <main id="main">
    <header>  <h1>Ngoc Luong</h1>  <p class="cmd"><span aria-hidden>&gt; </span><span class="typed">vibe-coder --fullstack</span><span class="caret" aria-hidden></span></p>
              <p>Mostly remote, coding from the farm these days.</p>          ← từ profile.hub (§8)
    <nav aria-label="Sites">  <ul>  3 × <li><a href="https://{blog|work|about}.ngoclb.com/"> <span>Blog</span> <span>blurb</span></a>
    <nav aria-label="Elsewhere"> <ul> GitHub, Stack Overflow, LinkedIn (icon + nhãn chữ), Email (mailto:, nhãn "Email hi@…")
  </main>
  (không footer năm hiện tại — R8 tính tất định)
```

- Không tải gì từ domain ngoài; không Alpine; không ảnh `<img>` trên trang.
- Link ngoài (social) mở cùng tab (không `target=_blank` bắt buộc); nếu có `target=_blank` thì có `rel="noopener"` và báo
  "(opens in new tab)" cho trình đọc màn hình.

## 2. Bố cục & trợ năng

| Mục | Yêu cầu |
|-----|---------|
| Mobile-first | 1 cột ≥ 320 px; 3 lối vào xếp dọc trên mobile, hàng ngang (3 cột) từ `md` |
| Lối vào | khối lớn (≥ 56 px cao trên mobile), nhãn chữ lớn + blurb; toàn khối là 1 `<a>`; **3 card cao bằng nhau** trên cùng hàng (§8) |
| Social | hàng icon 44×44 px tối thiểu, mỗi link có nhãn chữ (hiện hoặc `sr-only`) |
| Focus | `:focus-visible` viền 2 px token primary (như 3 site), thấy rõ trên cả lớp trang trí |
| Tương phản | chữ ≥ 4.5:1, chữ lớn/viền thành phần ≥ 3:1, cả light và dark (đo trên nền + hình khối phía sau) |
| Thứ tự Tab | (nút theme nếu hiện) → Blog → Work → About → GitHub → Stack Overflow → LinkedIn → Email |
| Zoom 200 % / chữ phóng to | không tràn ngang, không chồng chữ lên nhau |
| Forced colors | ẩn `.decor` và canvas; link dùng màu hệ thống |
| Ngôn ngữ | `lang="en"` |

## 3. Lớp trang trí

| Mục | Yêu cầu |
|-----|---------|
| Lớp CSS tĩnh | luôn có; `position: fixed`, `pointer-events: none`, `z-index` dưới `main`; màu token, opacity ≤ 0.35 |
| Canvas | `position: fixed; inset: 0`, `pointer-events: none`; bắt đầu `opacity: 0`, fade-in ≤ 600 ms sau khung đầu |
| Khởi động | sau `load` + `requestIdleCallback` (timeout 1500 ms); không chặn hiển thị nội dung |
| Hình | 8–18 hình (theo diện tích viewport), loại: tròn, vuông bo, tam giác, đoạn/vòng viền; màu token theo theme hiện tại |
| Chuyển động | trôi ≤ 12 px/s, xoay ≤ 6°/s, quấn biên |
| Parallax | chuột (`pointerType === "mouse"`) và độ nghiêng máy khi không cần xin quyền; biên độ ≤ 24 px theo độ sâu; lerp mượt |
| Không bao giờ | hiện hộp thoại xin quyền; dịch `main`/link; nhận focus; được trình đọc màn hình đọc |
| Dừng | tab ẩn, canvas ngoài màn hình (IntersectionObserver) |
| Reduced motion | `matchMedia('(prefers-reduced-motion: reduce)')`: không khởi động / dừng + ẩn canvas; nghe `change` để áp ngay; CSS không animation |
| Lỗi | `getContext` null / exception ⇒ bỏ qua im lặng (không `console.error` hiển thị cho người dùng), lớp CSS còn nguyên |
| Theme đổi | đọc lại màu token khi `themechange` |
| Hiệu năng | DPR tối đa 2; 1 vòng `requestAnimationFrame`; không cấp phát mỗi khung |

## 4. SEO

| Thẻ | Giá trị |
|-----|---------|
| `title` | `Ngoc Luong — vibe-coder --fullstack · ngoclb` (`profile.name` + ` — ` + `profile.hub.command`; sửa 2026-12-18, phương án C) |
| `meta description` | `HUB.description` (≤ 160 ký tự) |
| `link canonical`, `og:url` | `https://ngoclb.com/` |
| `og:type` / `og:site_name` / `og:locale` | `website` / `ngoclb` / `en_US` |
| `og:title` | như `title` bỏ `· ngoclb` |
| `og:image` (+ `width`, `height`, `alt`) | `https://about.ngoclb.com/images/profile.jpg`, kích thước đọc lúc build |
| `twitter:card` | `summary` |
| robots meta | **không có** (index ngay) |
| JSON-LD | `@graph`: `WebSite { @id https://ngoclb.com/#website, url, name "ngoclb", publisher {@id about/#person} }` + `Person` từ `personNode()` (`@id https://about.ngoclb.com/#person`), `sameAs` = 3 social + 3 origin subdomain |

`robots.txt`: `User-agent: *` / `Allow: /` / `Sitemap: https://ngoclb.com/sitemap.xml`.
`sitemap.xml`: một `<url><loc>https://ngoclb.com/</loc></url>`, không `lastmod`.

## 5. Nút đổi theme

| Mục | Yêu cầu |
|-----|---------|
| Không JS | thuộc tính `hidden` giữ nguyên ⇒ không hiện |
| Có JS | bỏ `hidden`; 44×44 px; góc trên phải; chu kỳ system → light → dark → system |
| Trợ năng | `aria-label` = `Theme: system|light|dark` (cập nhật mỗi lần bấm) — giống 3 site |
| Lưu | cookie `theme` (data-model §6); `system` = xoá cookie; cookie bị chặn ⇒ chỉ đổi trong phiên, không lỗi |
| Hiệu ứng | toggle class `dark` trên `<html>`, phát `themechange`; theo dõi `prefers-color-scheme` khi ở `system` |

## 6. Ngân sách (gzip, đo trên output)

| Tài nguyên | Ngân sách |
|------------|-----------|
| `hub.js` | ≤ 5 KB |
| font tự host (woff2, tính nguyên kích thước) | ≤ 16 KB |
| `index.html` + `hub.css` + `hub.js` + `icon.svg` + font | ≤ 50 KB |
| Yêu cầu tới host ngoài | 0 |

## 7. Logo + favicon (FR-024–FR-026, research R14a)

| Mục | Yêu cầu |
|-----|---------|
| Header 3 site | `<a href="{{ site.url }}/" aria-label="ngoclb — {{ site.name }} home">` bao `partials/logo.njk` (cao 28 px mobile / 32 px từ `sm`), thay `⌈ ngoclb ⌋` |
| Hub | logo nhỏ (cao 28 px) góc trên trái, link `https://ngoclb.com/` không cần (đang ở `/`) ⇒ chỉ hình, `aria-hidden` vì h1 đã nêu tên |
| Màu | chữ `currentColor` (neutral-900 / neutral-50); `>` `#e0561f`; con trỏ `#1d63d1` light / `#5aa2ff` dark — mỗi phần ≥ 3:1 trên nền |
| Nháy | 4 nhịp × 1 s rồi hiện đứng yên; không nháy khi reduced-motion; không JS |
| Head 3 site | `link rel=icon` SVG + ICO 32, `apple-touch-icon`, `manifest`, 2 `meta theme-color` theo `prefers-color-scheme` (`#ffffff` / `#0b0b0d`) |
| Head hub | `link rel=icon /hub-assets/icon.svg`, `apple-touch-icon /hub-assets/apple-touch-icon.png` |
| Footer 3 site | `ngoclb` chữ đậm (bỏ `⌈ ⌋`) |
| Ngân sách | logo SVG inline ≤ 1.5 KB, CSS nháy ≤ 0.3 KB (gzip, mỗi trang) |

## 8. Chủ đề terminal + arcade (FR-010a, research R15)

Mẫu tham chiếu: `assets/hub-proposals/v1-terminal-arcade.html` (prototype — bản thật theo bảng dưới khi khác).

| Mục | Yêu cầu |
|-----|---------|
| Dòng lệnh | `> ` (accent, `aria-hidden`) + `profile.hub.command` trong `.typed` (đủ chữ trong HTML) + con trỏ khối `aria-hidden`; gõ bằng CSS `steps(n)` ~1.1 s sau 0.5 s; con trỏ nháy 4 nhịp rồi đứng yên; font mono |
| Dòng 2 | `profile.hub.line`, màu muted, fade-in nhẹ sau dòng lệnh (không ẩn khi không có animation) |
| Tên (h1) | font hệ thống, glitch 1 lần ≤ 0.8 s bằng `text-shadow` + `clip-path`; không pseudo-element nhân đôi chữ |
| Card lối vào | `li` flex, `a` flex cột `flex: 1`; viền 3 px `--ink`, bo 14 px, `box-shadow: 6px 6px 0 var(--c)`; hover/focus nổi 2 px + bóng 9 px; `:active` lún 6 px + bóng 0; nhãn `[ 01 ]`/`[ 02 ]`/`[ 03 ]` (mono, nền `--c`) và lời gọi `READ ▶` / `BROWSE ▶` / `WHOAMI ▶` đều `aria-hidden`; tên truy cập của link = tên site + blurb |
| Màu `--c` | blog `primary-600` / dark `primary-400`; work `accent-600` / dark `accent-400` (`#f2804f`, token mới); about `neutral-700` / dark `neutral-400` |
| Tương phản | chữ nhãn trên `--c` ≥ 4.5:1 cả hai theme (trắng ở light, `neutral-950` ở dark); lời gọi: chữ muted ≥ 4.5:1, chỉ `▶` mang `--c`; viền/bóng ≥ 3:1 |
| Social, nút theme | mono, viền 2–3 px, bóng cứng 3 px, `:active` lún; vùng bấm ≥ 44×44 px |
| Nền | lưới 32 px + scanline alpha ≤ 0.03 + khung HUD 4 góc (nhãn `NGOCLB.COM` / `READY_` ẩn < 640 px); tất cả `aria-hidden` / CSS, `pointer-events: none`, không che chữ; canvas + hình khối CSS (§3) giữ, opacity giảm |
| Font | `@font-face` JetBrains Mono 700 từ `/hub-assets/` (`font-display: optional`, preload); h1 không dùng |
| Reduced motion | không gõ chữ (hiện đủ), không nháy, không glitch, không transition nổi/lún |
| Forced colors | ẩn nền lưới/scanline/HUD; card và nút bỏ bóng, dùng viền hệ thống |
| CSS dùng chung | card/nút/nhãn/bóng/lún trong `src/assets/css/arcade.css` (tiền tố `arc-`), import vào `hub.css`; **không** vào `main.css` ở spec này |
