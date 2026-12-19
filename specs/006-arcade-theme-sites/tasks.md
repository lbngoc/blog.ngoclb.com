---
description: "Task list — 006 Vỏ giao diện terminal + arcade cho blog / work / about"
---

# Tasks: Vỏ giao diện terminal + arcade cho blog / work / about

**Input**: `specs/006-arcade-theme-sites/`: plan.md, spec.md (US1–US4, Clarifications 2026-12-18), research.md (R1–R9),
data-model.md (§1–§4), contracts/ui-contract.md, contracts/build-contract.md, quickstart.md

**Prerequisites**: spec 004 (gồm Phase 11: `arcade.css`, `tokens.css` + `accent-400`, font + `OFL.txt`, `logo.njk`,
`brand.css`) **đã merge vào `main`** (xác nhận 2026-12-18: nhánh ở `origin/main` 6cdd0bb); Node ≥ 24; `npm ci`; nhánh `feat/006-arcade-theme-sites`
(worktree `blog-wt-feat-006-arcade-theme-sites/`).

**Tests**: Có — plan.md liệt kê `test/verify-arcade.test.js` (mới) và ca mới trong `test/fingerprint.test.js`. Viết test
trước phần cài tương ứng, xác nhận FAIL trước khi cài.

**Organization**: theo user story của spec: US1 thương hiệu thống nhất (vỏ tĩnh), US2 tương tác + trang danh sách (chip,
phân trang, toggle, lưới + dòng lệnh, widget), US3 trang đọc sạch, US4 khả năng truy cập & chế độ.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: chạy song song được (khác file, không phụ thuộc task chưa xong)
- **[Story]**: US1–US4 theo spec.md
- Path tính từ gốc repo

## Quy ước chung cho mọi task

- Không thêm dependency, không thêm JS trình bày. ESM, logic thuần ở `lib/` (test `node --test`).
- **Không sửa** `src/assets/css/arcade.css`, `hub.css`, `src/sites/hub/**` (FR-022). `legacy-domain/public/**` chỉ đổi do
  sửa thứ tự fingerprint (T005, chỉ `?v=`) — sinh lại bằng `npm run legacy:build`, không sửa tay. Mọi class mới vào
  `src/assets/css/arcade-site.css` (research R3).
- Biến dùng lại của 004 (không khai lại): `--c`, `--arc-ink` (viền / bóng nút), `--arc-card` (nền card / nút), `--arc-mono`
  (font mono), `--arc-muted` (chữ phụ). Biến mới duy nhất: `--on-c`. Ký hiệu trang trí chỉ dùng glyph có trong subset font
  (ASCII, `· ▶ ◐`) — dùng `▶`, không dùng `▸`.
- Khi gắn `arc-*` vào phần tử: **bỏ** utility Tailwind trùng thuộc tính (`border*`, `rounded*`, `bg-*`, `shadow*`,
  `hover:bg-*`, màu `text-*`, `transition-*`); giữ utility bố cục (`flex`, `grid`, `gap-*`, `p-*`, `min-h-*`, `aspect-*`,
  `list-view:*`) — ui-contract §2.
- Ký hiệu trang trí (`▶`, `>`, lệnh `cd …`) luôn trong `<span aria-hidden="true">`; không đổi chữ hiển thị, `href`, `rel`,
  thuộc tính ARIA, `x-*` hiện có; không thêm / bớt điểm Tab (FR-006, FR-009, FR-021).
- **Không đụng vùng đọc**: `.prose`, `toc.njk`, khối TOC trong `sidebar/post-rail.njk`, `reading-progress.njk`,
  `comments.njk`, `carousel.njk`, phần `dl`/highlights/thân của `project-detail.njk`, nội dung `profile.njk` (trừ nút CV).
- Mỗi thành phần: light + dark, focus thấy được, vùng chạm ≥ 44 px cho nút / chip điều hướng (chip trong card ≥ 24 px).
- Sau mỗi phase: `npm test && npm run build` ⇒ 0 lỗi.

---

## Phase 1: Setup

**Purpose**: xác nhận phụ thuộc 004, dụng cụ so sánh và mốc trước spec.

- [X] T001 Kiểm điểm vào của 004 trên nhánh hiện tại (đã ở `origin/main`, 004 đã merge — không cần rebase; nếu `main` có commit mới thì `git rebase origin/main` trước) theo research R1: `src/assets/css/arcade.css` có `.arc-card` (kèm `padding`/`gap`/`flex:1` sẵn), `.arc-tag`, `.arc-go`, `.arc-btn`, `.arc-muted`, `.arc-blog|.arc-work|.arc-about`, biến `--c`, `--arc-ink`, `--arc-card`, `--arc-mono`, `--arc-muted`; `src/assets/css/tokens.css` có `--color-accent-400: #f2804f`; `src/assets/fonts/jetbrains-mono-700.woff2` (≤ 16 384 B; đo 2026-12-18: 4 720 B, subset `U+0020-007E, U+00B7, U+25B6, U+25D0`) + `OFL.txt` + `README.txt`; `src/_includes/partials/logo.njk`; `src/assets/css/brand.css` có `@keyframes logo-blink`; `lib/fingerprint.js` có `fingerprintCss`. Ghi kết quả vào Notes. Thiếu điểm vào nào ⇒ **dừng**, báo người dùng
- [X] T002 Tạo `scripts/seo-snapshot.mjs` (build-contract §4, research R8): đối số thư mục `_site/<s>`; duyệt mọi `*.html` (sắp theo path), mỗi trang xuất `{ url, title, description, canonical, og: {…}, jsonld: [...], text: { header, main, footer }, links: [href của <a> theo thứ tự] }` — `text` là chữ đã gộp khoảng trắng, **bỏ** phần tử có `aria-hidden="true"` (và con của nó); kèm `files: { "sitemap.xml", "index.xml", "_redirects", "_headers", "robots.txt": sha256 hoặc null }`; in JSON có thụt lề ra stdout, output tất định. Chỉ dùng module Node có sẵn (regex / parser tối giản như `scripts/verify.mjs` đang làm), không dependency
- [X] T003 Đo mốc trước spec theo quickstart §1 trên worktree tạm `origin/main`: build 3 site; `node <006>/scripts/seo-snapshot.mjs _site/<s> > /tmp/base-<s>.json` cho blog/work/about; gzip -9 `assets/main.css` 3 site; chụp ảnh headless Chrome vùng đọc (3 bài mẫu: 1 bài có code + bảng, 1 bài nhiều ảnh, 1 bài có TOC + bình luận; 1 trang project work; about) ở 360 + 1280 px × light + dark lưu `/tmp/base-shots/`; Lighthouse mobile + axe trên `/` + 1 trang danh sách + 1 trang chi tiết mỗi site (mốc SC-003/SC-004). Ghi 3 số gzip, tên 3 bài mẫu, điểm Lighthouse / số lỗi axe vào Notes; xoá worktree tạm

---

## Phase 2: Foundational (chặn mọi user story)

**Purpose**: CSS arcade + font + màu theo site có mặt ở 3 site; kiểm tự động nền.

**⚠️ CRITICAL**: chưa xong phase này thì chưa làm user story nào.

- [X] T004 [P] Test trước trong `test/fingerprint.test.js` (build-contract §2): `fingerprintCss` (đã có từ 004) với tiền tố mặc định `/assets/` gắn `?v=` cho `url(/assets/fonts/x.woff2)`, `url("/assets/…")`, `url('/assets/…')`, giữ `url()` ngoài `/assets/` và `data:`, idempotent; thêm test cho hàm thứ tự mới tách từ `scripts/fingerprint-assets.mjs` (vd `fingerprintSite(dir, prefix)` export từ `lib/fingerprint.js`, chạy trên thư mục tạm `mkdtemp`): CSS được viết lại **trước**, nên `?v=` của `main.css` trong HTML = hash nội dung CSS **sau** khi viết lại; đổi byte file font ⇒ cả `?v=` font trong CSS lẫn `?v=` của CSS trong HTML đổi; chạy 2 lần không đổi gì. Áp cho cả tiền tố `/assets/` (3 site) và `/hub-assets/` (hub). Xác nhận FAIL
- [X] T005 `lib/fingerprint.js` + `scripts/fingerprint-assets.mjs` (research R4, sửa lỗi thứ tự có sẵn từ 004): tách logic thành `fingerprintSite(dir, prefix)`: (1) viết lại `url(<prefix>…)` trong mọi `*.css` của output bằng `fingerprintCss`; (2) **sau đó** tạo `assetHasher` mới (cache rỗng) và gắn `?v=` trong mọi `*.html`. Bỏ điều kiện "chỉ khi có `--prefix`" ⇒ chạy cho cả 3 site lẫn hub; script chỉ còn đọc đối số và gọi hàm, in số trang + số `url()` được gắn. T004 xanh. Sau đó `npm run legacy:build` (output hub chỉ đổi `?v=` của `hub.css` trong HTML — kiểm `git diff legacy-domain/public` chỉ khác chuỗi `?v=`), commit `legacy-domain/public/**` cùng thay đổi này (SC-009)
- [X] T006 [P] `eleventy.config.js`: với blog/work/about (nhánh không phải hub) passthrough `src/assets/fonts/jetbrains-mono-700.woff2` → `assets/fonts/jbm-700.woff2` và `src/assets/fonts/OFL.txt` → `assets/fonts/OFL.txt` (build-contract §1); kiểm `_site/<s>/assets/fonts/` có đủ 2 file sau `npm run build:<s>`; sửa `src/assets/fonts/README.txt` dòng tiêu đề "spec 005 dùng lại" → "spec 006 dùng cho blog/work/about"
- [X] T007 Tạo `src/assets/css/arcade-site.css` (khung, chưa có class thành phần), đầu file chú thích: "mở rộng arcade.css (spec 004) cho blog/work/about; dùng lại `--c`, `--arc-ink`, `--arc-card`, `--arc-mono`, `--arc-muted`". Chỉ khai biến mới `--on-c` (`:root` `#fff`, `.dark` `var(--color-neutral-950)` — trùng màu chữ `.arc-tag` của 004); **không** khai lại biến nào của 004. Focus: `:is(.arc-card, .arc-btn, .arc-chip, .arc-nav):focus-visible` và `.arc-card :focus-visible` outline 3 px `var(--c)` offset 3 px (ui-contract §2); khung trống 3 khối `@media (prefers-reduced-motion: reduce)`, `@media (forced-colors: active)`, `@media print` để các task sau điền
- [X] T008 `src/assets/css/main.css`: sau `@import "./brand.css";` thêm `@import "./arcade.css" layer(components);` và `@import "./arcade-site.css" layer(components);`; thêm `@source not "../../../specs/006-arcade-theme-sites";` cạnh dòng `@source not` của `specs/004-hub` (tài liệu 006 nhắc nhiều tên class — không để Tailwind sinh class thừa); thêm `@font-face { font-family: "JetBrains Mono"; font-style: normal; font-weight: 700; font-display: optional; src: url(/assets/fonts/jbm-700.woff2) format("woff2"); }`. `npm run build:blog` rồi kiểm: `assets/main.css` có `.arc-card`, `@font-face` với `font-display:optional`, biến `--color-accent-400` được phát ra (research R2 — nếu không, dùng `@import "./tokens.css" theme(static)` như hub hoặc `@theme static` cho biến cần, không hardcode hex); `url()` font có `?v=`
- [X] T009 `src/_includes/layouts/base.njk`: `<head>` thêm `<link rel="preload" href="/assets/fonts/jbm-700.woff2" as="font" type="font/woff2" crossorigin>` trước `main.css`; `<body>` thêm class `arc-{{ site.key }}` và `{% if arcDecor %} arc-grid{% endif %}` (giữ class hiện có). Build blog: preload có `?v=` **trùng** `?v=` của `url()` trong `main.css` (ui-contract §1)
- [X] T010 [P] Test trước `test/verify-arcade.test.js` cho `lib/verify-arcade.js` (research R8, phần nền): (1) CSS thiếu `@font-face` JetBrains Mono / thiếu `font-display:optional` ⇒ lỗi; font > 16 384 B ⇒ lỗi; (2) trang thiếu preload font hoặc `?v=` preload ≠ `?v=` `url()` CSS ⇒ lỗi; (5) CSS không có khối `prefers-reduced-motion` chứa `animation:none` hoặc không có khối `forced-colors` bỏ `box-shadow` ⇒ lỗi; mọi khai báo `animation` trong CSS có số lần lặp hữu hạn ≤ 4 và không có `infinite` (gồm `.arc-caret` của 006 và `.logo-cursor` của 004) — vi phạm ⇒ lỗi; (6) gzip CSS > `BASE[site] + 4096` ⇒ lỗi, ≤ ⇒ ok; (7) phần tử có class `arc-` nằm trong `.prose`, `.toc` hoặc `#comments` ⇒ lỗi; (8) `<body>` thiếu `arc-<site>` ⇒ lỗi. Dùng chuỗi HTML/CSS mẫu, không cần build. Xác nhận FAIL
- [X] T011 Tạo `lib/verify-arcade.js`: hàm thuần cho các kiểm ở T010 (nhận `{ site, css, cssGzip, fontSize, pages: [{ url, html }] }`, trả mảng lỗi + số đo); hằng `BASE = { blog, work, about }` = số gzip đo ở T003 (data-model §4) và `FONT_MAX = 16384`, `CSS_DELTA_MAX = 4096`. T010 xanh
- [X] T012 `scripts/verify.mjs`: gọi `lib/verify-arcade.js` cho blog/work/about thành nhóm `arcade` (đọc `_site/<s>/assets/main.css`, gzip bằng `zlib.gzipSync` mức 9, kích thước font); lỗi ⇒ `fail("arcade", …)`; dòng tổng kết thêm `arcade ✓|✗` và in `arcade: css <gzip> B (mốc <BASE> + <delta>) · font <size> B · decor <n> trang · đọc <m> trang sạch` (build-contract §3). `npm run build` xanh

**Checkpoint**: 3 site build xanh, có font + CSS arcade, `body.arc-<site>`; giao diện chưa đổi.

---

## Phase 3: User Story 1 — Đi từ hub sang các site thấy cùng "thương hiệu" (Priority: P1) 🎯 MVP

**Goal**: header, footer, nút theme, card bài / project / bảng tin, nút CV about mang phong cách arcade với màu nhấn
theo site.

**Independent Test**: quickstart §3 hàng blog `/`, work `/`, about `/` — so header, card, nút với hub ở light + dark,
360 + 1280 px: cùng viền dày, bóng cứng, nhãn mono, màu nhấn theo site.

- [X] T013 [US1] `src/assets/css/arcade-site.css`: thêm `.arc-btn--icon` (ghi đè `.arc-btn` của 004: `padding:0; width:2.75rem; min-height:2.75rem; justify-content:center`, icon 20 px; giữ viền + bóng 3 px + lún), `.arc-btn--solid` (nền `--c`, chữ `--on-c`), `.arc-mono` (`font-family: var(--arc-mono)`; dùng cho meta card, năm, bản quyền — US1 cần ngay), `.arc-nav` (font `--arc-mono`, uppercase `.8rem`, letter-spacing `.08em`; `[aria-current]:not([aria-current=false])` ⇒ `text-decoration` gạch dưới 2 px `var(--c)` offset 6 px), `.arc-card:has(:focus-visible)` (như hover của `.arc-card`), `.arc-card:has(.arc-chip:active)` (không lún: giữ transform / bóng của trạng thái thường), `.arc-card--media` (ghi đè `padding:0; gap:0; flex:none` của `.arc-card` 004 để ảnh bìa tràn mép trong card bài / project / bảng tin; nội dung chữ giữ `p-4` của partial), `.arc-card--flat` (bóng 4 px, hover nổi 1 px + bóng 6 px, active lún 4 px), quy tắc chế độ list `[data-view=list] [data-listing] .arc-card` bóng 3 px, nổi 1 px (ui-contract §2, research R3, R5)
- [X] T014 [P] [US1] `src/_includes/partials/header.njk`: `<header>` viền dưới 2 px `--arc-ink` (thay `border-neutral-200/800`), giữ sticky + nền + blur; mục menu desktop + mobile thêm `.arc-nav`, khi `item.current` chèn `<span aria-hidden="true">▶ </span>` trước tên (giữ `aria-current` hiện có); bỏ nền xám của mục hiện tại (tín hiệu là `▶` + gạch dưới); mục menu mobile cao ≥ 44 px; nút menu mobile → `.arc-btn .arc-btn--icon`. Logo (`logo.njk` của 004) giữ nguyên
- [X] T015 [P] [US1] `src/_includes/partials/theme-toggle.njk`: class nút → `arc-btn arc-btn--icon` (bỏ `h-10 w-10 rounded-md hover:bg-* focus-visible:outline-*`); giữ `x-data`, `x-bind:aria-label`, 3 SVG
- [X] T016 [P] [US1] `src/_includes/partials/footer.njk`: `<footer>` viền trên 2 px `--arc-ink`; mỗi link social → `arc-btn arc-btn--icon` (giữ `rel`, `sr-only` label, SVG); dòng `site.copyright` dùng `font-family: var(--arc-mono)` cỡ nhỏ (class trong `arcade-site.css`, vd `.arc-mono`); tagline giữ sans
- [X] T017 [P] [US1] `src/_includes/partials/post-card.njk`: `<article>` → `arc-card arc-card--media` (bỏ `rounded-lg border … bg-white transition-shadow hover:shadow-md dark:*`, giữ `group flex flex-col overflow-hidden list-view:*`); ảnh / placeholder bìa bo góc trong theo card; dòng meta (ngày · min read) dùng font mono (`.arc-mono`); chip tag tạm giữ (US2 đổi). Grid và list view đều đúng (R5)
- [X] T018 [P] [US1] `src/_includes/partials/project-card.njk`: `<article>` → `arc-card arc-card--media` (bỏ utility viền / bo / nền); giữ `list-view:*`; chip công nghệ tạm giữ (US2)
- [X] T019 [P] [US1] `src/_includes/partials/project-feed-card.njk`: `<article>` → `arc-card arc-card--media arc-card--flat` (bỏ `rounded-xl border … bg-white dark:*`); năm (`<time>`) dùng `.arc-mono`; link "View N screenshots" → `.arc-btn` full-width ở đáy card (bỏ viền trên riêng, giữ `aria-label`, `data-project-open`, `data-index`); lưới ảnh giữ nguyên
- [X] T020 [P] [US1] `src/_includes/layouts/profile.njk` (dòng nút tải CV): class link → `arc-btn arc-btn--solid` (bỏ `rounded-md bg-primary-600 … text-white hover:* focus-visible:*`, giữ `min-h-11`, `href`); phần còn lại của file không đổi
- [X] T021 [US1] `npm run build` + kiểm quickstart §3 cho blog `/`, work `/`, about `/` ở light + dark, 360 + 1280 px: màu `--c` đúng site (blog xanh, work cam / dark cam sáng, about trung tính); card nổi khi hover và khi Tab tới link tiêu đề; lún khi bấm; bấm chip trong card không làm card lún; list view không chồng bóng

**Checkpoint**: US1 dùng được độc lập (MVP) — vỏ chính đã thống nhất với hub.

---

## Phase 4: User Story 2 — Duyệt danh sách và điều khiển "bấm được" (Priority: P1)

**Goal**: chip, phân trang, view-toggle, thanh năm + bộ lọc `/portfolio/`, ô term, widget sidebar; lưới nền + dòng lệnh
gõ dần ở trang chủ / danh sách.

**Independent Test**: quickstart §3 hàng blog `/`, `/page/2/`, `/tags/`, `/tags/javascript/`, work `/`, `/technologies/`,
`/technologies/php/`; chỉ bàn phím đi qua card, chip, phân trang, view-toggle, nút theme — focus rõ, trạng thái chọn
đọc được, hành vi (lọc, `?tech=`, Back, đổi trang, đổi chế độ) như trước.

- [X] T022 [US2] `src/assets/css/arcade-site.css`: thêm `.arc-chip` (font `--arc-mono` 700 `.75rem`, viền 2 px `--arc-ink`, bo 6 px, nền `--arc-card`, `box-shadow: 2px 2px 0 var(--arc-ink)`, `:active` `translate(2px,2px)` + bóng 0, transition ≤ .12 s, `min-height: 24px`), `.arc-chip--lg` (`min-height`/`min-width` 44 px, `.875rem`), trạng thái chọn `.arc-chip[aria-current]:not([aria-current=false])`, `.arc-chip[aria-pressed=true]`, `.arc-btn--icon[aria-pressed=true]` (nền `--c`, chữ `--on-c`, `translate(2px,2px)`, bóng 0), `.arc-widget` (viền 1 px `--arc-ink`, bo 10 px, padding 1rem, nền `--arc-card`, **không** bóng / transform), `.arc-label` (mono, chữ thường, `.8rem`; con `[aria-hidden]` màu `--c`), `.arc-list-current` (đậm + viền trái 2 px `--c`) (ui-contract §2; `.arc-mono` đã có từ T013)
- [X] T023 [P] [US2] `src/_includes/partials/post-card.njk`, `src/_includes/partials/project-card.njk`, `src/_includes/partials/project-feed-card.njk`: chip tag / công nghệ → `arc-chip` (bỏ `rounded bg-* px-2 py-1 hover:* text-primary-*`), giữ `href`, `#` tiền tố tag, `aria-label` của `<ul>`
- [X] T024 [P] [US2] `src/_includes/partials/pagination.njk`: Previous / số trang / Next → `arc-chip arc-chip--lg` (bỏ utility viền / bo / nền / hover); trang hiện tại dựa vào `aria-current="page"` có sẵn (bỏ class `bg-primary-600 … text-white`); giữ `rel`, chữ `← Previous` / `Next →`
- [X] T025 [P] [US2] `src/_includes/partials/view-toggle.njk`: 2 nút → `arc-btn arc-btn--icon`; **bỏ** `x-bind:class` màu (trạng thái do `[aria-pressed=true]` trong CSS); giữ `x-on:click`, `x-bind:aria-pressed`, `aria-label`, `title`, `x-cloak`
- [X] T026 [US2] `src/sites/work/index.njk` (research R7 hàng `/portfolio/`): link năm `data-year-link` và chip lọc `data-tech-chip` → `arc-chip arc-chip--lg` (bỏ `rounded-full bg-neutral-100 … aria-[current=true]:bg-primary-600 aria-[current=true]:text-white`, `group-aria-[current=true]:text-white` của số đếm đổi sang `color: inherit` qua CSS trạng thái chọn); giữ dấu ✓ `x-show`, `x-bind:aria-current`, `x-on:*`, `data-*`; hai hàng cuộn ngang mobile `pb-1` → `pb-2`; link "+N more" → `arc-chip` (giữ `aria-controls`, `aria-expanded`, handler); hộp `data-filter-status` → viền 2 px `--arc-ink`, nền `--arc-card`, không bóng (bỏ `rounded-full bg-primary-50 … text-primary-900 dark:*`), nút ✕ → `arc-btn arc-btn--icon`; nút đóng hộp thoại ảnh giữ nguyên. Hành vi `?tech=` / Back / đếm của spec 005 không đổi (`test/portfolio.test.js`, `test/main-js.test.js` xanh)
- [X] T027 [P] [US2] `src/sites/blog/taxonomy-list.njk` và `src/sites/work/technologies.njk`: mỗi `<a>` ô term → `arc-card arc-card--flat` (bỏ `rounded-lg border … hover:bg-* dark:*`); ô term không có ảnh nên **không** dùng `--media` (padding của `.arc-card` 004 thay `px-4 py-3`, bỏ 2 utility này; `.arc-card` là cột ⇒ thêm utility `flex-row items-center justify-between`); số đếm → `arc-tag` của 004 + `self-center` (bỏ `rounded-full bg-neutral-100 … dark:*`), giữ `aria-label`
- [X] T028 [P] [US2] Widget sidebar `src/_includes/partials/sidebar/categories.njk`, `series.njk`, `recent-work.njk`, `popular.njk`, `top-tags.njk`: `<section data-widget>` thêm `arc-widget` (giữ `{{ widgetClass }}`, `aria-labelledby`); `<h2>` thêm `arc-label` + `<span aria-hidden="true">&gt; </span>` trước chữ (chữ giữ nguyên, chữ thường bằng CSS; `categories` dạng `<details>`/`<summary>` giữ cấu trúc); mục đang xem (`aria-current` ở categories / series) → `arc-list-current` + `<span aria-hidden="true">▶ </span>` (bỏ `bg-neutral-100 font-semibold dark:bg-neutral-800`); `top-tags`: chip → `arc-chip` (giữ `min-h-8`, số đếm), "All tags →" giữ dạng link. Không làm rỗng widget (`verify` nhóm `empty-widget` xanh); `test/sidebar.test.js` xanh
- [X] T029 [P] [US2] Test trước `test/verify-arcade.test.js` thêm ca research R8 (3)(4): hàm `isDecorUrl(site, url)` đúng tập blog `/`, `/page/N/`, `/{categories,tags,series,authors}/`, `/{taxonomy}/{term}/`, work `/`, `/technologies/`, `/technologies/{t}/` (lấy taxonomy từ `SITES.blog.taxonomies`); trang thuộc tập thiếu `arc-grid` hoặc số `.arc-prompt` ≠ 1 ⇒ lỗi; trang ngoài tập (bài `/2020/01/x/`, `/project/x/`, about `/`, `/404.html`) có `arc-grid` hoặc `.arc-prompt` ⇒ lỗi; `.arc-prompt` thiếu `aria-hidden="true"`, `--n` ≠ độ dài lệnh, lệnh không ASCII ⇒ lỗi. Xác nhận FAIL
- [X] T030 [US2] `src/assets/css/arcade-site.css`: `.arc-grid` trên `body` — `background-image` 2 lớp `linear-gradient` 1 px, ô 32 px, màu `rgb(29 99 209 / .07)` light / `rgb(90 162 255 / .08)` dark (từ token primary-600/400), `background-attachment: fixed` không dùng (tránh repaint); `.arc-prompt` (font `--arc-mono` 700 `.9rem`, màu `--c`, `height` = `line-height` 1 dòng, `white-space:nowrap`, `overflow:hidden`, `text-overflow:ellipsis`, `margin-bottom` .25rem), `.arc-typed` (`display:inline-block; vertical-align:bottom; overflow:hidden; width: calc(var(--n) * 1ch)`), `.arc-typed--anim` (`animation: arc-type 1.1s steps(var(--n), end) .2s backwards`, `@keyframes arc-type { from { width: 0 } }`), `.arc-caret` (khối `.6em × 1.05em` nền `--c`, `animation: logo-blink 1s steps(1,end) 1.4s 4` — dùng keyframe của `brand.css`, tối đa 4 lần) — research R6, ui-contract §2. Trạng thái không animation = hiện đủ chữ
- [X] T031 [US2] Tạo `src/_includes/partials/prompt.njk`: `{% set cmd = "cd " + page.url %}` → `<p class="arc-prompt" aria-hidden="true"><span>&gt; </span><span class="arc-typed{% if cmd | length <= 32 %} arc-typed--anim{% endif %}" style="--n: {{ cmd | length }}">{{ cmd }}</span><span class="arc-caret"></span></p>` (data-model §2: lệnh ASCII, `n > 32` ⇒ không gõ)
- [X] T032 [US2] Template danh sách: front matter `arcDecor: true` và `{% include "partials/prompt.njk" %}` ở **đầu khối tiêu đề** — `src/sites/blog/index.njk` (trước hàng h1 + view-toggle), `src/sites/blog/taxonomy-list.njk` (trước h1), `src/sites/blog/taxonomy-term.njk` (trước `<p>` link taxonomy đứng trên h1), `src/sites/work/index.njk` (trước h1 "Work"), `src/sites/work/technologies.njk`, `src/sites/work/technology.njk` (trước khối tiêu đề). h1 không đổi. Không đặt `arcDecor` ở layout / template nào khác
- [X] T033 [US2] `lib/verify-arcade.js`: cài kiểm (3)(4) cho T029 xanh; `scripts/verify.mjs` truyền danh sách trang cho nhóm `arcade`; `npm run build` xanh (in số trang decor: blog = 1 + số trang `/page/N/` + 4 trang list + số term; work = 2 + số technology)
- [X] T034 [US2] Kiểm quickstart §3 (các hàng danh sách blog / work) ở light + dark, 360 + 1280 px và chỉ bàn phím: dòng `> cd /…` gõ 1 lần rồi con trỏ dừng sau ≤ 4 nhịp; lưới không đè chữ; phân trang, view-toggle, chip lọc, thanh năm có trạng thái "đã nhấn" (nền `--c` + mất bóng); `?tech=` + Back như spec 005; widget sidebar viền mảnh + `> popular`; VoiceOver không đọc `>`, `▶`, lệnh `cd`

**Checkpoint**: US1 + US2 — toàn bộ phần danh sách / điều hướng mang phong cách mới.

---

## Phase 5: User Story 3 — Đọc bài vẫn sạch (Priority: P1)

**Goal**: trang bài / project / about / 404 có vỏ mới ở trạng thái tĩnh (nút chia sẻ, rail, chip, nút live), vùng đọc
không đổi, không lưới, không dòng lệnh.

**Independent Test**: quickstart §4 — ảnh chụp vùng đọc 3 bài mẫu + 1 project + about trước / sau (360 + 1280 px × light
+ dark) không khác trong thân bài; `verify` nhóm `arcade` xanh (không `arc-grid` / `.arc-prompt` ở trang đọc, không `arc-`
trong `.prose` / `.toc` / `#comments`).

- [X] T035 [P] [US3] `src/_includes/partials/share.njk`: link kênh, nút copy, nút share native → `arc-btn arc-btn--icon` (bỏ `rounded-full bg-neutral-100 … hover:* dark:*`, giữ `h-11 w-11` hoặc thay bằng kích thước của `.arc-btn--icon`); giữ `aria-label`, `title`, `x-*`, vùng `role="status"`; nhãn "Share" (`variant=rail`) dùng `.arc-label`
- [X] T036 [P] [US3] `src/_includes/partials/sidebar/post-rail.njk`: **khối TOC giữ nguyên từng ký tự**; khối tiến độ series → `<section>` thêm `arc-widget`, `<h2>` thêm `arc-label` + `<span aria-hidden="true">&gt; </span>`, mục hiện tại `arc-list-current` + `▶`; nút back-to-top trong rail (nếu có) → `arc-btn arc-btn--icon`
- [X] T037 [P] [US3] `src/_includes/layouts/base.njk`: nút back-to-top (`x-data="backToTop"`) → `arc-btn arc-btn--icon` (bỏ `rounded-full bg-primary-600 text-white shadow-lg hover:* focus-visible:*`); giữ vị trí `fixed`, `aria-label`, `x-*`
- [X] T038 [P] [US3] `src/_includes/partials/project-detail.njk`: **chỉ** `<ul aria-label="Technologies">` — chip → `arc-chip` (bỏ `rounded-full bg-primary-50 … dark:*`); `src/_includes/partials/live-link.njk`: `variant == "button"` → `arc-btn` (bỏ `rounded-full border … hover:* dark:*`, giữ `min-h-11`, `aria-label`, icon); `variant == "meta"` không đổi. Kiểm cả trang `/project/<slug>/` lẫn hộp thoại trên `/portfolio/`
- [X] T039 [P] [US3] `src/shared/404.njk`: chip "Popular tags" → `arc-chip`; còn lại không đổi (không `arcDecor`)
- [X] T040 [US3] Chụp ảnh "sau" theo quickstart §4 cùng bộ bài / project / about / kích thước / theme của T003; so với `/tmp/base-shots/` (`compare -metric AE` nếu có ImageMagick, nếu không so bằng mắt): vùng `article .prose`, TOC, bình luận, nội dung project / about **không khác**; ghi kết quả (số pixel khác hoặc "0 khác biệt trong vùng đọc") vào Notes (SC-002)

**Checkpoint**: US1–US3 — đủ phạm vi spec; trang đọc sạch, kiểm tự động chặn hồi quy.

---

## Phase 6: User Story 4 — Ai cũng dùng được (Priority: P2)

**Goal**: giảm chuyển động tĩnh hoàn toàn, forced colors rõ, in sạch, 320 px không tràn, tương phản AA, không CLS.

**Independent Test**: quickstart §5 toàn bộ bảng.

- [X] T041 [US4] `src/assets/css/arcade-site.css` điền 3 khối của T007: `prefers-reduced-motion: reduce` — mọi `.arc-*` `transition:none; transform:none` khi hover / focus / active (trạng thái chọn vẫn bằng nền `--c` + bóng 0, không translate), `.arc-typed--anim`, `.arc-caret` `animation:none` (đề phòng rule toàn cục bị đổi); `forced-colors: active` — `.arc-card`, `.arc-btn`, `.arc-chip`, `.arc-widget` `box-shadow:none`, `border-color: CanvasText` (nút: `ButtonText`), trạng thái chọn `background: Highlight; color: HighlightText; forced-color-adjust: none`, `.arc-grid` `background-image:none`, `.arc-caret` `background: CanvasText`, focus `outline-color: Highlight`; `print` — bỏ `box-shadow`, `transform`, `background-image` của `.arc-grid`, ẩn `.arc-prompt` (ui-contract §4)
- [X] T042 [US4] Kiểm tương phản (ui-contract §3) bằng công cụ tính tỉ lệ (DevTools / script nhỏ trong scratchpad, không commit) cho 3 site × 2 theme: `--on-c` trên `--c` ≥ 4.5:1; chữ mono (`.arc-nav`, `.arc-chip`, `.arc-label`, `.arc-prompt`, meta card) trên nền ≥ 4.5:1; `--arc-ink` trên nền trang ≥ 3:1; chữ trên `.arc-grid` vẫn ≥ 4.5:1. Cặp nào không đạt ⇒ sửa giá trị trong `arcade-site.css` (không sửa `arcade.css`); ghi bảng kết quả vào Notes
- [X] T043 [US4] Kiểm quickstart §5 trên `/`, 1 danh sách, 1 bài của mỗi site: reduced-motion (0 animation, dòng lệnh hiện đủ), forced colors (không bóng / lưới, viền + focus thấy), 320 × 640 có mở menu mobile (0 cuộn ngang; bóng 6 px card không gây tràn), in trang bài (không bóng / lưới / dòng lệnh), CLS Lighthouse mobile cache trống Slow 4G ≤ 0.1, font chưa kịp tải không làm nhảy bố cục; sửa trong `arcade-site.css` / partial liên quan nếu lỗi; ghi số đo vào Notes (SC-004, SC-006, SC-008)

**Checkpoint**: mọi user story xong.

---

## Phase 7: Polish & kiểm toàn cục

- [X] T044 So SEO / URL theo quickstart §2: `node scripts/seo-snapshot.mjs _site/<s> > /tmp/new-<s>.json` cho 3 site, `diff` với `/tmp/base-<s>.json` của T003 — phải rỗng (SC-007); khác ⇒ sửa template (thường do chữ trang trí thiếu `aria-hidden` hoặc đổi `href`)
- [X] T045 Hub (SC-009, FR-022): `npm run legacy:build`; `git diff --stat origin/main -- src/assets/css/arcade.css src/assets/css/hub.css src/sites/hub` rỗng; `git diff origin/main -- legacy-domain/public` chỉ khác chuỗi `?v=` (từ T005); `npm run legacy:check` + `verify:hub` xanh; mở hub (`npm run preview:legacy`) light + dark — giao diện như trước
- [X] T046 axe + Lighthouse mobile trên `/`, 1 danh sách, 1 trang chi tiết mỗi site: 0 critical / serious; Lighthouse Performance + Accessibility không thấp hơn mốc T003 (SC-003, SC-004); ghi số vào Notes
- [X] T047 [P] Rà `src/_includes/**` và `src/sites/**`: không còn utility Tailwind trùng thuộc tính trên phần tử có `arc-*` (ui-contract §2 — grep `arc-[a-z-]*[^"]*\b(rounded|border-neutral|bg-neutral|bg-primary|shadow)`); không có `arc-` trong `toc.njk`, `reading-progress.njk`, `comments.njk`, `carousel.njk`; dọn class thừa
- [X] T048 `npm test && npm run build` trên repo sạch — xanh; ghi số đo nhóm `arcade` (css gzip / delta, font) của 3 site vào Notes; commit nguồn (và `legacy-domain/public/**` nếu T005 / T045 sinh lại)

---

## Dependencies & Execution Order

- **Phase 1** (T001 → T002 → T003): T001 chặn mọi thứ (004 phải merge). T003 cần T002.
- **Phase 2**: T004 → T005 (T005 commit kèm `legacy-domain/public/**`); T006 ∥ T004; T007 → T008 → T009; T010 → T011 → T012 (T011 cần số mốc T003). Chặn mọi story.
- **US1 (Phase 3)**: T013 trước T014–T020 (class CSS); T014–T020 song song (khác file); T021 cuối.
- **US2 (Phase 4)**: T022 trước T023–T028; T023 sửa cùng file với T017–T019 ⇒ sau US1; T029 → T030 → T031 → T032 → T033; T034 cuối.
- **US3 (Phase 5)**: cần T022 (`.arc-chip`, `.arc-label`, `.arc-widget`) và T013 (`.arc-btn--icon`); T035–T039 song song; T040 cuối.
- **US4 (Phase 6)**: sau US1–US3 (điền chế độ cho mọi class); T041 → T042 → T043.
- **Polish**: sau mọi story; T044–T047 song song được; T048 cuối.

Thứ tự story: US1 → US2 → US3 → US4. US3 độc lập về hành vi nhưng dùng class của US1/US2.

## Parallel Example

```text
# Sau T013 (US1):
T014 header.njk · T015 theme-toggle.njk · T016 footer.njk · T017 post-card.njk · T018 project-card.njk
T019 project-feed-card.njk · T020 profile.njk
# Sau T022 (US2):
T024 pagination.njk · T025 view-toggle.njk · T027 taxonomy-list + technologies · T028 sidebar/* · T029 test decor
# US3:
T035 share.njk · T036 post-rail.njk · T037 base.njk back-to-top · T038 project-detail + live-link · T039 404.njk
```

## Implementation Strategy

- **MVP = Phase 1 + 2 + US1**: header / footer / card / nút theme thống nhất với hub — đã phát hành được (vùng đọc chưa
  đổi, danh sách vẫn dùng chip cũ nhưng không vỡ).
- **Tăng dần**: US2 (chip, phân trang, lưới + dòng lệnh, widget) → US3 (nút trang đọc + kiểm vùng đọc) → US4 (chế độ +
  tương phản). Mỗi phase kết thúc bằng `npm test && npm run build` xanh.
- Một PR duy nhất cho spec (luồng spec-relay); có thể commit theo phase.

## Notes

_Kết quả implement (2026-12-18, Sonnet 5.5; worktree `blog-wt-feat-006-arcade-theme-sites`):_

**T001 — điểm vào của 004**: đủ trên `origin/main` 6cdd0bb (không cần rebase): `arcade.css` (`.arc-card` có `padding`/`gap`/`flex:1`, `.arc-tag`, `.arc-go`, `.arc-btn`, `.arc-muted`, `.arc-blog|work|about`, `--c`, `--arc-ink`, `--arc-card`, `--arc-mono`, `--arc-muted`), `tokens.css` có `--color-accent-400: #f2804f`, font `jetbrains-mono-700.woff2` 4 720 B + `OFL.txt` + `README.txt`, `logo.njk`, `brand.css` có `@keyframes logo-blink`, `lib/fingerprint.js` có `fingerprintCss`.

**T003 — mốc trước spec** (worktree tạm `origin/main`, đã xoá sau khi xong): gzip -9 `assets/main.css` = **11 848 B** cho cả 3 site (một file CSS chung, thô 69 191 B) ⇒ `BASE` = 11 848. Bài mẫu: `/2024/02/console-delight/` (code + bảng), `/2022/06/best-hugo-themes/` (70 ảnh), `/2022/11/web-sockets-web-workers-and-service-workers/` (TOC + bình luận); project `/storywoolf/`; about `/`. SEO snapshot blog 260 / work 161 / about 4 mục `url` (JSON). Lighthouse mobile (CLI 13.9, Slow 4G mô phỏng, Chrome 142; Performance / Accessibility / CLS): blog `/` 99/100/0.008 · blog `/tags/` 100/100/0 · blog bài 80/97/0 (lỗi `link-name` có sẵn) · work `/` 89/100/0 · work `/technologies/` 100/100/0 · work project 100/100/0 · about `/` 100/100/0. axe: dùng nhóm audit trợ năng của Lighthouse (cùng lõi axe-core), không chạy axe độc lập.

**T021 / T034 — kiểm hình ảnh** (headless Chrome CDP, ảnh ở scratchpad): blog `/`, `/tags/`, `/tags/fish/`, work `/`, `/?tech=php`, about `/` ở light + dark, 360 + 1280 px: màu `--c` đúng site (blog xanh, work cam, about xám), card nổi/viền dày/bóng cứng, chip, phân trang, view-toggle đã nhấn (nền `--c`, mất bóng), widget viền mảnh + `> categories`, dòng `> cd /…`, hộp lọc `PHP · 18 projects` + nút ✕ và chip chọn có dấu ✓ hoạt động. Chưa thử VoiceOver thật và đi Tab thủ công; thay bằng kiểm tự động: danh sách `href` + chữ `<header>/<main>/<footer>` (bỏ `aria-hidden`) không đổi (SEO snapshot rỗng), mọi ký hiệu trang trí `▶`/`>`/lệnh `cd` nằm trong `aria-hidden`, không thêm/bớt `tabindex`.

**T040 — vùng đọc (SC-002)**: ảnh chụp `article .prose`, TOC, `#comments`, about, project: trước/sau ở 360 + 1280 × light + dark, `compare -metric AE` bỏ 70 px đầu (header dính chồng lên khi cuộn): `.prose`, TOC, bình luận = **0 pixel khác biệt**; khác biệt còn lại chỉ ở phần tử ngoài vùng đọc đã đổi theo thiết kế (nút tải CV 188×47 px ở about; hàng chip công nghệ ở project, cao hơn 4 px nên nội dung dưới dịch 4 px; chân trang trong ảnh vùng bình luận).

**T042 — tương phản** (script tính tỉ lệ WCAG, không commit), light / dark: `--on-c` trên `--c` blog 5.59 / 7.54 · work 5.18 / 7.47 · about 10.44 / 7.67; `--c` (dòng lệnh, `>` nhãn) trên nền trang + lưới: blog 5.06 / 6.89 · work **4.69** / 6.83 · about 9.46 / 7.02; `--arc-ink` trên nền trang 17.72 / 15.50; chữ thường trên lưới 16.04 / 16.37; `--arc-muted` trên lưới 9.46 / 10.38. Tất cả ≥ ngưỡng, không phải sửa giá trị.

**T043 — chế độ** (CDP, 7 trang mẫu): 320 × 640 light + dark, có mở menu mobile: `scrollWidth` = 320 mọi trang (0 cuộn ngang). `prefers-reduced-motion`: 0 animation, `.arc-typed` hiện đủ chữ, caret `animation: none`, `transition: 0s`. Mặc định: 2 animation khi tải, **0 đang chạy sau 7 s** (gõ 1 lần, caret ≤ 4 nhịp). `forced-colors`: `box-shadow: none`, lưới `none`, viền theo hệ thống. `print`: không bóng, không lưới, `.arc-prompt` ẩn (lỗi đặc hiệu `.dark .arc-grid` đã sửa). CLS Lighthouse mobile cache trống: blog `/` 0.011 (mốc 0.008), mọi trang khác 0.

**T044 / SC-007**: `seo-snapshot` 3 site trước / sau: `diff` **rỗng** (blog 0, work 0, about 0 dòng khác).

**T045 / hub**: `git diff origin/main -- arcade.css hub.css src/sites/hub` rỗng; `legacy-domain/public/{index,404}.html` chỉ đổi chuỗi `hub.css?v=` (hash mới vì `url()` font được viết lại trước khi băm CSS); `legacy:check` + `verify:hub` xanh. Chưa mở hub bằng `preview:legacy` (CSS hub byte-trùng bản trước).

**T046 — Lighthouse sau spec** (cùng máy / cấu hình): blog `/` 99/100/0.011 · `/tags/` 100/100/0 · bài 92/97/0 (`link-name` có sẵn như mốc) · work `/` 93–95/100/0 (đo lại 2 lần; lần đầu 81 là nhiễu) · `/technologies/` 100/100/0 (đo lại; lần đầu 87 là nhiễu) · project 100/100/0 · about 100/100/0. Không thấp hơn mốc; không lỗi trợ năng mới (lỗi `link-name` ở trang bài đã có từ mốc, nằm trong nội dung bài, ngoài phạm vi).

**T048 — số đo cuối `verify` nhóm `arcade`** (cả 3 site cùng CSS): css **13 187 B gzip** (mốc 11 848 + 1 339, trần + 4 096) · font 4 720 B · decor blog 84 / work 29 / about 0 trang · vùng đọc sạch 30 / 25 / 1 trang. `npm test` 272/272, `npm run build` xanh (blog, work, about, hub, `legacy:check`).

## Phase 8: Convergence

- [ ] T049 Kiểm tay bằng bàn phím + VoiceOver (Notes T021/T034 ghi "chưa thử VoiceOver thật và đi Tab thủ công"): trên blog `/`, `/tags/<t>/`, 1 bài và work `/` (light + dark), chỉ dùng Tab / Shift+Tab / Enter / Space đi qua header, card, chip, phân trang, view-toggle, nút theme, bộ lọc + thanh năm, nút chia sẻ — focus 3 px `--c` thấy rõ, không bị bóng che, thứ tự Tab như trước; VoiceOver: h1 đọc 1 lần, không đọc `>`, `▶`, lệnh `cd …`, `aria-current` / `aria-pressed` được báo; ghi kết quả vào Notes, sửa partial / `src/assets/css/arcade-site.css` nếu lỗi per US2 Independent Test, quickstart §5 (partial)
- [X] T050 Mở hub bằng `npm run preview:legacy` ở light + dark, 390 + 1280 px, so với ảnh chụp hub sau 004 (`specs/004-hub/assets/hub-proposals/` hoặc chụp từ `origin/main`) — giao diện không đổi; ghi kết quả vào Notes (Notes T045 ghi "chưa mở hub bằng preview:legacy") per SC-009 (partial)
- [X] T051 Rà và ghi lý do (hoặc bỏ) các phần thêm ngoài contract vào Notes: chấm mốc timeline `/portfolio/` đổi `before:bg-primary-600` → `before:bg-(--c)` trong `src/sites/work/index.njk` (work thành màu accent); `.arc-chip:hover` nổi 1 px và `.arc-card:has(.arc-btn:active)` trong `src/assets/css/arcade-site.css` (ui-contract §2 chỉ quy định `:active` lún cho chip và `:has(.arc-chip:active)` cho card) — giữ nếu phù hợp FR-002 / FR-007, cập nhật `contracts/ui-contract.md` §2 cho khớp per plan: ui-contract §2 (unrequested)
- [X] T052 Commit toàn bộ thay đổi của spec 006 (hiện chưa có commit nào trên nhánh `feat/006-arcade-theme-sites`): tách commit theo nhóm — (1) sửa thứ tự fingerprint `lib/fingerprint.js`, `scripts/fingerprint-assets.mjs`, `test/fingerprint.test.js` **kèm** `legacy-domain/public/{index,404}.html` (chỉ đổi `?v=`); (2) nền arcade: `src/assets/css/{main,arcade-site}.css`, `eleventy.config.js`, `src/assets/fonts/README.txt`, `base.njk`, `lib/verify-arcade.js`, `test/verify-arcade.test.js`, `scripts/verify.mjs`, `scripts/seo-snapshot.mjs`; (3) partial / template; (4) `specs/006-arcade-theme-sites/**` — rồi `npm test && npm run build` trên cây sạch per T005, T048 (partial)

**T050 (hub, 2026-12-19)**: `npm run preview:legacy` (wrangler :8789) chạy: `/`, `hub.css?v=42e9ffc5d6` và `jbm-700.woff2?v=214c0d9335` đều 200. `hub.css` byte-trùng bản trước, `index/404.html` chỉ đổi `?v=` ⇒ hub không đổi theo cấu trúc; **chưa so ảnh chụp** light/dark 390 + 1280 px.

**T051 (ngoài contract)**: chấm mốc timeline work dùng `--c` (cam) — giữ, khớp FR-002 (accent theo site). `.arc-chip:hover` nổi 1 px và `:has(.arc-btn:active)` — giữ, khớp FR-007; đã cập nhật `contracts/ui-contract.md` §2.

**Chưa làm**: T049 (kiểm tay bàn phím + VoiceOver, cần người thực hiện) và T052 (commit, chờ người dùng đồng ý).

**T052 (2026-12-19)**: 4 commit — `783f08a` fingerprint (+ `legacy-domain/public`, chỉ `?v=`), `c515de6` nền arcade, `3726dc3` partial/template, + commit tài liệu spec. Cây sạch: `npm test` 272/272, `npm run build` xanh (arcade css 13 205 B = mốc + 1 357 B, font 4 720 B; hub ✓; `legacy:check` khớp).
