# Data Model: Vỏ giao diện terminal + arcade

Spec 006 không thêm dữ liệu nội dung. "Thực thể" ở đây là các bảng ánh xạ trình bày mà template / CSS / verify cùng dựa
vào — một nguồn cho mỗi bảng.

## 1. Màu nhấn theo site (`--c`, `--on-c`)

Nguồn: `arcade.css` (class `.arc-blog|.arc-work|.arc-about` + `.dark`), gắn qua `<body class="arc-{{ site.key }}">`.

| Site (`site.key`) | `--c` light | `--c` dark | `--on-c` light | `--on-c` dark |
|-------------------|-------------|------------|----------------|---------------|
| blog | primary-600 `#1d63d1` | primary-400 `#5aa2ff` | white | neutral-950 |
| work | accent-600 `#c2410c` | accent-400 `#f2804f` | white | neutral-950 |
| about | neutral-700 `#3f3f46` | neutral-400 `#a1a1aa` | white | neutral-950 |

Biến chung: `--arc-ink` neutral-900 / dark neutral-200 (viền, bóng nút); `--arc-card` white / dark neutral-900 (nền card, nút).

**Ràng buộc**: chữ `--on-c` trên `--c` ≥ 4.5:1; `--arc-ink` trên nền trang ≥ 3:1 (viền cần để nhận biết nút / chip).

## 2. Loại trang → trang trí (`arcDecor`)

Nguồn: front matter `arcDecor: true` trên template danh sách; mặc định không có.

| Site | Template | URL | `arcDecor` | Lệnh dấu nhắc |
|------|----------|-----|-----------|---------------|
| blog | `sites/blog/index.njk` | `/`, `/page/N/` | ✓ | `cd {{ page.url }}` |
| blog | `sites/blog/taxonomy-list.njk` | `/categories/`, `/tags/`, `/series/`, `/authors/` | ✓ | như trên |
| blog | `sites/blog/taxonomy-term.njk` | `/{categories,tags,series,authors}/<term>/` (1 trang / term) | ✓ | như trên |
| work | `sites/work/index.njk` | `/` | ✓ | như trên |
| work | `sites/work/technologies.njk` | `/technologies/` | ✓ | như trên |
| work | `sites/work/technology.njk` | `/technologies/<t>/` | ✓ | như trên |
| cả 3 | `layouts/post.njk`, `project.njk`, `profile.njk`, `page.njk`, `shared/404.njk`, mọi trang khác | trang đọc / còn lại | ✗ | — |

**Ràng buộc**: lệnh ASCII; độ dài `n` = số ký tự lệnh; `n > 32` ⇒ không animation gõ (hiện đủ, cắt ellipsis). Trang về
`/` hiện `cd /`.

## 3. Thành phần → class arcade

| Partial / template | Phần tử | Class arcade | Trạng thái |
|--------------------|---------|--------------|-----------|
| `header.njk` | `<header>` | viền dưới 2 px `--arc-ink` | — |
| `header.njk` | mục menu (desktop + mobile) | `.arc-nav` + `<span aria-hidden>▶</span>` khi `item.current` | `[aria-current]` ⇒ gạch dưới `--c` |
| `theme-toggle.njk`, nút menu mobile | `<button>` | `.arc-btn .arc-btn--icon` | `:active` lún |
| `footer.njk` | `<footer>`, icon social | viền trên 2 px `--arc-ink`; `.arc-btn--icon` | — |
| `post-card.njk`, `project-card.njk` | `<article>` | `.arc-card` | hover / `:has(:focus-visible)` nổi; `:active` lún |
| `project-feed-card.njk` | `<article>` | `.arc-card .arc-card--flat` | như trên, biên độ nhỏ |
| card (tất cả) | chip tag / công nghệ | `.arc-chip` | — |
| `project-feed-card.njk` | "View N screenshots" | `.arc-btn` | — |
| `sites/blog/taxonomy-list.njk`, `sites/work/technologies.njk` | ô term (`<a>`), số đếm | `.arc-card .arc-card--flat`, `.arc-tag` | hover / focus nổi; `:active` lún |
| `pagination.njk` | Previous / số / Next | `.arc-chip .arc-chip--lg` | `[aria-current=page]` ⇒ đã nhấn |
| `view-toggle.njk` | 2 nút | `.arc-btn--icon` | `[aria-pressed=true]` ⇒ đã nhấn |
| `sites/work/index.njk` | link năm (`data-year-link`), chip lọc công nghệ (link), "+N more" | `.arc-chip` | `[aria-current=true]` (đã có từ spec 002/005) ⇒ đã nhấn; dấu ✓ hiện có giữ |
| `sites/work/index.njk` | hộp trạng thái lọc / nút ✕ | viền 2 px `--arc-ink` / `.arc-btn--icon` | — |
| `project-detail.njk` | chip công nghệ | `.arc-chip` | — |
| `live-link.njk` | `variant=button` | `.arc-btn` | — (`variant=meta` giữ) |
| `profile.njk` | nút tải CV | `.arc-btn .arc-btn--solid` | — |
| `shared/404.njk` | chip "Popular tags" | `.arc-chip` | — |
| `sidebar/{categories,series,recent-work,popular,top-tags}.njk` | `<section data-widget>` | `.arc-widget` | không bóng, không nổi |
| như trên | `<h2>` widget | `.arc-label` + `<span aria-hidden>&gt; </span>` | — |
| `sidebar/categories.njk`, `series.njk` | mục đang xem | `.arc-list-current` + `<span aria-hidden>▶</span>` | `aria-current` giữ |
| `sidebar/top-tags.njk` | chip | `.arc-chip` | — |
| `sidebar/post-rail.njk` | khối series / share / back-to-top | `.arc-widget` + `.arc-label` / `.arc-btn--icon` | khối TOC **giữ nguyên** |
| `share.njk`, `base.njk` (back-to-top) | nút icon | `.arc-btn--icon` | — |
| `partials/prompt.njk` (mới) | dòng lệnh | `.arc-prompt` `.arc-typed` `.arc-caret` | chạy 1 lần |
| `base.njk` | `<body>` | `.arc-{{ site.key }}` (+ `.arc-grid` khi `arcDecor`) | — |

**Ngoài phạm vi (không gắn `arc-*`)**: `.prose` và mọi con, `toc.njk`, `reading-progress.njk`, `comments.njk`,
`carousel.njk`, phần nội dung `project-detail.njk` (`dl`, highlights, thân), nội dung `profile.njk` (trừ nút CV), khối TOC
trong `post-rail.njk`, nút đóng hộp thoại ảnh `/portfolio/`.

## 4. Mốc ngân sách

| Site | gzip `main.css` mốc (đo trên `main` trước implement) | Trần sau 006 | Font |
|------|------------------------------------------------------|-------------|------|
| blog / work / about | `BASE[k]` ghi trong `lib/verify-arcade.js` (tham khảo 2026-12-18, trước 004: blog 11 829 B gzip / 69 481 B thô) | `BASE[k] + 4096` B | ≤ 16 384 B, 1 file |
