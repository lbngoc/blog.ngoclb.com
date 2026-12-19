# Research: Vỏ giao diện terminal + arcade cho blog / work / about

**Spec**: [spec.md](spec.md) · **Nguồn gốc thiết kế**: spec 004 (`feat/004-hub`) FR-010a, research R15, ui-contract §8,
tasks Phase 11 (T062–T069), prototype `specs/004-hub/assets/hub-proposals/v1-terminal-arcade.html`.

Trạng thái 004 (cập nhật 2026-12-18 sau `/speckit-analyze`): **đã merge** (gồm Phase 11); nhánh 006 ở `origin/main`
6cdd0bb. Tên dưới đây đã đối chiếu với code thật.

## R1. Phụ thuộc spec 004 và thứ tự làm

- **Decision**: 006 implement trên 004 đã merge; trước `/speckit-implement` kiểm "điểm vào" (bảng dưới — đã đối chiếu
  code 2026-12-18). Thiếu điểm nào ⇒ dừng, không tự tạo bản thay thế trong 006.

  | Điểm vào từ 004 | Vị trí dự kiến | 006 dùng để |
  |-----------------|----------------|-------------|
  | Bộ component arcade | `src/assets/css/arcade.css`: `.arc-card` (có sẵn `padding: 1.1rem 1.15rem 1rem`, `gap: .5rem`, `flex: 1`), `.arc-tag`, `.arc-go`, `.arc-btn` (`padding .45rem .8rem`, `min-height 2.75rem`), `.arc-muted`, `.arc-blog/.arc-work/.arc-about` (`--c`), biến `--arc-ink`, `--arc-card` (nền), `--arc-mono` (font), `--arc-muted`; có sẵn khối reduced-motion + forced-colors cho card / nút | import vào `main.css`, mở rộng (R3) |
  | Token | `src/assets/css/tokens.css` (`@theme`, tách từ `main.css`) + `--color-accent-400: #f2804f` | màu `--c` work dark |
  | Font | `src/assets/fonts/jetbrains-mono-700.woff2` (4 720 B; subset `U+0020-007E, · ▶ ◐` — **không** có `▸`, `← →`) + `OFL.txt` + `README.txt` | `@font-face` 3 site (R4) |
  | Logo header | `src/_includes/partials/logo.njk` (thay `⌈ ngoclb ⌋`) | giữ, chỉ đổi khung header |
  | Nháy con trỏ | `src/assets/css/brand.css` (`@keyframes logo-blink`, ≤ 5 lần) | dùng lại cho con trỏ dấu nhắc (R6) |
  | Cache-busting font | `lib/fingerprint.js` `fingerprintCss` — nhưng `scripts/fingerprint-assets.mjs` chỉ chạy bước CSS khi có `--prefix` (hub) và chạy **sau** bước HTML (lỗi, R4) | sửa thứ tự, bật cho 3 site (R4) |

- **Rationale**: FR-001 (một nguồn), FR-022 (hub không đổi). Làm song song trên nhánh chưa merge dễ lệch hai bản arcade.
- **Alternatives**: chép `arcade.css` từ nhánh 004 sang 006 ngay — loại: hai bản song song (vi phạm constitution III),
  conflict khi merge.

## R2. Đưa arcade.css vào main.css

- **Decision**: `main.css` thêm `@import "./arcade.css" layer(components);` và `@import "./arcade-site.css"
  layer(components);` sau `tokens.css` (R3 giải thích file thứ hai). Cả hai file là CSS thuần,
  chỉ dùng `var(--color-*)`/`var(--font-*)` của token + biến cục bộ `--c`, `--arc-ink`, `--arc-card` (nền card). Class Tailwind
  trong partial (spacing, grid, `list-view:`) vẫn dùng như cũ; phần "vỏ" (viền, bóng, nổi/lún, font nhãn) do `arc-*` lo.
- **Kiểm Tailwind v4**: biến theme chỉ phát ra `:root` khi được dùng; v4 coi `var(--color-x)` trong CSS là "được dùng".
  Kiểm sau build: `main.css` có `--color-accent-400`. Nếu không ⇒ đánh dấu biến cần trong `@theme static` của `tokens.css`
  (chỉ các biến arcade dùng), không hardcode hex.
- **Hệ quả bắt buộc**: vì utility ở layer cao hơn, phần tử nhận `arc-*` phải **bỏ** utility cùng thuộc tính (`border*`,
  `rounded*`, `bg-*`, `shadow*`, `hover:bg-*`, `text-*` màu, `transition-*`) — nếu không utility sẽ đè viền / nền / bóng
  arcade. Giữ utility bố cục (`flex`, `grid`, `p-*`, `gap-*`, `list-view:*`, `aspect-*`, `min-h-*`).
- **Rationale**: utility vẫn thắng component khi cần ghi đè cục bộ (layer thấp hơn utilities); 1 nguồn cho hub + 3 site.
- **Alternatives**: `@apply` utility trong partial (không có class `arc-*`) — loại: lặp lại ở hub; viết lại class
  Tailwind dài trong từng partial — loại: khó giữ đồng bộ với hub, partial phình.

## R3. Màu theo site và mở rộng component

- **Decision**: `base.njk` gắn `arc-{{ site.key }}` lên `<body>` ⇒ `--c` kế thừa xuống mọi card / chip / nút của site
  (blog primary, work accent, about neutral — đúng bảng R15). `--arc-ink` (neutral-900 / dark neutral-200), `--arc-card` (white / dark neutral-900),
  `--arc-mono`, `--arc-muted` dùng nguyên của 004; biến mới duy nhất `--on-c` (white / dark neutral-950, trùng màu chữ
  `.arc-tag` 004).
- **Phần mở rộng đặt ở file riêng `src/assets/css/arcade-site.css`**, chỉ `main.css` import; `arcade.css` của 004 **không
  sửa** ⇒ `hub.css` giữ nguyên (output hub chỉ đổi `?v=` do sửa fingerprint ở R4 — FR-022, SC-009), hub không gánh CSS
  chip / widget không dùng. Không khai lại biến nào của 004. Các class mở rộng:

  | Class mới | Dùng cho | Quy tắc |
  |-----------|---------|---------|
  | `.arc-card:has(:focus-visible)` | card dạng `<article>` có link bên trong | nổi như hover |
  | `.arc-card:has(.arc-chip:active)` | card chứa chip | **không** lún cả card khi đang bấm chip (chỉ chip lún) |
  | `.arc-card--media` | card có ảnh bìa (bài, project, bảng tin) | `padding: 0; gap: 0; flex: none` — ghi đè giá trị có sẵn của `.arc-card` 004 để ảnh tràn mép; phần chữ giữ `p-4` của partial |
  | `.arc-card--flat` | card bảng tin `/portfolio/` (cột đơn, card cao), ô term ở trang danh sách taxonomy | bóng 4 px, nổi 1 px — đỡ "nhảy" khi card cao; chế độ list của card thường xử lý ở R5 |
  | `.arc-chip` | tag, công nghệ, năm, bộ lọc, phân trang (category ở sidebar là danh sách, xem `.arc-list-current`) | mono .75 rem, viền 2 px `--arc-ink`, bo 6 px, bóng 2 px `--arc-ink`, lún khi `:active` |
  | `.arc-chip[aria-pressed=true]`, `.arc-chip[aria-current]` (trừ `false`) | chip lọc `/portfolio/` (spec 005 dùng `aria-current=true`), trang hiện tại | nền `--c`, chữ `--on-c`, **bóng 0 + lệch 2 px** (tín hiệu "đã nhấn", không chỉ màu) |
  | `.arc-btn--icon` | nút theme, menu, social, chia sẻ, view-toggle, back-to-top, nút ✕ bỏ lọc | vuông 44 px, giữ viền + bóng 3 px của `.arc-btn` |
  | `.arc-btn--solid` | nút hành động chính (tải CV ở about) | nền `--c`, chữ `--on-c`, viền `--arc-ink`, bóng 3 px `--arc-ink` |
  | `.arc-nav` | mục menu header | mono uppercase; `[aria-current]` ⇒ gạch dưới 2 px `--c` (cùng `▶` trong HTML) |
  | `.arc-list-current` | mục đang xem trong danh sách widget (categories) | `▶` trong HTML + đậm + viền trái 2 px `--c` |
  | `.arc-widget` | khung widget sidebar | viền 1 px `--arc-ink`, bo 10 px, **không bóng**, không nổi/lún |
  | `.arc-label` | tiêu đề widget, nhãn mono nhỏ | mono, chữ thường, `::before` không dùng — dấu `>` là `<span aria-hidden>` trong HTML |
  | `.arc-grid` (trên `body`) | nền trang danh sách | lưới 32 px màu primary cho cả 3 site (cố ý, giống hub — lưới là nền chung, `--c` dành cho thành phần), alpha ≤ 0.07 light / 0.08 dark |
  | `.arc-prompt` | dòng lệnh gõ dần trên tiêu đề danh sách | R6 |

  `--on-c`: trắng (light) / neutral-950 (dark) — tương phản đã kiểm ở R15 004 (≥ 5:1 / ≥ 6:1).
- **Rationale**: chip và widget không có trong 004; cần thêm nhưng phải giữ hub nguyên (FR-022). Hai file vẫn là "một
  nguồn" (constitution III): lõi dùng chung, phần mở rộng chỉ 3 site dùng — không có quy tắc nào bị chép đôi.
- **Alternatives**: sửa thẳng `arcade.css` — loại: đổi byte `hub.css` ⇒ phải build lại + commit `legacy-domain/public/**`,
  hub tải CSS thừa; card toàn khối là 1 link (giống hub) — loại: đổi cấu trúc HTML / tên truy cập, thêm/bớt điểm Tab
  (FR-006, FR-021); `:focus-within` — loại: nổi cả khi focus bằng chuột vào chip.

## R4. Font mono tự host cho 3 site

- **Decision**: passthrough `src/assets/fonts/jetbrains-mono-700.woff2` → `assets/fonts/jbm-700.woff2` cho blog/work/about
  (cùng file nguồn với hub). `main.css`: `@font-face { font-family: "JetBrains Mono"; font-weight: 700; font-display:
  optional; src: url(/assets/fonts/jbm-700.woff2) format("woff2"); }` và token `--arc-mono: "JetBrains Mono",
  var(--font-mono)`. `base.njk` `<head>`: `<link rel="preload" href="/assets/fonts/jbm-700.woff2" as="font"
  type="font/woff2" crossorigin>` trên mọi trang (header dùng mono ở mọi trang).
- **Cache-busting**: `/assets/*` là `immutable`. Preload và `url()` phải **cùng** URL kể cả `?v=` (khác ⇒ tải 2 lần).
  `lib/fingerprint.js` đã có `fingerprintCss` (004), nhưng `scripts/fingerprint-assets.mjs` chạy bước CSS **sau** HTML và
  chỉ khi có `--prefix` (hub) — lỗi có sẵn: `?v=` của CSS trong HTML tính trên nội dung trước khi viết lại `url()`, nên đổi
  font không đổi `?v=` của CSS (immutable ⇒ trình duyệt giữ CSS cũ trỏ font cũ). **Quyết định (analyze F1/F2, chọn b)**:
  tách `fingerprintSite(dir, prefix)` — viết lại `url(<prefix>…)` trong mọi `*.css` **trước**, rồi băm HTML với cache mới;
  áp cho cả 3 site lẫn hub. Hub chỉ đổi chuỗi `?v=` của `hub.css` trong HTML ⇒ sinh lại + commit `legacy-domain/public/**`. Regex nhận
  cả `url(/…)`, `url("/…")`, `url('/…')` (Tailwind minify có thể thêm / bỏ ngoặc kép); idempotent (thay `?v=` cũ).
- **Dev** (`dev:<s>:css` không chạy fingerprint): preload và `url()` cùng không có `?v=` ⇒ vẫn trùng, không tải đôi.
- **Phạm vi dùng font**: menu, logo chữ (nếu có), nhãn, chip, nút có chữ, phân trang, meta ngắn trong card (ngày, "min
  read"), tiêu đề widget, dòng lệnh. **Không**: h1/h2 trang, tiêu đề card, mô tả card, thân bài, footer tagline.
- **Glyph trang trí**: chỉ dùng ký tự có trong subset (ASCII, `· ▶ ◐`) — mục đang chọn dùng `▶` (không `▸`, không có trong
  subset); `← →` của phân trang rơi về font hệ thống — chấp nhận (chữ, không phải trang trí). Không subset lại font (đổi
  byte font của hub).
- **Tiếng Việt**: tag / category / công nghệ hiện toàn ASCII (đã kiểm `content/terms`, front matter bài); menu tiếng Anh.
  Ký tự ngoài subset rơi về `--font-mono` hệ thống theo từng glyph — chấp nhận (Assumptions spec).
- **Rationale**: FR-011, FR-012, SC-004/005; `optional` ⇒ không swap muộn ⇒ không CLS.
- **Alternatives**: `font-display: swap` — loại: CLS khi đổi font mono ↔ hệ thống (độ rộng khác); font từ CDN — loại
  (constitution II 1.2.0: không font ngoài); dùng chung URL hub `ngoclb.com/hub-assets/` — loại: cross-origin, CORS, phụ
  thuộc domain khác.

## R5. Card: nổi / lún trên `<article>`

- **Decision**: thêm `arc-card arc-card--media` (+ `arc-card--flat` cho bảng tin `/portfolio/`) vào `<article>` của
  `post-card`, `project-card`, `project-feed-card` (`--media` bỏ padding / gap có sẵn của `.arc-card` 004); bỏ `rounded-lg border … hover:shadow-md` cũ. Cấu trúc link giữ nguyên (ảnh
  `tabindex=-1 aria-hidden`, tiêu đề là link chính). Nổi khi `:hover` / `:has(:focus-visible)`; lún khi `:active` trừ khi đang bấm chip bên trong. Ảnh
  bìa trong card giữ `overflow-hidden` theo bo góc trong (bo card − viền).
- **Chế độ list** (`list-view:`): bóng giảm 3 px để không chạm card dưới; `gap` lưới ≥ bóng + 4 px.
- **Cao bằng nhau**: lưới hiện là `grid` ⇒ item stretch sẵn; `article` đã `flex flex-col` + phần chữ `flex-1`.
- **Bóng không bị cắt**: bóng vẽ ngoài hộp nên `overflow-hidden` của chính `article` không cắt; container cha của lưới không
  có `overflow` ⇒ an toàn; `gap-6` (24 px) > bóng 9 px. Ở 320 px, `px-4` (16 px) đủ chỗ cho bóng 6 px bên phải.
- **Rationale**: FR-006 (không thêm điểm Tab), FR-021.

## R6. Lưới nền + dấu nhắc gõ dần ở trang danh sách

- **Decision — đặt ở đâu**: front matter `arcDecor: true` trên các template danh sách (`sites/blog/index.njk`,
  `taxonomy-list.njk`, `taxonomy-term.njk`, `sites/work/index.njk`, `technologies.njk`, `technology.njk`) — áp cho mọi
  trang template sinh ra (blog `/page/N/`; mỗi term của 4 taxonomy blog `categories`, `tags`, `series`, `authors` là 1
  trang, không phân trang trong term). `base.njk`: `<body class="… arc-{{ site.key }}{% if arcDecor %} arc-grid{% endif %}">`.
  Layout `post`, `project`, `profile`, `page`, 404 không đặt ⇒ không bao giờ có (FR-010, SC-010; verify chặn — R8).
- **Decision — gõ chữ ở đâu**: h1 **giữ nguyên, tĩnh, font sans**. Partial mới `partials/prompt.njk` chèn **đầu khối
  tiêu đề** (trên h1; ở trang term thì trên cả link "Tags/Categories" đứng trước h1; ở blog `/` trên hàng h1 + view-toggle)
  một dòng lệnh trang trí `aria-hidden="true"`: `<p class="arc-prompt" aria-hidden="true"><span>&gt; </span><span
  class="arc-typed" style="--n: N">cd {{ page.url }}</span><span class="arc-caret"></span></p>` (N = độ dài lệnh). Gõ:
  `width: 0 → calc(var(--n) * 1ch)` `steps(var(--n))` ≤ 1.1 s, chạy 1 lần; con trỏ dùng keyframe nháy của `brand.css`,
  ≤ 4 lần rồi đứng yên. Lệnh > 32 ký tự ⇒ template bỏ class gõ (hiện đủ ngay, cắt `text-overflow: ellipsis`) — xử lý
  edge case tiêu đề dài / 320 px.
- **Vì sao không gõ chính h1**: h1 là ứng viên LCP — `width: 0` lúc đầu làm LCP trễ tới khi gõ xong; h1 nhiều dòng (tên tag
  dài, 320 px) không gõ được bằng `ch`; đổi h1 sang mono đổi kiểu chữ tiêu đề. Dòng lệnh trang trí đáp ứng "chữ tiêu đề
  đầy đủ có từ đầu, đọc một lần" (FR-010) mà không đụng h1.
- **Không CLS**: `.arc-prompt` có `height` cố định 1 dòng (`line-height` × 1, `white-space: nowrap`, `overflow: hidden`)
  ngay từ HTML; animation chỉ đổi `width` của span inline-block bên trong một hộp đã có kích thước.
- **Trạng thái tĩnh = đủ chữ**: `.arc-typed` mặc định `width: calc(var(--n) * 1ch)`; keyframe chỉ có `from { width: 0 }`,
  `animation-fill-mode: backwards` (ẩn trong thời gian trễ). Không có animation (reduced-motion, rule toàn cục sẵn có
  `animation: none !important` trong `main.css`) ⇒ hiện đủ, con trỏ đứng yên — không cần quy tắc riêng.
- **Forced colors / print**: `.arc-grid` bỏ `background-image`; `.arc-prompt` giữ (chữ thường) ở forced colors, ẩn khi in.
- **Rationale**: Clarification Q2 = C; WCAG 2.2.2 (dừng ≤ 5 s), 1.3.1 (không lặp nội dung với trình đọc màn hình).
- **Alternatives**: gõ bằng JS — loại (thêm JS, FR-023); `::before { content }` chứa lệnh — loại: một số trình đọc màn
  hình đọc nội dung `::before`.

## R7. Các thành phần còn lại

| Thành phần | Quyết định |
|-----------|-----------|
| Header | viền dưới 2 px `--arc-ink` (thay 1 px neutral-200), nền + blur giữ; mục menu: chữ mono uppercase `.8rem`, letter-spacing; mục hiện tại: `<span aria-hidden>▶</span>` trước chữ + gạch dưới 2 px `--c` (không chỉ màu), `aria-current` giữ; nút theme + nút menu mobile: `.arc-btn .arc-btn--icon`; menu mobile: mục cao ≥ 44 px, cùng dấu `▶`. Logo (004) giữ |
| Footer | viền trên 2 px `--arc-ink`; icon social: `.arc-btn--icon`; dòng bản quyền mono nhỏ; tagline giữ sans |
| Ô term ở `/categories/`, `/tags/`, `/series/`, `/authors/`, `/technologies/` | `<a>` khối: `.arc-card .arc-card--flat` (link chính là cả ô như card hub ⇒ `:focus-visible` của chính nó); số đếm: `.arc-tag` của 004 (mono, nền `--c`, chữ `--on-c`), giữ `aria-label` hiện có |
| Phân trang | Previous / Next / số trang: `.arc-chip` cỡ lớn (min 44 × 44 px); trang hiện tại = trạng thái `[aria-current]` (nền `--c`, mất bóng) |
| `/portfolio/` (work `/`) | thanh năm (`data-year-link`, `aria-current=true` do `yearSpy`) và chip lọc công nghệ: `.arc-chip` (cỡ ≥ 44 px); hàng cuộn ngang mobile tăng `pb-1` → `pb-2` để bóng / lún 2 px không bị `overflow-x-auto` cắt; "+N more": `.arc-chip`; hộp trạng thái lọc: viền 2 px `--arc-ink`, không bóng (không bấm được), nút ✕: `.arc-btn--icon`; nút đóng hộp thoại ảnh (đè lên ảnh) giữ nguyên |
| View-toggle | 2 nút `.arc-btn--icon`; `aria-pressed=true` ⇒ trạng thái đã nhấn (nền `--c`, bóng 0). Bỏ `x-bind:class` màu, dựa vào `[aria-pressed]` trong CSS (ít class động hơn) |
| Theme toggle | `.arc-btn--icon`, cùng kiểu nút hub |
| Chip tag / category / công nghệ | `.arc-chip` ở post-card, project-card, project-feed-card, taxonomy-list, sidebar top-tags / categories, bộ lọc `/portfolio/` (`aria-current=true`, giữ dấu ✓) |
| Nút chữ | `View N screenshots` (feed card): `.arc-btn` full-width ở đáy card (viền trên thay bằng viền card); live-link `variant=button` (trang project): `.arc-btn`; live-link `variant=meta` và `All tags →`, `← All work`, link trong 404 / about: giữ dạng link |
| Chip ngoài card | chip công nghệ trong `project-detail.njk` (cả trang riêng lẫn hộp thoại), chip "Popular tags" trong 404: `.arc-chip` — đây là chip điều hướng, không thuộc vùng đọc |
| About | nút tải CV: `.arc-btn .arc-btn--solid`; phần còn lại của `profile.njk` (chân dung, kinh nghiệm, link liên hệ) giữ |
| Chia sẻ, back-to-top | `.arc-btn--icon` (bo vuông thay tròn), tĩnh ngoài hiệu ứng lún |
| Widget sidebar (`with-sidebar` ở blog `/`, term, bài) | `categories`, `series`, `recent-work`, `popular`, `top-tags`: `<section data-widget>` + `.arc-widget`, `<h2 class="arc-label"><span aria-hidden="true">&gt; </span>Popular posts</h2>` (chữ thường bằng CSS; với `categories` dạng `<details>`, `<h2>` trong `<summary>` giữ nguyên cấu trúc). Danh sách link (categories, popular, series, recent-work) giữ là danh sách; mục đang xem (`aria-current`) dùng `.arc-list-current`; `top-tags`: `.arc-chip` |
| Rail trang bài (`post-rail.njk`) | khối **TOC giữ nguyên** (thuộc vùng đọc, FR-004); khối tiến độ series: `.arc-widget` + `.arc-label`; khối share (`variant=rail`): nút `.arc-btn--icon`; nút back-to-top trong rail: `.arc-btn--icon` |
| Vùng đọc | **không đụng**: `.prose`, Prism, bảng, `toc.njk` + khối TOC của rail, `reading-progress.njk`, `comments.njk`, `carousel.njk` (ảnh + nút điều khiển ảnh), `project-detail.njk` phần nội dung (`dl` thông tin, highlights, thân) |

- **Rationale**: FR-003, FR-005, FR-007, FR-008, FR-009, FR-018. Dấu `▶` / `>` luôn `aria-hidden` (FR-009).

## R8. Kiểm tra tự động

- **Decision**: `lib/verify-arcade.js` (hàm thuần) + gọi trong `scripts/verify.mjs` thành nhóm `arcade` cho blog/work/about;
  test `test/verify-arcade.test.js`. Điều kiện fail:
  1. `assets/main.css` có `@font-face` "JetBrains Mono" với `font-display:optional`; file font tồn tại, ≤ 16 KB.
  2. Mọi trang HTML có `<link rel="preload" … as="font" … crossorigin>` tới font, URL (gồm `?v=`) **trùng** `url()` trong CSS.
  3. Theo URL (không đoán layout từ HTML): tập "trang trí" = blog `/`, `/page/N/`, `/{taxonomy}/`, `/{taxonomy}/{term}/`
     với `taxonomy ∈ SITES.blog.taxonomies`; work `/`, `/technologies/`, `/technologies/{t}/`. Mọi trang trong tập **có**
     `arc-grid` trên `body` **và** đúng 1 `.arc-prompt`; mọi trang HTML khác (bài, project, about, page, 404, CV…) **không**
     có cả hai.
  4. `.arc-prompt` có `aria-hidden="true"`; `--n` = độ dài chữ lệnh; chữ lệnh ASCII.
  5. Mọi `animation` trong CSS 3 site có số lần lặp hữu hạn ≤ 4, không `infinite` (gồm `.arc-caret` và `.logo-cursor` của
     004); có khối `prefers-reduced-motion` tắt animation; có khối
     `forced-colors` bỏ `box-shadow`.
  6. Ngân sách: gzip(`main.css`) ≤ mốc trước spec + 4 KB (mốc ghi trong `lib/verify-arcade.js` theo từng site, đo trên
     `main` trước khi implement); in số đo.
  7. Vùng đọc: trong `.prose`, `.toc` và `#comments` không có class `arc-` (bảo đảm không rò vào nội dung).
  8. `<body>` mọi trang có đúng `arc-{site.key}`.
- **Không hồi quy SEO / URL (SC-007)**: `scripts/seo-snapshot.mjs` (dev, không nằm trong `build`) xuất JSON mỗi trang:
  URL, `<title>`, meta description, canonical, OG, JSON-LD, chuỗi chữ của `<header>`, `<main>`, `<footer>` (bỏ phần tử
  `aria-hidden` và khoảng trắng thừa), danh sách `href` của `<a>` theo thứ tự (không tính `<link>` trong `<head>`, vì preload font là thay đổi có chủ đích); kèm hash của `sitemap.xml`, `index.xml`, `_redirects`,
  `_headers`, `robots.txt`. Chạy trên `main` (worktree tạm) và trên nhánh ⇒ `diff` phải rỗng.
- **Vùng đọc không đổi (SC-002)**: ảnh chụp headless Chrome vùng `article .prose` (+ TOC, bình luận) của 3 bài mẫu,
  1 project, about — trước / sau, 360 + 1280 px, light + dark (quickstart §4). So bằng mắt + `compare` pixel nếu có
  ImageMagick; không thêm dependency.
- **Alternatives**: thêm Playwright / visual regression — loại: dependency nặng cho blog cá nhân (constitution V).

## R9. Ngân sách

- **Decision**: CSS +≤ 4 KB gzip mỗi site (ước tính ~2–3 KB: `arcade.css` của 004 ~1 KB gzip + `arcade-site.css` chip / widget / prompt /
  grid ~1 KB; bỏ bớt utility cũ của partial bù lại một phần); font 1 file ≤ 16 KB (không nén lại); 0 JS mới. View-toggle
  bỏ `x-bind:class` không thêm JS.
- **Mốc đo**: gzip `main.css` của 3 site trên `main` ngay trước implement (sau khi 004 merge) ghi vào `lib/verify-arcade.js`.
  Đo tham khảo ngày 2026-12-18 (trước 004, `npm run build:blog`): `main.css` 69 481 B thô / 11 829 B gzip -9 (một
  file CSS chung — 3 site quét cùng nguồn nên kích thước tương đương). Trần dự kiến ≈ 15.9 KB gzip.
