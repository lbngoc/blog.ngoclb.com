# Research: Trang hub tối giản tại ngoclb.com

**Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Ngày**: 2026-12-18

Khảo sát `main` @ `2a579f0`. Mỗi mục: quyết định → lý do → phương án đã loại.

## R1. Hub trong registry site: `HUB` riêng, không thêm vào `SITES`

- **Quyết định**: `src/_data/sites.js` thêm `export const HUB = { key: "hub", origin: "https://ngoclb.com", … }` và
  `ALL_SITES = { ...SITES, hub: HUB }`. `resolveSite()` / `currentSite()` tra trong `ALL_SITES`. `SITES` (default export,
  biến global `sites`) giữ nguyên 3 site.
- **Lý do**: `Object.values(SITES)` đang được dùng ở menu (`site.js`), kiểm nav và kiểm chéo (`scripts/verify.mjs` dòng
  285, 368), danh sách host đích hợp lệ của legacy (`scripts/check-live.mjs` dòng 76), test `sites.test.js`. Thêm hub vào
  `SITES` sẽ: hiện mục hub trong menu 3 site, bắt header 3 site phải có link `https://ngoclb.com/`, và cho phép redirect
  legacy trỏ về chính `ngoclb.com` (vòng lặp). Tách `HUB` giữ FR-016 (không đổi output 3 site) mà không phải lọc từng chỗ.
- **Đã loại**: thêm `hub` vào `SITES` với cờ `nav: false` rồi lọc ở mọi chỗ dùng — dễ sót một chỗ, sai lặng lẽ.

## R2. Build hub bằng Eleventy `SITE=hub`, output `_site/hub/`

- **Quyết định**: `eleventy.config.js` lặp `ALL_SITES` khi ignore template/content site khác. Khi `SITE=hub`:
  - ignore mọi thư mục content (kể cả `content/projects`) và `src/shared/_redirects.njk`, `src/shared/_headers.njk`;
  - bỏ passthrough Alpine, KaTeX, `content/static`, `content/images`, `src/assets/js` (hub không dùng);
  - dùng lại `src/shared/robots.txt.njk`, `sitemap.xml.njk` (thêm nhánh `site.key == "hub"`), `404.njk` thì không (hub có
    `404.html` tối giản riêng — R7).
  - Template ở `src/sites/hub/`: `index.njk`, `404.njk`, `hub.js` (passthrough → `/hub-assets/hub.js`).
  - Lệnh `build:hub` = eleventy + tailwind `hub.css` → `_site/hub/hub-assets/hub.css` (minify) + fingerprint (R5).
- **Lý do**: quyết định 1C (site thứ 4 cùng codebase, chung token/dữ liệu). Không nạp layout `base.njk` (nó kéo
  `main.css`, `main.js`, Alpine, header/footer) — hub có layout `layouts/hub.njk` riêng, chỉ dùng lại partial
  `theme-script.njk`.
- **Đã loại**: script Node tự render Nunjucks — trái quyết định 1C và mất dữ liệu global Eleventy (`site`, `profile`).

## R3. Định tuyến `ngoclb-legacy` theo host

- **Quyết định**:
  - `legacy-domain/public/_routes.json` (viết tay, commit): `include: ["/*"]`, `exclude: ["/hub-assets/*"]` ⇒ asset hub
    phục vụ tĩnh, mọi path khác vào Function.
  - `lib/resolve.js`: trước bảng rule, host `ngoclb.com`/`www.ngoclb.com` + path ∈ `HUB_PATHS` (`/`, `/index.html`,
    `/robots.txt`, `/sitemap.xml`) ⇒ trả `{ serve: "/" | "/robots.txt" | "/sitemap.xml" }`. Host `luongbaongoc.com` rẽ
    nhánh trước như cũ ⇒ không bao giờ nhận `serve`.
  - `functions/[[path]].js`: có `serve` ⇒ `env.ASSETS.fetch(new URL(serve, request.url))`, sao chép phản hồi, thêm header
    (R6); không thì redirect như cũ.
- **Lý do**: file tĩnh của Pages không phân biệt host; muốn `/` khác nhau giữa `ngoclb.com` và `luongbaongoc.com` thì quyết
  định phải nằm trong Function. `env.ASSETS.fetch` trả nguyên file đã build (không render động — FR-001). `/index.html` trả
  thẳng hub (200) thay vì để Pages 308 → `/`: 0 bước redirect.
- **Đã loại**: tách `luongbaongoc.com` sang project riêng (thao tác domain, rủi ro 522 như lần ra mắt 003); để
  `luongbaongoc.com/` hiện hub (đổi hành vi đã chốt ở 003).
- **Hệ quả**: mỗi request `/` của `ngoclb.com` vẫn gọi Function (như hiện nay — không tăng số lần gọi); chi phí thêm là một
  lần đọc asset nội bộ, không đáng kể so với ngân sách LCP.

## R4. Tiền tố asset `/hub-assets/` và các path ngoại lệ

- **Quyết định**: mọi file hub ngoài `index.html`, `robots.txt`, `sitemap.xml`, `404.html` nằm dưới `/hub-assets/`. Icon
  trình duyệt khai báo bằng `<link rel="icon" href="/hub-assets/icon.svg">`; **không** đặt `favicon.ico` hay
  `apple-touch-icon.png` ở gốc.
- **Lý do**: `legacy/url-inventory.json` (424 URL) chứa `/favicon.ico`, `/favicon-16x16.png`, `/favicon-32x32.png`,
  `/apple-touch-icon.png`, `/android-chrome-*.png`, `/css/…`, `/images/…` — đều là URL cũ phải 301 sang blog. Hub giành các
  path đó là vi phạm nguyên tắc I. Không có URL cũ nào bắt đầu bằng `/hub` (đã kiểm). Không dùng `/assets/` vì blog Hugo cũ
  có thư mục static và theme pipeline có thể đã xuất `/assets/…`; tiền tố riêng loại hẳn rủi ro.
- **Ngoại lệ có chủ đích** (FR-020): `/`, `/index.html`, `/robots.txt`, `/sitemap.xml` (chỉ host ngoclb). Trình duyệt có
  thể vẫn gọi `/favicon.ico` ⇒ 301 sang `blog.ngoclb.com/favicon.ico` như cũ (ảnh vẫn hiện; không ảnh hưởng hub).
- **Đã loại**: đặt favicon ở gốc rồi thêm vào ngoại lệ — làm đổi kết quả của 6 URL trong inventory.

## R5. CSS: token dùng chung, stylesheet hub chỉ chứa phần hub dùng

- **Quyết định**: tách khối `@theme { … }` và `@custom-variant dark` từ `src/assets/css/main.css` sang
  `src/assets/css/tokens.css`; `main.css` `@import "./tokens.css"` (output 3 site phải không đổi — kiểm bằng diff CSS
  trước/sau). `src/assets/css/hub.css`: `@import "tailwindcss" source(none)`, `@import "./tokens.css"`,
  `@source "../../sites/hub"`, `@source "../../_includes/layouts/hub.njk"`, kèm CSS hình khối trang trí + keyframes.
- **Lý do**: nguyên tắc III (một nguồn token); `source(none)` + `@source` hẹp ⇒ CSS chỉ gồm class hub thực dùng (ước tính
  < 8 KB gzip), không kéo typography/prism.
- **Fingerprint**: `lib/fingerprint.js` nhận tiền tố asset làm tham số (mặc định `/assets/` — 3 site không đổi);
  `scripts/fingerprint-assets.mjs _site/hub --prefix /hub-assets/`.
- **Đã loại**: dùng lại `main.css` (~40 KB+ gzip, vượt ngân sách); viết CSS tay không qua token (vi phạm III).

## R6. Header phản hồi và indexing

- **Quyết định**: Function tự gắn header cho phản hồi hub (không dựa vào `_headers`, vì `_headers` không áp dụng cho phản
  hồi do Function tạo):
  - `Cache-Control: public, max-age=0, must-revalidate` cho `/` (HTML đổi theo deploy);
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`;
  - `X-Robots-Tag: noindex` **khi host kết thúc bằng `.pages.dev`** (preview + alias production của project) — production
    `ngoclb.com` không có.
  - `legacy-domain/public/_headers` (viết tay): `/hub-assets/*` `Cache-Control: public, max-age=31536000, immutable`
    (URL có `?v=hash`) + 2 header bảo mật.
- **Indexing**: `HUB.indexing = true` cố định (không đọc `SITE_INDEXING`); `site.js` lấy `indexing` từ registry khi có.
  `index.html` không có `<meta name="robots">`; robots.txt `Allow: /` + `Sitemap: https://ngoclb.com/sitemap.xml`. Verify
  hub báo lỗi nếu thấy `noindex`.
- **Đã loại**: công tắc env như 3 site — Cloudflare không build `ngoclb-legacy`, giá trị bị đóng băng lúc commit nên công
  tắc vô nghĩa (spec Q 2026-12-18).

## R7. `404.html` của project legacy

- **Quyết định**: hub sinh `404.html` tối giản (tiêu đề "Not found", link về `/` và 3 subdomain, dùng `hub.css`).
- **Lý do**: Pages không có `404.html` thì bật chế độ SPA: path tĩnh không tồn tại (chỉ còn `/hub-assets/<sai>` vì mọi path
  khác vào Function) trả `index.html` 200 ⇒ nội dung trùng ở URL rác. Có `404.html` ⇒ 404 đúng. Path `/404.html` vẫn vào
  Function (redirect sang blog như mọi path khác).

## R8. Output commit + kiểm lệch

- **Quyết định**: `legacy-domain/generate-rules.mjs` mở rộng (đổi tên script npm giữ nguyên `legacy:rules` /
  `legacy:check`):
  - không còn tự sinh `public/index.html` meta-refresh;
  - đồng bộ `_site/hub/` → `legacy-domain/public/`: tập file do hub sở hữu = `index.html`, `404.html`, `robots.txt`,
    `sitemap.xml`, `hub-assets/**`; file hub thừa (asset cũ) bị xoá; `_routes.json`, `_headers` (viết tay) không đụng;
  - `--check`: so byte từng file thuộc tập trên + `functions/_rules.js`; lệch hoặc thiếu ⇒ exit 1.
  - Yêu cầu có `_site/blog/_redirects` **và** `_site/hub/index.html`.
- `npm run build` = build 4 site → verify 4 site → `legacy:check` (CI `build.yml` đã gọi `npm run build`).
- **Tính tất định** (để `--check` không đỏ ngẫu nhiên): hub không in năm hiện tại, ngày build hay `lastmod`; hash
  fingerprint theo nội dung; Tailwind/Eleventy cố định qua `package-lock.json`. Test chạy build hub hai lần, so trùng.
- **Đã loại**: cho Cloudflare build — đã bỏ ở T078 của 003 (chậm, phụ thuộc toàn bộ blog).

## R9. JS hub: một file vanilla, ≤ 5 KB gzip

- **Quyết định**: `src/sites/hub/hub.js` (classic script, `defer`), hai phần độc lập, mỗi phần bọc `try/catch`:
  1. **Theme toggle**: nút `<button hidden>` trong HTML; script bỏ `hidden`, chu kỳ system → light → dark → system như
     `main.js`; ghi/xoá cookie `theme` với cùng thuộc tính (`Path=/; Max-Age=31536000; SameSite=Lax; Secure; Domain=ngoclb.com`
     khi host thuộc `ngoclb.com`); `aria-label` + `aria-pressed`/text ẩn mô tả trạng thái; phát `themechange`.
  2. **Canvas hình khối** (R10).
  - Áp theme trước khi vẽ: dùng lại partial inline `theme-script.njk` (đọc cookie, di trú localStorage) — không nháy.
- **DRY**: logic cookie đang ở 2 nơi (`theme-script.njk` inline + `main.js` Alpine); hub là nơi thứ 3 nhưng không dùng
  Alpine được (constitution 1.2.0). Giảm rủi ro lệch: tách hằng `THEME_COOKIE` (tên, regex, thuộc tính) vào
  `lib/theme-cookie.js`, test so chuỗi thuộc tính trong cả 3 nơi (test fail nếu một nơi đổi mà nơi khác không).
- **Đã loại**: nạp `main.js`/Alpine (~15 KB gzip, trái 1.2.0); đổi `main.js` thành module dùng chung (đổi output 3 site).

## R10. Hiệu ứng canvas: hình khối trôi chậm + parallax

- **Quyết định** (chi tiết chốt ở [contracts/ui-contract.md](contracts/ui-contract.md) §3):
  - `<canvas aria-hidden="true">` `position: fixed; inset: 0; pointer-events: none; z-index` dưới nội dung; `opacity: 0` →
    fade-in sau khung đầu ⇒ không CLS, không là LCP (LCP là khối chữ tên/tagline).
  - Khởi động trong `requestIdleCallback` (fallback `setTimeout`) sau `load`; số hình theo diện tích viewport (8–18), DPR
    tối đa 2.
  - 4 loại: tròn, vuông bo, tam giác, đoạn thẳng/vòng viền; màu lấy từ CSS custom property token (`--color-primary-*`,
    `--color-accent-*`, `--color-neutral-*`) đọc qua `getComputedStyle`, đọc lại khi `themechange`.
  - Chuyển động: trôi ≤ 12 px/s, xoay ≤ 6°/s, quấn biên.
  - Parallax: `pointermove` (chỉ `pointerType === "mouse"`) và `deviceorientation` **chỉ khi**
    `typeof DeviceOrientationEvent.requestPermission !== "function"` (không bao giờ xin quyền); dịch theo độ sâu từng hình,
    biên độ tối đa 24 px, làm mượt bằng lerp trong vòng rAF.
  - Dừng: `document.hidden`, `IntersectionObserver` (canvas ngoài màn hình), `prefers-reduced-motion: reduce` (lắng nghe
    `change`: bật ⇒ dừng + ẩn canvas; tắt ⇒ chạy lại). Canvas lỗi (`getContext` null/exception) ⇒ không làm gì, hình khối
    CSS vẫn còn.
- **Lớp tĩnh CSS** (luôn có, kể cả không JS): 4–6 hình khối SVG inline/`div` `aria-hidden`, vị trí cố định theo breakpoint,
  màu token, opacity thấp; `@media (forced-colors: active)` ẩn lớp trang trí; reduced-motion: không animation CSS.
- **Đã loại**: thư viện (p5, three) — trái 1.2.0; WebGL — nặng, rủi ro pin.

## R11. SEO & dữ liệu có cấu trúc

- **Quyết định**:
  - Title: `Ngoc Luong — vibe-coder --fullstack · ngoclb` (sửa 2026-12-18, R15 phương án C; bản đầu `Ngoc Luong, Fullstack Developer · ngoclb`) (đúng quy ước `<Tên trang> · ngoclb`); description từ tagline + 1 câu
    giới thiệu 3 site (≤ 160 ký tự); canonical/`og:url` `https://ngoclb.com/` (cố định, kể cả mở qua `www`).
  - OG: `og:type=website`, `og:site_name=ngoclb`, `og:image` = `https://about.ngoclb.com` + `profile.avatar` (URL tuyệt đối
    sẵn có trên about), `og:image:width/height` đọc từ file `content/images/profile.jpg` lúc build (sharp — đã có qua
    `@11ty/eleventy-img`), `og:image:alt`; `twitter:card=summary`.
  - JSON-LD `@graph`: `WebSite` (`@id https://ngoclb.com/#website`, `url`, `name: "ngoclb"`, `publisher` → Person) +
    `personNode()` dùng chung (`@id about/#person`) với `sameAs` = social ∪ 3 origin subdomain. Thêm hàm
    `hubJsonLd()` trong `lib/filters/json-ld.js`; không sửa nhánh 3 site.
- **Lý do**: dùng lại `personNode` giữ một thực thể Person cho cả 4 site (R11 của 003).
- **Đã loại**: ảnh OG riêng sinh từ hình khối (spec Q5 chọn ảnh chân dung có sẵn).

## R12. Kiểm thử

- **Unit (`node --test`)**:
  - `resolve.js`: host ngoclb/www + 4 path ⇒ `serve`; luongbaongoc `/`, `/robots.txt`, `/sitemap.xml` ⇒ 301 như cũ; path
    khác không đổi; `/hub-assets/x` không bao giờ là `serve` (đã tĩnh).
  - Function: mock `env.ASSETS.fetch` — trả 200 body asset, header `X-Robots-Tag` chỉ trên `*.pages.dev`.
  - Registry: `SITES` vẫn 3 khóa; `resolveSite("hub")` ổn; menu không có hub.
  - Đồng bộ/kiểm lệch: thư mục tạm, file thừa bị xoá, `_routes.json` giữ nguyên, `--check` bắt lệch.
  - `_routes.json` exclude khớp `HUB.assetPrefix`; không path ngoại lệ nào trùng inventory ngoài `/`.
  - Theme cookie: 3 nơi cùng thuộc tính (R9).
- **Verify hub** (`scripts/verify.mjs --site hub` — nhánh riêng, bỏ qua các nhóm chỉ dành cho blog/work/about): đủ 3 lối vào
  + 4 social đúng URL tuyệt đối; canonical; title/description/OG; JSON-LD parse được và có `WebSite` + `Person`; không
  `noindex`; không "freelancer"; không `<script src>`/`<link href>`/`url()` tới host ngoài; không `alpine`; nội dung + link
  nằm trong HTML (không sinh bởi JS); mọi path tĩnh của hub không trùng inventory/bảng rule (trừ ngoại lệ); ngân sách gzip
  (HTML+CSS+JS ≤ 50 KB, JS ≤ 5 KB); link nội bộ `/hub-assets/...` tồn tại.
- **check-live**: chế độ `legacy` coi `/` (inventory có `/` kind page) là ngoại lệ: mong 200 `text/html` chứa 3 link
  subdomain; thêm `/robots.txt`, `/sitemap.xml` 200; chế độ `luongbaongoc` giữ `/` → about (đã có). Preview cục bộ: host
  luongbaongoc kiểm bằng `curl -H "Host: …"` (quickstart) + unit test.
- **Thủ công**: Lighthouse mobile light/dark, axe, bàn phím, reduced-motion, tắt JS, forced colors, 320 px/zoom 200 %.

## R13. Constitution

- Đã sửa 1.2.0 trong nhánh (FR-023): I (ngoại lệ trên host `ngoclb.com`/`www`: `/`, `/index.html`, `/robots.txt`, `/sitemap.xml` — bổ sung sau /speckit-analyze C1), II (hub vanilla JS, không dependency runtime), IV
  (canonical hub), ràng buộc kỹ thuật (hub là site thứ 4, đưa vào `legacy-domain/`). Không cần sửa thêm sau thiết kế.

## R14. Logo + favicon thương hiệu ngoclb (bổ sung 2026-12-18 — **đã chọn B, áp cho cả 4 site**)

- **Yêu cầu**: logo thể hiện chữ `ngoclb` + vài ký hiệu đơn giản về coding/software; favicon; ≥ 3 phương án để duyệt.
- **Hiện trạng**: header 3 site là chữ `⌈ ngoclb ⌋` (ký tự Unicode, `partials/header.njk`); favicon/`manifest.json` ở
  `content/static/` vẫn là của theme Hugo cũ ("Chunky Poster", `theme_color #0c344b`), không có `<link rel="icon">` trong
  template — trình duyệt tự lấy `/favicon.ico`.
- **Cách dựng chung** cho mọi phương án: chữ `ngoclb` dựng bằng nét tròn đầu (path SVG trên lưới x-height 12–28, nét 4) —
  không phụ thuộc font, SVG < 1.5 KB, đổi màu bằng `currentColor`/token; màu từ token site (primary `#1d63d1`, accent
  `#e0561f`, ink `#18181b` / `#f4f4f5`). Bản phác + script sinh: `specs/004-hub/assets/logo-proposals/` (`gen.mjs`,
  `preview.png`, `review.html`).
- **4 phương án**:

| | Ý tưởng | Logo | Favicon | Ở 16 px |
|-|---------|------|---------|---------|
| A | Brackets `⌈ ⌋` — kế thừa brand hiện tại | góc ceil/floor cam đóng khung chữ | `n` trong 2 góc | đọc được |
| B | Prompt `>_` — terminal / vibe-coding | `>` cam + chữ + con trỏ khối xanh | `>_` trắng trên ô xanh | rõ nhất |
| C | Tag `<ngoclb/>` — component | `<` … `/>` xanh | `<n>` | đọc được |
| D | Braces `{nb}` — khối code + monogram | `{ }` cam | `nb` trong `{ }` trên nền tối | chật, cần đơn giản hoá |

- **Đề xuất của Claude**: **B** nếu ưu tiên favicon rõ và gắn tagline; **A** nếu muốn giữ nhận diện cũ.
- **Phạm vi khi đã chọn** (quyết định kèm theo): logo/favicon áp cho cả 4 site sẽ đổi output blog/work/about — trái FR-016
  ("không đổi output 3 site") ⇒ hoặc (a) spec 004 chỉ dùng cho hub (`/hub-assets/icon.svg`, logo nhỏ trên hub), 3 site làm
  ở spec sau; hoặc (b) mở rộng spec 004: sửa FR-016, thay `content/static/favicon*.png|ico`, `apple-touch-icon.png`,
  `android-chrome-*.png`, `manifest.json` (cùng path — URL cũ vẫn 200 trên blog), thêm `<link rel="icon">` + logo SVG vào
  `header.njk`. Sau khi chọn: cập nhật spec/plan/tasks (T011 icon hub, header, file favicon PNG/ICO sinh bằng sharp).

### R14a. Quyết định triển khai (sau khi chọn B + phạm vi cả 4 site)

- **Nguồn duy nhất**:
  - Logo: `src/_includes/partials/logo.njk` — SVG inline (viewBox `0 0 148 40`), chữ `stroke="currentColor"`, `>` màu
    `var(--color-accent-500)` (light) / `--color-accent-500` (dark, đạt ≥ 3:1 trên `#0b0b0d`), con trỏ `<rect class="logo-cursor">`
    màu `--color-primary-600` / dark `--color-primary-400`; `role="img"`, `<title>ngoclb</title>`, `width`/`height` khai báo
    (không CLS). Inline (không `<img>`) để `currentColor` theo theme và CSS nháy áp được.
  - Icon: `src/assets/brand/icon.svg` (32×32, `>_` trắng trên ô `#1d63d1` bo 7) — không đổi theo theme (đủ tương phản ở cả hai).
- **Con trỏ nháy** (`src/assets/css/brand.css`, import vào `main.css` và `hub.css`): `@keyframes logo-blink { 50% { opacity: 0 } }`,
  `.logo-cursor { animation: logo-blink 1s steps(1, end) 4 }` (4 nhịp = 4 s ≤ 5 s, WCAG 2.2.2, dừng ở trạng thái hiện vì
  keyframe 100 % là opacity 1), `@media (prefers-reduced-motion: reduce) { .logo-cursor { animation: none } }`. Chỉ đổi
  `opacity` ⇒ compositor xử lý, không layout/paint lại; 0 JS; ~150 byte. Không nháy lại khi quay lại tab (animation một lần mỗi
  lần tải).
- **Favicon**: `scripts/brand.mjs` (`npm run brand`, `--check` cho CI) dùng `sharp` render `icon.svg` → `content/static/`
  `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png` (180, nền đặc, không bo — iOS tự bo), `android-chrome-192x192.png`,
  `android-chrome-512x512.png`, `favicon.ico` (container ICO chứa 2 PNG 16 + 32 — `lib/brand/ico.js` tự đóng gói, ~30 dòng,
  không thêm dependency vì sharp không ghi ICO) và `manifest.json` (`name`/`short_name` "ngoclb", `icons` 192/512,
  `theme_color #1d63d1`, `background_color #ffffff`, `display: standalone`). File sinh được **commit** (cùng path cũ ⇒ URL cũ
  trên blog vẫn 200); `brand:check` so byte, nằm trong `npm run build`.
- **Khai báo trong head 3 site** (`layouts/base.njk`): `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
  `<link rel="icon" href="/favicon.ico" sizes="32x32">`, `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
  `<link rel="manifest" href="/manifest.json">`, hai `<meta name="theme-color">` theo `prefers-color-scheme` (`#ffffff` light /
  `#0b0b0d` dark — khớp nền body, thanh trình duyệt mobile không xanh khi trang dark; sửa sau /speckit-analyze lần 2 U2). `favicon.svg` = passthrough
  `src/assets/brand/icon.svg` (path mới, không có trong inventory). Hub: cùng file passthrough tới `/hub-assets/icon.svg`
  (đã có trong layout hub) + `apple-touch-icon` tới `/hub-assets/apple-touch-icon.png`.
- **Footer**: đổi `⌈ ngoclb ⌋` trong `site.copyright` thành `ngoclb` (chữ đậm) cho thống nhất brand mới; không dùng logo hình.
- **Hub**: logo nhỏ ở góc trên trái (cùng partial), trên h1; không thay h1 (h1 vẫn là tên người).
- **Ảnh hưởng FR-016**: output 3 site đổi ở header (logo), head (link icon), footer (chữ), CSS (+brand.css), `content/static`
  (icon/manifest mới). Kiểm "không đổi gì khác": diff output với `main` sau khi loại các thay đổi brand đã liệt kê (T013/T048).
- **Đã loại**: logo `<img src>` (không theo `currentColor`, animation vẫn chạy nhưng không đổi màu theo theme); favicon SVG
  động (chỉ Firefox hỗ trợ, gây xao nhãng); thêm package `png-to-ico` (2 dependency mới cho việc 30 dòng code làm được).

## R15. Làm lại giao diện hub: terminal + arcade (bổ sung 2026-12-18, sau converge)

Nguồn: prototype `assets/hub-proposals/v1-terminal-arcade.html` (đã chọn) và `v4-pixel-retro.html` (loại); so sánh ở
`assets/hub-proposals/review.html`.

- **Câu chữ** — trường mới `profile.hub = { command: "vibe-coder --fullstack", line: "Mostly remote, coding from the farm these
  days." }` trong `src/_data/profile.js` (một nguồn; đổi ⇒ CI báo hub lệch như SC-009). `role`/`tagline` không đổi ⇒ about,
  footer, CV, JSON-LD của 3 site giữ nguyên (FR-016). `HUB.description` viết lại quanh role + `profile.hub.line`.
  - Đã loại: sửa `profile.role` cho cả 4 site — đổi CV/JSON-LD `jobTitle`, ngoài phạm vi.
- **Dòng lệnh gõ chữ** — chỉ CSS: `<span class="typed">` chứa đủ chữ trong HTML, animation `width: 0 → Nch` với
  `steps(N)` (N = số ký tự, render vào `style="--n: 22"` từ template). Font mono ⇒ `ch` đúng cả với font dự phòng. Con trỏ
  `aria-hidden`, nháy `steps(1) 4` lần rồi đứng yên (cùng quy tắc logo, WCAG 2.2.2). Reduced-motion ⇒ hiện đủ ngay.
  - Đã loại: gõ bằng JS (tốn ngân sách, chữ không có khi tắt JS).
- **Glitch tên** — animation `text-shadow` lệch 2 màu (accent/primary) + `clip-path` theo bậc, chạy **1 lần** ≤ 0.8 s.
  - Đã loại: `::before/::after { content: attr(data-text) }` (prototype) — một số trình đọc màn hình đọc lặp tên.
- **Card lối vào** — `li { display: flex }`, `a { flex: 1; display: flex; flex-direction: column }`, blurb `flex: 1` ⇒ 3 card
  cao bằng nhau (sửa lệch chiều cao Blog). Viền 3 px `--ink`, `box-shadow: 6px 6px 0 var(--c)`; hover/focus
  `translate(-2px,-2px)` + bóng 9 px; `:active` `translate(6px,6px)` + bóng 0. Màu `--c`: blog primary-600 / dark primary-400,
  work accent-600 / dark **accent-400 (token mới `#f2804f`)**, about neutral-700 / dark neutral-400.
  - Tương phản: nhãn `[ 0n ]` chữ trắng trên `--c` (light ≥ 5:1), chữ neutral-950 trên `--c` (dark ≥ 6:1); accent-500 trên
    neutral-900 chỉ 3.8:1 ⇒ không dùng cho chữ trong dark, nên thêm accent-400. Lời gọi `READ ▶`: chữ màu muted (AA), chỉ
    mũi tên mang `--c`. Token mới chỉ phát ra CSS khi được dùng ⇒ `main.css` 3 site không đổi.
- **Nền trang trí** — lưới 32 px (`linear-gradient`) + scanline (`repeating-linear-gradient`, alpha ≤ 0.03) trên `body`,
  khung HUD 4 góc + nhãn `NGOCLB.COM` / `READY_` (`aria-hidden`, ẩn nhãn < 640 px). Canvas hình khối + parallax (R10) và lớp
  hình khối CSS giữ nguyên, giảm opacity cho khỏi rối. Forced colors: ẩn nền/HUD, bỏ bóng card.
- **Font** — JetBrains Mono (OFL 1.1) **một** weight (700), subset Latin cơ bản + `▶ ▸ ◐ ·`, woff2 ≤ 16 KB, commit ở
  `src/assets/fonts/jetbrains-mono-700.woff2` + `OFL.txt` (nguồn: bản phát hành chính thức JetBrains, subset bằng `fontkit` /
  `pyftsubset` lúc chuẩn bị, không thêm dependency runtime). Passthrough → `/hub-assets/jbm-700.woff2`; `@font-face` với
  `font-display: optional` + `<link rel="preload" as="font" type="font/woff2" crossorigin>` ⇒ không CLS (font chưa sẵn thì
  lần đầu dùng font hệ thống). Chỉ dùng cho dòng lệnh, nhãn, nút; h1 (LCP) giữ `--font-sans`.
  - Constitution 1.2.0 II cấm "font ngoài" (CDN) — font tự host trong `/hub-assets/` không vi phạm.
  - Đã loại: font pixel (khó đọc ở cỡ nhỏ); chỉ font hệ thống (mỗi máy một kiểu, mất cá tính).
- **CSS dùng chung cho spec 006 (`feat/006-arcade-theme-sites`)** — card / nút / nhãn / bóng / nhấn-lún đặt trong `src/assets/css/arcade.css` (class tiền tố
  `arc-`, chỉ dùng biến token + vài biến cục bộ `--c`, `--ink`). Spec 004 chỉ import vào `hub.css`; `main.css` **không**
  import (FR-016) — spec 006 (`feat/006-arcade-theme-sites`) sẽ làm.
- **Ngân sách** — `verify:hub` (10) tính thêm font: `index.html` + `hub.css` + `hub.js` + `icon.svg` gzip + font (woff2 không
  nén lại) ≤ 50 KB; dự kiến ~10 KB + ~16 KB.
