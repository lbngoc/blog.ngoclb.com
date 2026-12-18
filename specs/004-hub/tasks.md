---

description: "Task list — spec 004 hub ngoclb.com"
---

# Tasks: Trang hub tối giản tại ngoclb.com

**Input**: Design documents from `specs/004-hub/` — [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Prerequisites**: constitution 1.2.0 (đã sửa trong nhánh, commit ở T001)

**Tests**: Có — dự án dùng `node --test` + `scripts/verify.mjs` làm chốt chặn (constitution I: gãy link là lỗi chặn
release; plan R12). Test nằm trong phase của story liên quan.

**Organization**: Theo user story của spec (US1–US5).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: chạy song song được (khác file, không phụ thuộc task chưa xong)
- **[Story]**: US1–US5 theo spec.md
- Đường dẫn tính từ gốc repo

## Path Conventions

Repo nhiều site của spec 003: template `src/sites/<s>/`, phần chung `src/shared/`, `src/_includes/`, dữ liệu `src/_data/`,
thư viện `lib/`, script `scripts/`, test `test/`, project domain cũ `legacy-domain/`. Output `_site/<s>/` (không commit);
`legacy-domain/functions/_rules.js` + `legacy-domain/public/**` **được commit**.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: nền tài liệu + lệnh npm

- [X] T001 Commit `.specify/memory/constitution.md` 1.2.0 (đã sửa: I ngoại lệ gốc `ngoclb.com/`, II hub vanilla JS không dependency runtime, IV canonical hub, ràng buộc kỹ thuật thêm hub) cùng `specs/004-hub/**` — commit đầu tiên, trước mọi task code
- [X] T002 Thêm script vào `package.json` theo contracts/build-contract.md §1: `build:hub` (`rm -rf _site/hub && SITE=hub eleventy && tailwindcss -i src/assets/css/hub.css -o _site/hub/hub-assets/hub.css --minify && node scripts/fingerprint-assets.mjs _site/hub --prefix /hub-assets/`), `verify:hub` (`node scripts/verify.mjs --site hub`), `legacy:build` (`npm run build:blog && npm run build:hub && npm run legacy:rules` — sửa sau /speckit-analyze U1: `legacy:rules` cần `_site/blog/_redirects`), `dev:hub` (`SITE=hub run-p dev:hub:11ty dev:hub:css`, `dev:hub:11ty` = `SITE=hub eleventy --serve`, `dev:hub:css` = tailwind `hub.css` `--watch` ra `_site/hub/hub-assets/hub.css`); **chưa** sửa `build` (làm ở T030)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: `SITE=hub` build được một trang khung, đồng bộ được vào `legacy-domain/public/`, 3 site không đổi output

**⚠️ CRITICAL**: chưa xong phase này thì không làm user story

- [X] T003 Trong `src/_data/sites.js` (research R1, data-model §1): thêm trường `blurb` (≤ 60 ký tự, tiếng Anh) cho blog/work/about (vd "Notes on web dev, tooling and side projects" / "Selected projects, web to mobile" / "Profile, experience and contact"); thêm `export const HUB = { key: "hub", origin: "https://ngoclb.com", name: "ngoclb", description: <≤ 160 ký tự có "Fullstack Developer" + tagline, không "freelancer">, feed: false, comments: false, indexing: true, outDir: "_site/hub", templates: "src/sites/hub/", content: [], taxonomies: [], assetPrefix: "/hub-assets/", deployDir: "legacy-domain/public" }` và `export const ALL_SITES = { ...SITES, hub: HUB }`; `resolveSite()` tra `ALL_SITES`, thông báo lỗi đổi thành `"SITE phải là một trong blog|work|about|hub"`; `export default SITES` giữ nguyên 3 site
- [X] T004 Trong `src/_data/site.js`: `indexing` = `current.indexing ?? process.env.SITE_INDEXING === "true"` (hub luôn `true`, 3 site như cũ); `menu` vẫn sinh từ `SITES` (không có hub)
- [X] T005 [P] Cập nhật `test/sites.test.js`: `SITES` đúng 3 khóa `blog, work, about`; `resolveSite("hub")` trả `HUB` với `origin` `https://ngoclb.com`, `assetPrefix` `/hub-assets/`; `resolveSite("x")` ném lỗi có chuỗi `blog|work|about|hub`; mỗi `SITES[k].blurb` có và ≤ 60 ký tự; menu của `site.js` (với `SITE=blog`) không có URL `https://ngoclb.com/`
- [X] T006 Trong `eleventy.config.js` (research R2): import `ALL_SITES`; vòng ignore template/content site khác lặp `ALL_SITES` (giữ ngoại lệ `content/projects` chỉ cho 3 site); khi `SITE.key === "hub"`: ignore thêm `content/**`, `src/shared/_redirects.njk`, `src/shared/_headers.njk`, `src/shared/404.njk`; bỏ passthrough Alpine, KaTeX, `content/static`, `content/images`, `src/assets/js`; passthrough `src/sites/hub/hub.js` → `hub-assets/hub.js` và `src/sites/hub/icon.svg` → `hub-assets/icon.svg`; không đăng ký `eleventy.after` copyBundleAssets cho hub nếu nó ghi file thừa (kiểm output)
- [X] T007 [P] Tách khối `@theme { … }` và dòng `@custom-variant dark (…)` từ `src/assets/css/main.css` sang file mới `src/assets/css/tokens.css`; `main.css` thay bằng `@import "./tokens.css";` ngay sau `@import "tailwindcss";` (research R5)
- [X] T008 [P] Tạo `src/assets/css/hub.css`: `@import "tailwindcss" source(none);`, `@import "./tokens.css";`, `@source "../../sites/hub";`, `@source "../../_includes/layouts/hub.njk";`, `@source "../../_includes/partials/icons.njk";` + `@layer base` focus-visible giống main.css (`outline 2px var(--color-primary-600)`, dark `--color-primary-400`)
- [X] T009 [P] `lib/fingerprint.js`: `ASSET_REF` và `fingerprintHtml` nhận tiền tố (mặc định `/assets/`, hành vi 3 site không đổi) — vd `assetRef(prefix)` trả regex; `scripts/fingerprint-assets.mjs` đọc cờ `--prefix <p>` (mặc định `/assets/`); cập nhật `test/fingerprint.test.js` thêm ca `/hub-assets/hub.css` có `?v=<hash>`
- [X] T010 Tạo `src/_includes/layouts/hub.njk` (không kế thừa `base.njk`): `<!doctype html><html lang="en">`, `<head>` có `meta charset`, `viewport`, `{% include "partials/theme-script.njk" %}`, `{% block head %}`, `<link rel="icon" href="/hub-assets/icon.svg" type="image/svg+xml">`, `<link rel="stylesheet" href="/hub-assets/hub.css">`, `<script defer src="/hub-assets/hub.js"></script>`; `<body>` nền/chữ token (`bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100`), `{{ content | safe }}`; không footer năm, không analytics
- [X] T011 Tạo khung `src/sites/hub/index.njk` (`layout: layouts/hub.njk`, `permalink: /`, `eleventyExcludeFromCollections: true`) chỉ có `<main id="main"><h1>{{ profile.name }}</h1></main>`; tạo `src/sites/hub/hub.js` rỗng có chú thích đầu file (vanilla, không thư viện — constitution 1.2.0 II) và `src/sites/hub/icon.svg` (hình khối đơn giản 32×32, màu primary token `#1d63d1`, không text)
- [X] T012 Mở rộng `legacy-domain/generate-rules.mjs` (research R8, data-model §7): bỏ khóa `public/index.html` meta-refresh; thêm đồng bộ `_site/hub/` → `legacy-domain/public/` cho tập sở hữu `index.html`, `404.html`, `robots.txt`, `sitemap.xml`, `hub-assets/**` (ghi file, xoá file hub thừa trong `public/hub-assets/` và các file gốc thuộc tập nếu output không còn); **không** đụng `public/_routes.json`, `public/_headers`; `--check` so byte toàn bộ tập sở hữu + `functions/_rules.js`, liệt kê file lệch/thiếu/thừa, exit 1; thiếu `_site/hub/index.html` ⇒ báo "chạy `npm run build:hub` trước" và exit 1. Tách logic thuần (tính danh sách file, so sánh) thành hàm export để test
- [X] T013 Kiểm nền: `npm run build:blog && npm run build:work && npm run build:about` trên nhánh và trên `main` (build `main` trong worktree tạm `git worktree add <tmp> origin/main`, xoá sau khi so), `diff -r` 3 output (gồm `assets/main.css`) — phải 0 khác biệt (FR-016; T013 chạy trước US5 nên chưa có thay đổi brand); `npm run build:hub` sinh `_site/hub/index.html`, `hub-assets/hub.css?v=` đã gắn; `npm run legacy:build` (từ repo sạch) ghi vào `legacy-domain/public/`

**Checkpoint**: `npm test` xanh; hub khung build + đồng bộ được; 3 site không đổi.

---

## Phase 3: User Story 1 — Người xem vào ngoclb.com thấy hub, đi tiếp 1 cú click (Priority: P1) 🎯 MVP

**Goal**: `ngoclb.com/` + `www.` trả hub 200 đủ nội dung, link, SEO; `luongbaongoc.com/` và mọi URL cũ khác không đổi.

**Independent Test**: `npm run legacy:build && npm run preview:legacy` → quickstart §2–§3 (curl theo host,
`check-live --site legacy` 0 lỗi, mở trình duyệt thấy đủ 3 lối vào + 4 social, Tab đúng thứ tự).

### Tests cho US1

- [X] T014 [P] [US1] Thêm vào `test/legacy-domain.test.js` (contracts/routing-contract.md §1–§2, data-model §5): host `ngoclb.com` và `www.ngoclb.com` với `/`, `/?utm_source=x`, `/index.html` ⇒ `{ serve: "/" }`; `/robots.txt` ⇒ `{ serve: "/robots.txt" }`; `/sitemap.xml` ⇒ `{ serve: "/sitemap.xml" }`; host `localhost`/`ngoclb-legacy.pages.dev` cũng `serve`; host `luongbaongoc.com`/`www.luongbaongoc.com` với `/`, `/index.html`, `/robots.txt`, `/sitemap.xml` ⇒ 301 `https://about.ngoclb.com/…` như cũ (không `serve`); `/favicon.ico`, `/index.xml`, `/sitemap_index.xml`, `/404.html`, `/2020/10/tracking-redirects-with-curl` ⇒ kết quả y hệt trước (301)
- [X] T015 [P] [US1] Tạo `test/hub-function.test.js`: import `onRequest` từ `legacy-domain/functions/[[path]].js` với `env.ASSETS.fetch` giả (ghi lại URL được gọi, trả `Response` 200 body `"HUB"` + `Content-Type: text/html; charset=utf-8`); `https://ngoclb.com/?a=1` ⇒ 200 body `HUB`, ASSETS được gọi với path `/`, có `Cache-Control: public, max-age=0, must-revalidate`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, **không** `X-Robots-Tag`; `https://ngoclb-legacy.pages.dev/` ⇒ có `X-Robots-Tag: noindex`; `https://ngoclb.com/vultr-vps` ⇒ 302 không gọi ASSETS; `https://luongbaongoc.com/` ⇒ 301 about, không gọi ASSETS
- [X] T016 [P] [US1] Tạo `test/hub-routes.test.js`: đọc `legacy-domain/public/_routes.json` — `version` 1, `include` `["/*"]`, `exclude` đúng `[HUB.assetPrefix + "*"]`; không URL nào của `legacy/url-inventory.json` và không `from` nào của `legacy-domain/functions/_rules.js` (`legacy`, `aliases`) bắt đầu bằng `HUB.assetPrefix`; `public/_headers` có khối `/hub-assets/*` với `immutable`

### Implementation cho US1

- [X] T017 [US1] `legacy-domain/lib/resolve.js`: export `HUB_HOSTS` (mọi host không thuộc `LUONGBAONGOC` — giữ nhánh luongbaongoc chạy trước) và `HUB_PATHS = { "/": "/", "/index.html": "/", "/robots.txt": "/robots.txt", "/sitemap.xml": "/sitemap.xml" }`; trong `resolve()` sau nhánh luongbaongoc, trước bảng legacy: path khớp chính xác `HUB_PATHS` ⇒ `return { serve: HUB_PATHS[path] }`; cập nhật JSDoc `@returns` (data-model §5)
- [X] T018 [US1] `legacy-domain/functions/[[path]].js`: `onRequest({ request, env })` — kết quả có `serve` ⇒ `const res = await env.ASSETS.fetch(new URL(serve, request.url))`, tạo `new Response(res.body, res)` rồi set `Cache-Control`, `X-Content-Type-Options`, `Referrer-Policy` và `X-Robots-Tag: noindex` khi `hostname.endsWith(".pages.dev")` (routing-contract §1, §3); không thì `Response.redirect` như cũ
- [X] T019 [P] [US1] Tạo `legacy-domain/public/_routes.json` `{ "version": 1, "include": ["/*"], "exclude": ["/hub-assets/*"] }` và `legacy-domain/public/_headers` (`/hub-assets/*` → `Cache-Control: public, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff`) — viết tay (routing-contract §4)
- [X] T020 [P] [US1] Thêm icon `github`, `stackoverflow`, `mail` vào macro `src/_includes/partials/icons.njk` (logo GitHub/Stack Overflow từ Simple Icons CC0, `fill="currentColor"`; `mail` là icon nét); ghi nguồn trong chú thích đầu file
- [X] T021 [US1] Viết `src/sites/hub/index.njk` theo contracts/ui-contract.md §1–§2: `<main id="main">` gồm `<h1>{{ profile.name }}</h1>`, role `{{ profile.role }}`, tagline `{{ profile.tagline }}`; `<nav aria-label="Sites"><ul>` lặp `["blog","work","about"]` qua `sites[k]` ⇒ một `<a href="{{ sites[k].origin }}/">` bao nhãn `sites[k].name` + `sites[k].blurb` (khối ≥ 56 px cao, 1 cột mobile, 3 cột từ `md`, hover/focus đổi nền/viền); `<nav aria-label="Elsewhere"><ul>` lặp `profile.social` (icon + nhãn chữ, vùng bấm ≥ 44×44 px) + link `mailto:{{ profile.email }}` nhãn "Email {{ profile.email }}"; không `<img>`, không tài nguyên ngoài; tương phản AA light/dark bằng token
- [X] T022 [US1] SEO trong `{% block head %}` của `src/sites/hub/index.njk` (hoặc partial `src/_includes/partials/hub-seo.njk`) theo ui-contract §4: `<title>Ngoc Luong, Fullstack Developer · ngoclb</title>` (ghép từ `profile.name`, `profile.role`), `meta description` = `HUB.description`, canonical + `og:url` `https://ngoclb.com/` cố định, `og:type website`, `og:site_name ngoclb`, `og:locale en_US`, `og:title`, `og:description`, `og:image` = `https://about.ngoclb.com` + `profile.avatar` kèm `og:image:width`/`og:image:height` (data file mới `src/_data/hubOgImage.js` đọc kích thước `content/images/profile.jpg` bằng `sharp` — chỉ chạy khi `SITE=hub`, site khác trả `null`) và `og:image:alt`, `twitter:card summary`; **không** `meta robots`
- [X] T023 [US1] `lib/filters/json-ld.js`: export `hubJsonLd()` trả `safeJson({"@context":"https://schema.org","@graph":[WebSite, Person]})` — `WebSite { "@id": "https://ngoclb.com/#website", url: "https://ngoclb.com/", name: "ngoclb", publisher: { "@id": PERSON_ID } }`, `Person` = `personNode()` với `sameAs` = social ∪ `[SITES.blog.origin + "/", SITES.work.origin + "/", SITES.about.origin + "/"]`; đăng ký filter `hubJsonLd` trong `eleventy.config.js`; nhúng `<script type="application/ld+json">` trong head hub; không đổi nhánh `jsonLd` của 3 site; thêm ca vào `test/seo.test.js`
- [X] T024 [P] [US1] `src/shared/sitemap.xml.njk`: thêm nhánh `{%- elif site.key == "hub" %}` chỉ một `<url><loc>https://ngoclb.com/</loc></url>` (không `lastmod`); kiểm `src/shared/robots.txt.njk` cho hub ra `User-agent: *` / `Allow: /` / `Sitemap: https://ngoclb.com/sitemap.xml` (nhờ `indexing: true`)
- [X] T025 [P] [US1] Tạo `src/sites/hub/404.njk` (`permalink: /404.html`, layout hub): tiêu đề "Not found", link về `/` và 3 subdomain, `meta robots noindex` chỉ trên trang 404 này (research R7)
- [X] T026 [US1] `scripts/check-live.mjs` chế độ `legacy` (research R12): mục inventory `path === "/"` ⇒ mong 200, `content-type` có `text/html`, body chứa `href="https://blog.ngoclb.com/"`, `href="https://work.ngoclb.com/"`, `href="https://about.ngoclb.com/"`, không `Location`; thêm task `/robots.txt` (200, chứa `Sitemap: https://ngoclb.com/sitemap.xml`) và `/sitemap.xml` (200, chứa `<loc>https://ngoclb.com/</loc>`); mọi mục khác giữ nguyên logic; chế độ `luongbaongoc` giữ `/` → about và thêm ca `/robots.txt` → `https://about.ngoclb.com/`
- [X] T027 [US1] Build + đồng bộ + chạy thử: `npm run legacy:build`, `npm run preview:legacy`, chạy các lệnh curl quickstart §2 (gồm `-H "Host: luongbaongoc.com"`) và `node scripts/check-live.mjs --site legacy --origin http://localhost:8789` — 0 lỗi; commit nguồn + `legacy-domain/public/**`

**Checkpoint**: MVP — hub hiện ở `/`, redirect không hồi quy (bản tĩnh, chưa canvas, chưa nút theme).

---

## Phase 4: User Story 2 — Build, deploy hub từ cùng repo, thử được cục bộ (Priority: P1)

**Goal**: hub nằm trong `npm run build`/CI, verify chặn mọi vi phạm contract, output commit luôn khớp nguồn, tài liệu đủ để deploy.

**Independent Test**: repo sạch → `npm test && npm run build` xanh; sửa tagline trong `src/_data/profile.js` mà không sinh lại ⇒
`npm run build` đỏ ở `legacy:check`; sinh lại ⇒ xanh (SC-009).

### Tests cho US2

- [X] T028 [P] [US2] Tạo `test/hub-sync.test.js` cho hàm export của `legacy-domain/generate-rules.mjs` (T012), dùng thư mục tạm `mkdtemp`: đồng bộ ghi đủ tập sở hữu; asset cũ `public/hub-assets/old.js` bị xoá; `_routes.json`, `_headers` giữ nguyên byte; `--check` báo lệch khi một byte đổi, khi thiếu file, khi có file thừa trong `hub-assets/`
- [X] T029 [P] [US2] Test tất định trong `test/hub-sync.test.js` (hoặc script kiểm trong T034): chạy `npm run build:hub` hai lần, băm toàn bộ `_site/hub/**` — trùng nhau; output không chứa năm hiện tại dạng `© 20xx`/ngày build, sitemap không `lastmod` (research R8)

### Implementation cho US2

- [X] T030 [US2] `package.json`: `build` = `build:blog && build:work && build:about && build:hub && verify:blog && verify:work && verify:about && verify:hub && legacy:check`; chú thích đầu `.github/workflows/build.yml` thêm "hub" (job không đổi vì gọi `npm run build`)
- [X] T031 [US2] `scripts/verify.mjs`: nhánh `--site hub` (đọc `_site/hub`, bỏ qua các nhóm chỉ dành cho blog/work/about như redirects/taxonomy/nav/giscus/sidebar) kiểm đủ 11 điều kiện fail của contracts/build-contract.md §2: (1) 3 lối vào đúng `SITES[k].origin + "/"` + 4 social đúng `profile`; (2) canonical/`og:url` `https://ngoclb.com/`, có title/description/`og:image`; (3) JSON-LD parse được, có `WebSite` + `Person`, `sameAs` đủ; (4) không `noindex` ở `index.html`, robots có `Sitemap:` và không `Disallow: /`, sitemap đúng 1 `<loc>https://ngoclb.com/</loc>`; (5) không `/freelanc/i` ở mọi file; (6) không `<script src>`/`<link href>`/CSS `url()`/`@import` tới host ngoài, không chuỗi `alpine`; (7) h1 + 3 lối vào + 4 social có trong HTML tĩnh; (8) mọi `/hub-assets/…` tham chiếu có file, mọi file output thuộc tập sở hữu (data-model §4); (9) không path output (trừ `/`) trùng `legacy/url-inventory.json` hoặc `from` trong `legacy-domain/functions/_rules.js`; (10) gzip (`zlib.gzipSync`) `hub.js` ≤ 5 KB và `index.html`+`hub.css`+`hub.js`+`icon.svg` ≤ 50 KB, in số đo; (11) đích lối vào tồn tại khi `_site/<k>/index.html` có (dùng lại khối kiểm chéo 5c)
- [X] T032 [P] [US2] Cập nhật `legacy-domain/README.md`: bảng `ngoclb.com` thêm dòng hub (`/`, `/index.html`, `/robots.txt`, `/sitemap.xml` → 200 file hub; `/hub-assets/*` tĩnh); bảng `luongbaongoc.com` ghi rõ không đổi; mục "Cấu hình Pages" không đổi; mục sinh file: `npm run build:blog && npm run build:hub && npm run legacy:rules`, file viết tay `_routes.json`/`_headers`; mục "Thử cục bộ" theo quickstart §2; mục rollback (build-contract §3)
- [X] T033 [P] [US2] Cập nhật bảng "Thư mục"/site trong `CLAUDE.md` (dòng site 11ty: thêm hub `SITE=hub` → `ngoclb.com/` qua `legacy-domain/`) nếu bảng có liệt kê site; không đổi phần khác
- [X] T034 [US2] Chạy `npm test && npm run build` trên repo sạch — xanh; thử SC-009: sửa tạm `profile.tagline` → `npm run build` đỏ ở `legacy:check` (hoặc `verify:hub`) → hoàn tác → xanh; ghi kết quả vào mục Notes cuối file này

**Checkpoint**: CI chặn được output lệch và vi phạm contract.

---

## Phase 5: User Story 3 — Hiệu ứng hình khối / canvas, tôn trọng reduced-motion (Priority: P2)

**Goal**: lớp hình khối CSS luôn có + canvas trôi chậm có parallax, dừng khi ẩn/ngoài màn hình/reduced-motion, lỗi thì im lặng.

**Independent Test**: quickstart §4 (bình thường / reduced-motion / tắt JS / canvas lỗi / tab ẩn / parallax / forced colors).

- [X] T035 [P] [US3] Lớp trang trí tĩnh trong `src/sites/hub/index.njk` + `src/assets/css/hub.css` (ui-contract §3, research R10): `<div class="decor" aria-hidden="true">` 4–6 hình (SVG inline: tròn, vuông bo, tam giác, vòng viền) `position: fixed`, `pointer-events: none`, `z-index` dưới `main`, màu token, opacity ≤ 0.35, vị trí theo breakpoint không che chữ ở 320 px; `<canvas class="decor-canvas" aria-hidden="true">` `position: fixed; inset: 0; pointer-events: none; opacity: 0; transition: opacity 600ms`; `@media (forced-colors: active) { .decor, .decor-canvas { display: none } }`; không animation CSS khi `prefers-reduced-motion: reduce`
- [X] T036 [US3] Phần canvas trong `src/sites/hub/hub.js` (IIFE riêng, `try/catch` toàn bộ, không `console.error`): khởi động sau `load` + `requestIdleCallback` (fallback `setTimeout` 1500 ms); `getContext("2d")` null ⇒ thoát; DPR tối đa 2, resize theo viewport; 8–18 hình theo diện tích viewport, loại tròn/vuông bo/tam giác/đoạn-vòng viền, độ sâu ngẫu nhiên có seed cố định; màu đọc từ `getComputedStyle(document.documentElement)` các biến `--color-primary-400/500`, `--color-accent-500`, `--color-neutral-400`, đọc lại khi `themechange`; trôi ≤ 12 px/s, xoay ≤ 6°/s, quấn biên; một vòng `requestAnimationFrame`, không cấp phát mỗi khung; vẽ khung đầu rồi thêm class bật `opacity: 1`
- [X] T037 [US3] Parallax trong `src/sites/hub/hub.js`: `pointermove` chỉ khi `e.pointerType === "mouse"`; `deviceorientation` chỉ khi `typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function"` (không bao giờ xin quyền); offset theo độ sâu từng hình, biên độ ≤ 24 px, lerp mượt trong vòng rAF; chỉ dịch hình trên canvas
- [X] T038 [US3] Dừng/chạy trong `src/sites/hub/hub.js`: `visibilitychange` (`document.hidden` ⇒ huỷ rAF), `IntersectionObserver` trên canvas, `matchMedia("(prefers-reduced-motion: reduce)")` — đang bật lúc tải ⇒ không khởi động; sự kiện `change` bật ⇒ dừng + ẩn canvas (bỏ class opacity), tắt ⇒ khởi động lại
- [X] T039 [P] [US3] Test `test/hub-js.test.js` bằng `node:vm` với DOM giả tối thiểu (theo cách `test/main-js.test.js` đang làm): `getContext` trả `null` ⇒ không ném lỗi; reduced-motion `matches: true` ⇒ không gọi `requestAnimationFrame`; có `DeviceOrientationEvent.requestPermission` ⇒ không đăng ký `deviceorientation` và không gọi `requestPermission`
- [X] T040 [US3] `npm run build:hub && npm run verify:hub` (ngân sách JS ≤ 5 KB gzip vẫn đạt) → `npm run legacy:rules`; kiểm quickstart §4 trong `npm run preview:legacy`; commit nguồn + `legacy-domain/public/**`

**Checkpoint**: hiệu ứng chạy, mọi trường hợp tắt đều sạch.

---

## Phase 6: User Story 4 — Theme đồng bộ với các subdomain (Priority: P3)

**Goal**: hub áp theme chung trước khi vẽ (đã có nhờ `theme-script.njk`), có nút đổi theme ghi cookie chung.

**Independent Test**: quickstart §5 (sau deploy production cho phần cookie chéo subdomain; cục bộ kiểm nút + cookie chặn).

- [X] T041 [P] [US4] Tạo `lib/theme-cookie.js` export hằng `THEME_COOKIE = { name: "theme", values: ["light", "dark"], maxAge: 31536000, attrs: "Path=/; Max-Age=31536000; SameSite=Lax", domain: "ngoclb.com", hostPattern: "(^|\\.)ngoclb\\.com$" }` (data-model §6) — chỉ dùng cho test, không nhúng vào output 3 site
- [X] T042 [US4] Nút theme trong `src/sites/hub/index.njk` (ui-contract §5): `<button class="theme-toggle" type="button" hidden aria-label="Theme: system">` góc trên phải, 44×44 px, 3 icon system/light/dark (SVG `aria-hidden`, ẩn/hiện bằng class theo `data-mode`), nằm trước `main` trong thứ tự Tab
- [X] T043 [US4] Phần theme trong `src/sites/hub/hub.js` (IIFE riêng, `try/catch`): đọc cookie `theme` (regex `/(?:^|; )theme=(light|dark)(?:;|$)/`), bỏ `hidden`; bấm ⇒ chu kỳ `system → light → dark → system`; ghi `theme=<v>; Path=/; Max-Age=31536000; SameSite=Lax` + `; Secure` khi HTTPS + `; Domain=ngoclb.com` khi host khớp `(^|\.)ngoclb\.com$`; `system` ⇒ xoá bằng `Max-Age=0` cùng thuộc tính; cookie bị chặn ⇒ vẫn đổi class trong phiên; toggle `document.documentElement.classList` `dark`, cập nhật `aria-label` `Theme: system|light|dark` và `data-mode`, phát `window.dispatchEvent(new CustomEvent("themechange", { detail: { dark } }))`; ở `system` lắng nghe `prefers-color-scheme` `change`
- [X] T044 [P] [US4] Tạo `test/theme-cookie.test.js`: so `THEME_COOKIE` với 3 nơi cài đặt — `src/_includes/partials/theme-script.njk`, `src/assets/js/main.js`, `src/sites/hub/hub.js` — mỗi file chứa `Path=/`, `Max-Age=31536000` (hoặc `maxAge` 31536000 ghép chuỗi), `SameSite=Lax`, `Domain=ngoclb.com`, regex tên cookie `theme=(light|dark)` và mẫu host `ngoclb\.com$`; thêm ca vào `test/hub-js.test.js`: `document.cookie` setter ném lỗi ⇒ bấm nút vẫn đổi class `dark`, không ném
- [X] T045 [US4] `npm run build:hub && npm run verify:hub` (JS tổng ≤ 5 KB gzip) → `npm run legacy:rules`; kiểm nút bằng bàn phím + VoiceOver trong preview; commit nguồn + `legacy-domain/public/**`

**Checkpoint**: 4 story xong (US5 tiếp theo).

---

## Phase 7: User Story 5 — Nhận diện thương hiệu thống nhất: logo + favicon (Priority: P2)

**Goal**: logo B `>ngoclb_` (một nguồn) ở header 3 site + hub, con trỏ nháy ≤ 5 s, bộ favicon/manifest mới cho 4 site.

**Independent Test**: build 4 site → header có logo SVG, tab có favicon `>_`, `/manifest.json` tên "ngoclb"; reduced-motion ⇒
con trỏ không nháy; `npm run brand:check` xanh (spec US5, research R14a, ui-contract §7).

- [X] T046 [P] [US5] Tạo `src/assets/brand/icon.svg` từ `specs/004-hub/assets/logo-proposals/icon-B.svg` (viewBox `0 0 32 32`, ô `#1d63d1` bo `rx="7"`, `>` + `_` trắng nét 3.2 đầu tròn, không text); `eleventy.config.js`: passthrough file này → `favicon.svg` cho blog/work/about và → `hub-assets/icon.svg` cho hub (thay passthrough `src/sites/hub/icon.svg` của T006, xoá file tạm `src/sites/hub/icon.svg`); hub thêm passthrough `content/static/apple-touch-icon.png` → `hub-assets/apple-touch-icon.png` — kiểm file có trong `_site/hub/hub-assets/` vì hub ignore `content/**` (T006); nếu Eleventy bỏ qua passthrough từ thư mục bị ignore thì thay bằng bước `cp content/static/apple-touch-icon.png _site/hub/hub-assets/` trong script `build:hub` (trước fingerprint)
- [X] T047 [P] [US5] Tạo `lib/brand/ico.js` export `pngsToIco(pngBuffers: {size, data}[]) → Buffer` (ICONDIR: reserved 0, type 1, count n; mỗi ICONDIRENTRY: width/height (0 nghĩa là 256), 0 màu, planes 1, bpp 32, bytes, offset; dữ liệu PNG nối sau) và `test/brand.test.js`: ICO từ 2 PNG 16 + 32 có header đúng, 2 entry kích thước 16/32, payload bắt đầu bằng chữ ký PNG `\x89PNG`
- [X] T048 [US5] Tạo `scripts/brand.mjs`: đọc `src/assets/brand/icon.svg`, `sharp` render PNG 16, 32, 192, 512 (nền trong suốt ngoài ô bo) và `apple-touch-icon.png` 180 (nền đặc `#1d63d1`, không bo — iOS tự bo); `favicon.ico` = `pngsToIco` 16 + 32; `manifest.json` = `{ "name": "ngoclb", "short_name": "ngoclb", "icons": [192, 512 png], "theme_color": "#1d63d1", "background_color": "#ffffff", "display": "standalone" }` (JSON 2 space + newline); ghi vào `content/static/` đúng tên cũ (`favicon-16x16.png`, `favicon-32x32.png`, `favicon.ico`, `apple-touch-icon.png`, `android-chrome-192x192.png`, `android-chrome-512x512.png`, `manifest.json`); `--check` so byte, lệch ⇒ exit 1 kèm "chạy `npm run brand` rồi commit". `package.json`: `brand`, `brand:check`; `build` thêm `npm run brand:check &&` ở đầu. Chạy `npm run brand`, kiểm `npm run brand:check` hai lần xanh (tất định), commit file sinh; ghi chú `test/brand.test.js` thêm ca `manifest.json` parse được, `name` = `ngoclb`, không chuỗi `Chunky Poster`
- [X] T049 [P] [US5] Tạo `src/_includes/partials/logo.njk` từ `specs/004-hub/assets/logo-proposals/logo-B.svg`: `<svg class="logo {{ cls }}" viewBox="0 0 148 40" width="{{ w or 111 }}" height="{{ h or 30 }}" role="img" aria-labelledby="logo-title-{{ id }}"><title id="logo-title-{{ id }}">ngoclb</title>…` — chữ `stroke="currentColor"`, `>` `stroke="var(--color-accent-500)"`, con trỏ `<rect class="logo-cursor" fill="var(--color-primary-600)">` (dark: `.dark .logo-cursor { fill: var(--color-primary-400) }` trong brand.css); macro nhận `cls`, `w`, `h`, `id`, `decorative` (true ⇒ `aria-hidden="true"`, bỏ `role`/`title`); ≤ 1.5 KB
- [X] T050 [P] [US5] Tạo `src/assets/css/brand.css`: `@keyframes logo-blink { 50% { opacity: 0 } }`, `.logo-cursor { animation: logo-blink 1s steps(1, end) 4 }`, `.dark .logo-cursor { fill: var(--color-primary-400) }`, `@media (prefers-reduced-motion: reduce) { .logo-cursor { animation: none } }`; `@import "./brand.css";` trong `src/assets/css/main.css` và `src/assets/css/hub.css`
- [X] T051 [US5] `src/_includes/partials/header.njk`: thay `⌈ {{ site.title }} ⌋` bằng logo (`aria-label="ngoclb — {{ site.name }} home"` trên `<a>`, logo `decorative` vì link đã có nhãn; cao 28 px mobile, 32 px từ `sm`, màu `text-neutral-900 dark:text-neutral-50`); `src/_includes/layouts/base.njk` head: `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`, `<link rel="icon" href="/favicon.ico" sizes="32x32">`, `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`, `<link rel="manifest" href="/manifest.json">`, `<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">` + `<meta name="theme-color" content="#0b0b0d" media="(prefers-color-scheme: dark)">`; `src/_data/site.js` `copyright`: `<strong>⌈ ngoclb ⌋</strong>` → `<strong>ngoclb</strong>`
- [X] T052 [US5] Hub: `src/sites/hub/index.njk` thêm logo `decorative` cao 28 px góc trên trái (trên h1, không trong `nav`); `src/_includes/layouts/hub.njk` thêm `<link rel="apple-touch-icon" href="/hub-assets/apple-touch-icon.png">`
- [X] T053 [US5] `scripts/verify.mjs` nhóm `brand` cho blog/work/about + hub theo contracts/build-contract.md §4: logo SVG có `<title>ngoclb</title>` (hoặc `aria-label` link) trong header mọi trang 3 site, không còn `⌈ ngoclb ⌋` trong header; head có `rel="icon"` `/favicon.svg` + `/favicon.ico` và `rel="manifest"`, file tồn tại; `manifest.json` `name` = `ngoclb`; không chuỗi `Chunky Poster` trong output; CSS có `@keyframes logo-blink`, số lần lặp ≤ 5, có khối reduced-motion `animation: none`; head có đúng 2 `meta theme-color` (media light/dark); ngân sách SC-011: gzip(SVG logo inline) + gzip(phần `brand.css`) ≤ 3 KB, in số đo; hub có `/hub-assets/icon.svg` + `/hub-assets/apple-touch-icon.png`
- [X] T054 [US5] `npm test && npm run build && npm run legacy:build`; kiểm thủ công header 3 site + hub (light/dark, mobile/desktop), con trỏ dừng sau ~4 s, reduced-motion không nháy, favicon trên tab (`npm run preview:blog` và `preview:legacy`); commit nguồn + `content/static/` + `legacy-domain/public/**`

**Checkpoint**: 5 story xong.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T055 Rà câu chữ hub (blurb 3 site, `HUB.description`, nhãn social, 404) — chủ site duyệt trước merge; sinh lại output nếu đổi
- [ ] T056 Kiểm thủ công quickstart §3–§6 trong preview: mobile + desktop × light + dark (constitution §Quy trình), Lighthouse mobile ≥ 95 cả 4 nhóm (SC-003), axe 0 serious/critical (SC-004), Network 0 host ngoài và tổng ≤ 50 KB gzip (SC-006), Rich Results/Schema validator 0 lỗi (SC-007); ghi số đo vào Notes
- [X] T057 So lại output 3 site với `main` như T013 (`diff -r` `_site/{blog,work,about}` gồm `assets/main.css`; khác biệt chỉ được nằm trong phần brand của R14a — header logo, link icon/manifest/theme-color trong head, chữ footer, CSS `brand.css`, file favicon/manifest — FR-016; sửa sau /speckit-analyze G1 vì T020, T023, T024 và US5 đổi file dùng chung sau T013); chạy lại `npm test && npm run build` lần cuối, bảo đảm `legacy-domain/public/**` + `functions/_rules.js` khớp (`legacy:check` xanh), mở PR `feat/004-hub` → `main` (mô tả: tóm tắt, ngoại lệ nguyên tắc I, cách rollback; cuối mô tả dòng attribution Claude Code)
- [ ] T058 Sau merge (≤ 30 phút, SC-008): quickstart §7 — `check-live` `legacy` cho `https://ngoclb.com`, `https://www.ngoclb.com`; `luongbaongoc` cho `https://luongbaongoc.com`, `https://www.luongbaongoc.com` (0 lỗi); `curl -sI https://ngoclb-legacy.pages.dev/` có `X-Robots-Tag: noindex`, production không có; kiểm theme chéo subdomain (quickstart §5 bước 1–2); nộp `https://ngoclb.com/sitemap.xml` trên Search Console (thủ công, chủ site) — phần tự động xong 2026-12-18 (`check-live` 4 origin 0 lỗi, `X-Robots-Tag` đúng; xem "Đóng spec" trong spec.md); còn theme chéo + Search Console

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup** → **Foundational** → user story. T001 commit đầu tiên.
- **US1** sau Foundational (cần T003, T006, T010–T012).
- **US2** sau Foundational; T031 kiểm nội dung của US1 nên chạy sau T021–T025 để xanh (có thể viết trước, chạy đỏ).
- **US3** sau Foundational (cần layout + `hub.js`); độc lập US1 về logic, nhưng chia `index.njk`/`hub.css` ⇒ làm sau T021.
- **US4** sau Foundational; chia `hub.js` với US3 ⇒ T043 sau T036–T038 (khác IIFE, cùng file).
- **US5** sau Foundational (T046 sửa passthrough của T006; T052 sau T021 vì cùng `index.njk`; T053 sau T031 vì cùng `verify.mjs`).
- **Polish** sau mọi story.

### User Story Dependencies

| Story | Phụ thuộc | Test độc lập |
|-------|-----------|--------------|
| US1 | Foundational | preview + curl theo host + `check-live --site legacy` |
| US2 | Foundational (+ US1 để verify xanh) | `npm run build` xanh; đổi tagline không sinh lại ⇒ đỏ |
| US3 | Foundational, sau T021 (cùng file) | quickstart §4 |
| US4 | Foundational, sau T038 (cùng `hub.js`) | quickstart §5 + test cookie |
| US5 | Foundational, sau T021, T031 | build 4 site: logo header, favicon, manifest; `brand:check`; reduced-motion |

### Within Each User Story

Test (viết trước, chạy đỏ) → dữ liệu/định tuyến → template → SEO/verify → build + `legacy:rules` → kiểm checkpoint → commit
cả `legacy-domain/public/**`.

### Parallel Opportunities

- Foundational: T005, T007, T008, T009 song song sau T003; T010–T011 sau T006–T008.
- US1: T014, T015, T016 (test) song song; T019, T020, T024, T025 song song; T017 → T018 tuần tự; T021 → T022 → T023.
- US2: T028, T029, T032, T033 song song; T031 sau US1.
- US3: T035 và T039 song song; T036 → T037 → T038 tuần tự (cùng file).
- US4: T041, T044 song song với T042; T043 sau T038.
- US5: T046, T047, T049, T050 song song; T048 sau T046–T047; T051–T053 sau T049–T050.

## Parallel Example: User Story 1

```text
# Sau Foundational:
Task: "T014 [US1] test resolve theo host trong test/legacy-domain.test.js"
Task: "T015 [US1] test Function + ASSETS mock trong test/hub-function.test.js"
Task: "T016 [US1] test _routes.json/_headers trong test/hub-routes.test.js"
Task: "T019 [US1] legacy-domain/public/_routes.json + _headers"
Task: "T020 [US1] icon github/stackoverflow/mail trong partials/icons.njk"
Task: "T024 [US1] nhánh hub trong src/shared/sitemap.xml.njk"
Task: "T025 [US1] src/sites/hub/404.njk"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

Setup → Foundational → US1: hub tĩnh ở `/`, redirect không hồi quy, đã đủ giá trị và an toàn để ra mắt. Dừng, chạy
quickstart §2–§3.

### Incremental Delivery

US1 → US2 (CI + verify + tài liệu) → US3 (hiệu ứng) → US4 (nút theme) → US5 (logo + favicon 4 site) → Polish → **một PR, một lần ra mắt** (project đã có
production, không thao tác domain). Rollback = revert PR.

### Parallel Team Strategy

Một người + Claude: implement tuần tự trong tab `impl-004`; chủ site duyệt câu chữ (T055) và làm bước Search Console (T058).

## Notes

- **T034 (SC-009)**: `npm test` (237 test) + `npm run build` xanh. Sửa tạm `profile.tagline` + `npm run build:hub` ⇒ `legacy:check` đỏ ("lệch: public/index.html", exit 1); hoàn tác + `build:hub` ⇒ xanh.
- **T013 / FR-016**: so với merge-base `2a579f0` — `main.css` giống hệt (trước phần brand), HTML 3 site giống hệt sau khi bỏ `?v=` (blog 122, work 61, about 8 file); chỉ `about/cv.pdf` khác từng byte (PDF sinh có dấu thời gian, có sẵn từ trước). Class của hub từng lọt vào `main.css` qua tự phát hiện nguồn của Tailwind (`legacy-domain/public/index.html` đã commit + `specs/004-hub/*.md`) ⇒ `main.css` thêm `@source not` cho `src/sites/hub`, layout/partial hub, `legacy-domain`, `specs/004-hub`. Lưu ý: `specs/001–003` vẫn bị quét (có sẵn từ trước — `main.css` đang nhận class từ tài liệu spec; spec mới thêm `@source not` tương tự hoặc tách nguồn quét).
- **T057 (phần so output)**: sau US5, HTML 3 site (blog 115, work 55, about 2 trang) chỉ khác nền ở phần brand — link icon/manifest/theme-color trong head, logo header, chữ footer, `favicon.svg` mới, `brand.css` trong `main.css`; 0 khác biệt khác. Chưa mở PR (chờ `/speckit-converge` + chủ site duyệt T055).
- **T057 (chạy lại sau T059–T061)**: so `_site/{blog,work,about}` của nhánh với `origin/main` (`afd0155`, worktree tạm đã xoá; `popular.json` lấy về bản của nhánh vì `main` có commit refresh dữ liệu làm khối "popular" lệch). Sau khi chuẩn hoá phần brand, 172 trang HTML giống hệt (0 lệch). Khác biệt còn lại chỉ nằm trong brand: `main.css` thêm token `primary-500`/`accent-500/600`, `.h-7/.w-auto/.sm:h-8` và CSS nháy logo; `manifest.json` (name `ngoclb`, theme_color `#1d63d1`); `favicon.svg` mới; ảnh favicon/icon; `about/cv.pdf` khác byte nhưng text giống hệt (PDF có dấu thời gian). `SITES.about.description` đã hoàn tác (T061) nên meta about không đổi. `npm test` 238 pass; `npm run build` xanh (verify 4 site + `legacy:check`).
- **T056 (đã làm / chưa làm)**: đã chạy `legacy:build` + `preview:legacy`, `check-live --site legacy` (426 URL, 0 lỗi), curl theo host, ảnh chụp headless Chrome desktop light + mobile dark (bố cục, logo, nút theme, hình khối đạt). **Chưa** chạy Lighthouse, axe, VoiceOver, reduced-motion/no-JS/forced-colors trên trình duyệt thật — chủ site làm trước merge.
- **Đo ngân sách (verify:hub)**: `hub.js` 2.80 KB gzip (≤ 5), tổng 10.12 KB gzip (≤ 50); logo SVG + CSS nháy ≈ 0.57 KB gzip (≤ 3).

- Không sửa `legacy/url-inventory.json` (bản chụp đóng băng).
- Không commit `_site/`; **có** commit `legacy-domain/public/**` (sinh) + `_routes.json`/`_headers` (viết tay) + `functions/_rules.js` + favicon/manifest sinh trong `content/static/`.
- Mỗi lần đổi nguồn hub hoặc dữ liệu dùng chung: `npm run legacy:build` trước khi commit.
- Mỗi checkpoint: `npm test` + build/verify liên quan xanh trước khi sang phase sau.
- **Phase 11 (T062–T069)**: `npm test` 243 xanh; `npm run build` + `legacy:build` xanh (`verify:hub` đạt). Ngân sách hub mới: `hub.js` 2,79 KB gzip (≤ 5), font 4,61 KB (≤ 16), tổng 15,54 KB gồm font (≤ 50). So 3 site với trước phase: `assets/main.css` giống hệt (blog = work = about), HTML work/about giống hệt, chỉ `about/cv.pdf` khác (dấu thời gian PDF, có sẵn từ trước). Ảnh chụp headless Chrome (desktop 1280 + mobile iframe 390 × light/dark, reduced-motion để thấy dòng lệnh đủ) khớp prototype v1: 3 card cao bằng nhau, font JetBrains Mono nạp từ `/hub-assets/jbm-700.woff2?v=<hash>` (preload + `url()` đều gắn `?v=` nhờ `fingerprintCss` trong `scripts/fingerprint-assets.mjs --prefix`). Chưa làm (ghi vào T056, cần trình duyệt thật/VoiceOver): kiểm tay quickstart §4b, Lighthouse, axe.
- **Bàn giao cho spec 006 (`feat/006-arcade-theme-sites`) (T069)**: `src/assets/css/arcade.css` (chỉ import từ `hub.css`; `main.css` chưa import). Class: `.arc-card`, `.arc-tag`, `.arc-go`, `.arc-btn`, màu nhấn `.arc-blog|.arc-work|.arc-about` đặt biến `--c`; biến `--arc-ink`, `--arc-card`, `--arc-muted`, `--arc-mono` (đổi theo `.dark`). `@font-face` KHÔNG nằm trong `arcade.css`: mỗi site tự khai — hub `url(/hub-assets/jbm-700.woff2)` trong `hub.css`; 3 site cần passthrough `src/assets/fonts/jetbrains-mono-700.woff2` → `assets/fonts/` + `url(/assets/fonts/jetbrains-mono-700.woff2)`, `font-display: optional`, preload ở layout (`/assets/*` đã được fingerprint cho HTML; `url()` trong CSS cần mở rộng fingerprint, dùng `fingerprintCss` + `--prefix`). 006 phải đổi `main.css` + partial: header, footer, post-card, project-card, pagination, chip tag, theme-toggle; thêm `@source not` cho thư mục spec mới (xem ghi chú T013). Nguồn/lệnh subset font: `src/assets/fonts/README.txt` (OFL: `OFL.txt`).

## Phase 9: Convergence

- [X] T059 Cho màu hình khối trang trí đổi theo theme: trong `src/assets/css/hub.css` định nghĩa 4 biến trang trí (vd `--decor-1..4`) cho light và ghi đè trong `.dark` (vẫn từ token, vd light primary-500/600 + accent-600 + neutral-400, dark primary-400 + accent-500 + neutral-600 — chọn sao cho hình khối không giảm tương phản chữ dưới AA); `.decor` dùng các biến này thay cho class `text-*` cố định; `readColors()` trong `src/sites/hub/hub.js` đọc `--decor-1..4` (giữ fallback); thêm ca vào `test/hub-js.test.js` (phát `themechange` ⇒ màu đọc lại khác khi giá trị biến đổi); `npm run legacy:build` + `verify:hub` (ngân sách JS vẫn đạt), commit nguồn + `legacy-domain/public/**` per FR-007a (partial)
- [X] T060 Đưa tagline `profile.tagline` vào `HUB.description` trong `src/_data/sites.js` (≤ 160 ký tự, vẫn có "Fullstack Developer", không "freelancer"; chủ site duyệt câu chữ cùng T055); `npm run legacy:build`, `npm test` (test registry nếu kiểm độ dài/nội dung), commit nguồn + `legacy-domain/public/**` per T003 (partial)

## Phase 10: Convergence

- [X] T061 Hoàn tác thay đổi `SITES.about.description` trong `src/_data/sites.js` về `"Ngoc Luong — Fullstack Developer. Developer. Mostly vibe-coding at home these days."` (commit `994c0b2` đổi ngoài phạm vi T060, làm đổi meta/OG description của about.ngoclb.com); nếu chủ site muốn giữ bản mới thì ghi quyết định vào mục Notes (ngoài FR-016, duyệt cùng T055) thay vì hoàn tác; `npm test && npm run build:about && npm run verify:about` per FR-016 (unrequested)

## Phase 11: Làm lại giao diện hub — terminal + arcade (bổ sung 2026-12-18, FR-002 sửa, FR-010a, R15)

**Goal**: hub theo prototype `specs/004-hub/assets/hub-proposals/v1-terminal-arcade.html` (đã chọn): dòng lệnh thay role/tagline, card arcade cao bằng nhau, nền lưới/HUD, font mono tự host; 3 site không đổi output.

**Independent Test**: quickstart §4b; `npm test && npm run build` xanh; `diff` output 3 site với trước phase này = 0 (gồm `main.css`).

- [X] T062 [P] `src/_data/profile.js`: thêm `hub: { command: "vibe-coder --fullstack", line: "Mostly remote, coding from the farm these days." }` (data-model §3); `src/_data/sites.js` `HUB.description` = `"Ngoc Luong, Fullstack Developer. Mostly remote, coding from the farm these days. Find my blog, work and profile here."` (≤ 160 ký tự); test (`test/sites.test.js` hoặc `test/profile.test.js`): `hub.command` ASCII ≤ 32 ký tự, `hub.line` ≤ 80 ký tự, không `/freelanc/i`, `HUB.description` chứa `profile.role` + `profile.hub.line`
- [X] T063 [P] Font: lấy JetBrains Mono Bold (700) từ bản phát hành chính thức (OFL 1.1), subset Latin cơ bản + `▶ ◐ ·` thành woff2 ≤ 16 KB (công cụ chạy một lần lúc chuẩn bị, không thêm dependency vào `package.json`), commit `src/assets/fonts/jetbrains-mono-700.woff2` + `src/assets/fonts/OFL.txt` (ghi nguồn + lệnh subset trong chú thích đầu `arcade.css` hoặc `src/assets/fonts/README.md`); `eleventy.config.js` nhánh hub: passthrough → `hub-assets/jbm-700.woff2`; bảo đảm cache-busting cho file font (fingerprint `?v=` trong cả `<link rel="preload">` lẫn `url()` của CSS, hoặc tên file chứa hash) vì `/hub-assets/*` là `immutable`
- [X] T064 [P] `src/assets/css/tokens.css`: thêm `--color-accent-400: #f2804f` (research R15); `npm run build:blog && build:work && build:about` rồi so `assets/main.css` 3 site với trước — giống hệt (token chưa dùng không phát ra)
- [X] T065 Tạo `src/assets/css/arcade.css` (ui-contract §8): `.arc-card` (flex cột, viền 3 px `--ink`, bo 14 px, `box-shadow: 6px 6px 0 var(--c)`, hover/focus nổi 2 px + bóng 9 px, `:active` lún 6 px + bóng 0), `.arc-tag` (mono, nền `--c`, chữ trắng / dark `neutral-950`), `.arc-go` (chữ muted, `::after " ▶"` màu `--c`), `.arc-btn` (mono, viền 2 px, bóng 3 px, `:active` lún), biến `--c` theo `.arc-blog|.arc-work|.arc-about` + `.dark` (blog primary-600/400, work accent-600/400, about neutral-700/400), `--ink` neutral-900 / dark neutral-200; `@media (prefers-reduced-motion: reduce)` bỏ transition/transform; `@media (forced-colors: active)` bỏ bóng; `@font-face { font-family: "JetBrains Mono"; font-weight: 700; font-display: optional; src: url(/hub-assets/jbm-700.woff2) }` đặt trong `hub.css` (không trong `arcade.css`, để spec 006 tự khai đường dẫn của site); `hub.css` `@import "./arcade.css";` — `main.css` **không** import
- [X] T066 `src/sites/hub/index.njk` + `src/assets/css/hub.css` + `src/_includes/layouts/hub.njk` theo ui-contract §8: header = logo + `<h1 class="glitch">` + `<p class="cmd"><span aria-hidden="true">&gt; </span><span class="typed" style="--n: {{ profile.hub.command | length }}">{{ profile.hub.command }}</span><span class="caret" aria-hidden="true"></span></p>` + `<p>{{ profile.hub.line }}</p>` (không còn `profile.role`/`profile.tagline` trên trang; title/JSON-LD giữ role); gõ chữ `width: 0 → calc(var(--n) * 1ch)` `steps(var(--n))` 1.1 s sau 0.5 s, con trỏ `steps(1) 4`; glitch h1 bằng `text-shadow` + `clip-path` 1 lần ≤ 0.8 s (không `content: attr()`); `nav Sites`: `li { display: flex }` + `a.arc-card.arc-{k}` gồm `<span class="arc-tag" aria-hidden="true">[ 0n ]</span>`, tên, blurb (`flex: 1`), `<span class="arc-go" aria-hidden="true">READ|BROWSE|WHOAMI</span>` ⇒ 3 card cao bằng nhau; social + nút theme dùng `.arc-btn`; nền `body`: lưới 32 px + scanline alpha ≤ 0.03; khung HUD 4 góc + nhãn `NGOCLB.COM` / `READY_` (`aria-hidden`, ẩn < 640 px, `pointer-events: none`); giảm opacity `.decor` / canvas cho khỏi rối; reduced-motion: dòng lệnh hiện đủ, không nháy/glitch/transition; forced colors: ẩn lưới/scanline/HUD; `hub.njk` thêm `<link rel="preload" href="/hub-assets/jbm-700.woff2" as="font" type="font/woff2" crossorigin>`; font mono (`"JetBrains Mono", var(--font-mono)`) cho `.cmd`, nhãn, nút — h1 giữ `--font-sans`
- [X] T067 `lib/verify-hub.js` + `test/verify-hub.test.js` (build-contract §2): (7) HTML tĩnh chứa `profile.hub.command` và `profile.hub.line`; (10) tổng ngân sách cộng kích thước file font (không gzip lại) ≤ 50 KB, font ≤ 16 KB, in số đo; `url()` font trong `hub.css` và `preload` trỏ tới file có thật; ca test: thiếu dòng lệnh ⇒ lỗi, font vượt 16 KB ⇒ lỗi
- [X] T068 `npm test && npm run build && npm run legacy:build`; ảnh chụp headless Chrome (hub mobile qua iframe 390 px + desktop 1280 px × light/dark) so với prototype; kiểm quickstart §4b trong `npm run preview:legacy` (phần cần trình duyệt thật/VoiceOver ghi vào T056); so output 3 site với trước phase này (0 khác biệt); commit nguồn + `src/assets/fonts/` + `legacy-domain/public/**`; ghi số đo ngân sách mới vào Notes
- [X] T069 Ghi chú bàn giao cho spec 006 vào Notes: tên class `arc-*`, biến `--c`/`--ink`, vị trí `arcade.css`, cách khai `@font-face` cho site khác (đường dẫn `/assets/fonts/…`), những gì 005 phải đổi trong `main.css` + partial (header, footer, post-card, project-card, pagination, chip tag, theme-toggle)

**Dependencies**: T062–T064 song song → T065 → T066 → T067 → T068 → T069. T055 (duyệt câu chữ) gồm cả `profile.hub.*` + `HUB.description`; T056/T057 chạy sau phase này.

## Phase 12: Convergence

- [X] T070 Trong `src/assets/css/hub.css` đổi màu ký tự `>` của dòng lệnh ở dark (`.dark .cmd > span:first-child`) từ `accent-500` (4.24:1 trên `neutral-950`, chữ 16.8 px đậm cần 4.5:1) sang `--color-accent-400`; `npm run legacy:build`, `verify:hub`, commit nguồn + `legacy-domain/public/**` per research R15 / ui-contract §8 tương phản (contradicts)
- [X] T071 Bỏ màu viết cứng `dark:text-[#c4c4cc]` (2 chỗ) trong `src/sites/hub/index.njk`: dùng `var(--arc-muted)` của `src/assets/css/arcade.css` (vd class `.arc-muted { color: var(--arc-muted) }` trong `arcade.css`) cho dòng `profile.hub.line` và blurb card; output không đổi màu hiển thị; `npm run legacy:build`, commit per Constitution III (partial)
- [X] T072 Sửa tham chiếu "spec 005" thành "spec 006 (`feat/006-arcade-theme-sites`)" — số 005 đã là `005-portfolio-filter-ux` trên `main` — trong `specs/004-hub/spec.md` (Clarifications 2026-12-18 sau converge, FR-010a), `specs/004-hub/plan.md` (mục Summary 10), `specs/004-hub/research.md` (R15), chú thích đầu `src/assets/css/arcade.css` và mục Notes "Bàn giao cho spec 005" trong `specs/004-hub/tasks.md`; nếu đổi `arcade.css` thì `npm run legacy:build` (chú thích bị minify thì output có thể không đổi) per FR-010a / T069 (partial)

## Phase 13: Title hub theo dòng lệnh (bổ sung 2026-12-18, FR-002 sửa — phương án C)

- [X] T073 `src/_includes/partials/hub-seo.njk`: `hubTitle` = `profile.name + " — " + profile.hub.command` ⇒ `<title>Ngoc Luong — vibe-coder --fullstack · ngoclb</title>`, `og:title` = `Ngoc Luong — vibe-coder --fullstack`; meta description (`HUB.description`) và JSON-LD `jobTitle` giữ "Fullstack Developer"; `lib/verify-hub.js` (2) thêm kiểm `<title>` chứa `profile.hub.command` + ca trong `test/verify-hub.test.js`; `npm test && npm run build && npm run legacy:build`; commit nguồn + `legacy-domain/public/**` per FR-002 / US1-AC1 / ui-contract §4
