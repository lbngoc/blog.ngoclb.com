# UI Contract: vỏ arcade cho blog / work / about

Tham chiếu: spec 004 ui-contract §8 (hub) — các giá trị chung (viền, bóng, nổi/lún, `--c`) **giống hệt**; bảng dưới chỉ
ghi phần 3 site. Ánh xạ class: [data-model §3](../data-model.md).

## 1. Head và body (mọi trang 3 site)

```html
<link rel="preload" href="/assets/fonts/jbm-700.woff2?v=<hash>" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/main.css?v=<hash>">
…
<body class="… arc-{blog|work|about}[ arc-grid]">
```

- `?v=<hash>` của preload **bằng** `?v=` trong `url()` của `@font-face` trong `main.css`.
- `arc-grid` chỉ khi trang có `arcDecor` (data-model §2).

## 2. Thành phần

Quy tắc chung: phần tử nhận `arc-*` bỏ utility Tailwind trùng thuộc tính (viền, bo, nền, bóng, màu chữ, hover nền) —
utility ở layer cao hơn sẽ đè (research R2). Utility bố cục giữ.

| Thành phần | Yêu cầu |
|-----------|---------|
| Card bài / project | `.arc-card .arc-card--media` (bỏ padding / gap có sẵn của `.arc-card` để ảnh tràn mép); viền 3 px `--arc-ink`, bo 14 px, nền `--arc-card`, `box-shadow: 6px 6px 0 var(--c)`; hover hoặc có con `:focus-visible` ⇒ `translate(-2px,-2px)` + bóng 9 px; `:active` ⇒ `translate(6px,6px)` + bóng 0; chip `:hover` nổi 1 px (bóng 3 px); transition ≤ 0.12 s. Không thêm link / `tabindex`. Ảnh bìa bo theo góc trong |
| Card bảng tin `/portfolio/` (`--flat`) | như card nhưng bóng 4 px, nổi 1 px + bóng 6 px, lún 4 px |
| Chế độ list | bóng 3 px, nổi 1 px; khoảng cách giữa card ≥ bóng + 4 px |
| Chip | chữ mono 700 `.75rem`, viền 2 px `--arc-ink`, bo 6 px, nền `--arc-card`, bóng `2px 2px 0 var(--arc-ink)`; `:active` lún 2 px + bóng 0; vùng chạm ≥ 24 px cao (chip trong card), ≥ 44 px (bộ lọc, phân trang) |
| Chip / nút đang chọn | `[aria-current]:not([aria-current=false])` hoặc `[aria-pressed=true]`: nền `--c`, chữ `--on-c`, `translate(2px,2px)`, bóng 0 |
| Nút chữ `.arc-btn` | mono 700, viền 2 px `--arc-ink`, bo 10 px, bóng 3 px `--arc-ink`, `:active` lún 3 px; min 44 px cao |
| Nút icon `.arc-btn--icon` | 44 × 44 px (ghi đè `padding` của `.arc-btn` 004 về 0), icon 20 px |
| Nút chính `.arc-btn--solid` | như `.arc-btn`, nền `--c`, chữ `--on-c` |
| Card chứa chip | bấm chip ⇒ chỉ chip lún, card đứng yên (`:has(.arc-chip:active)`); nút `.arc-btn` trong card cũng vậy (`:has(.arc-btn:active)`) |
| Header | viền dưới 2 px `--arc-ink`; menu mono uppercase `.8rem` tracking `.08em`; mục hiện tại: `<span aria-hidden="true">▶</span>` + gạch dưới 2 px `--c` (offset 6 px) |
| Footer | viền trên 2 px `--arc-ink`; social = `.arc-btn--icon`, nhãn `sr-only` giữ |
| Widget sidebar | viền 1 px `--arc-ink`, bo 10 px, padding 1 rem, **không** bóng / transform; `<h2>` mono chữ thường `.8rem` với `<span aria-hidden="true">&gt; </span>` màu `--c`; mục đang xem trong danh sách: `▶` (`aria-hidden`) + đậm + viền trái 2 px `--c` |
| Hàng chip cuộn ngang (mobile `/portfolio/`) | `padding-bottom` ≥ 8 px để bóng + lún 2 px không bị cắt |
| Lưới nền (`.arc-grid`) | `background-image` 2 lớp `linear-gradient` 1 px, ô 32 px, màu primary alpha ≤ .07 light / .08 dark; nền dưới card / header / widget đặc (`--arc-card` hoặc nền trang) |
| Dòng lệnh (`partials/prompt.njk`) | ngay trên h1; `aria-hidden="true"`; mono 700 `.9rem`, màu `--c`; `> ` + lệnh + con trỏ khối; cao 1 dòng cố định; gõ `steps(n)` ≤ 1.1 s sau 0.2 s, 1 lần; con trỏ nháy ≤ 4 lần rồi đứng yên; `n > 32` ⇒ không gõ, ellipsis |
| Focus | `:focus-visible` outline 3 px màu `--c`, offset 3 px — không bị bóng che (outline ngoài bóng) |

## 3. Tương phản (cả 2 theme, cả 3 site)

| Cặp | Ngưỡng |
|-----|-------|
| `--on-c` trên `--c` (chip/nút đang chọn, nhãn) | ≥ 4.5:1 |
| chữ mono trên `--arc-card` / nền trang | ≥ 4.5:1 |
| `--arc-ink` (viền nút / chip) trên nền trang | ≥ 3:1 |
| dòng lệnh `--c` trên nền trang (+ lưới) | ≥ 4.5:1 — about dark `neutral-400` trên `neutral-950` ≈ 7.6:1; work light accent-600 trên trắng ≈ 5.2:1 |

## 4. Chế độ

| Chế độ | Hành vi |
|-------|---------|
| `prefers-reduced-motion: reduce` | 0 animation / transition; dòng lệnh hiện đủ; con trỏ đứng yên; không translate khi hover / active |
| `forced-colors: active` | bỏ `box-shadow`, `background-image` lưới; viền dùng `CanvasText` / `ButtonText`; trạng thái chọn: `Highlight` / `HighlightText`; focus `Highlight` |
| `print` | bỏ bóng, lưới, dòng lệnh; header / footer ẩn như hiện tại |
| Tắt JS | trình bày đầy đủ (chỉ CSS); nút Alpine cư xử như trước spec |

## 5. Không đổi (FR-004, FR-020, FR-021, FR-022)

- DOM của vùng đọc: `.prose`, TOC (cả khối TOC trong rail), tiến độ đọc, `#comments`, carousel ảnh, nội dung project /
  about — không thêm, bớt class.
- `arcade.css`, `hub.css`, template hub (004): không đổi. Output hub chỉ đổi chuỗi `?v=` (build-contract §2).
- Thứ tự phần tử, chữ hiển thị (trừ phần `aria-hidden` mới), thuộc tính ARIA hiện có, `href`, `rel`, `x-*` hành vi.
- Tên truy cập của mọi link / nút.
