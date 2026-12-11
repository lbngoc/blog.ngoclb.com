---
description: "Task list — 002 Listing list/grid, sidebar, portfolio feed, giscus"
---

# Tasks: Listing list/grid, sidebar, portfolio dạng feed, bình luận giscus

**Input**: `specs/002-listing-sidebar-portfolio-comments/`: plan.md, spec.md, research.md (R1–R10), data-model.md,
contracts/ (ui-contract, popular-snapshot, disqus-import), quickstart.md

**Prerequisites**: Node ≥ 24; `npm ci`; nhánh `feat/002-listing-sidebar-portfolio-comments`.

**Tests**: Có. Plan yêu cầu unit test `node --test` cho `lib/collections/sidebar.js`, `scripts/fetch-popular.mjs`,
`scripts/import-disqus.mjs` và test site. `npm run verify` vẫn chặn build. Mỗi test được viết trước phần cài đặt tương ứng
và phải FAIL trước khi cài đặt.

**Organization**: Nhóm theo user story của spec: US1 listing, US2 sidebar, US3 portfolio, US4 bình luận.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: chạy song song được (khác file, không phụ thuộc task chưa xong)
- **[Story]**: US1…US4 theo spec.md
- Path tính từ gốc repo (`blog-wt-feat-002-listing-sidebar-portfolio-comments/`)

## Quy ước chung cho mọi task

- ESM, không TypeScript. Logic thuần đặt ở `lib/` hoặc là hàm export của `scripts/*.mjs` (guard
  `import.meta.url === pathToFileURL(process.argv[1]).href` cho phần CLI) để test được.
- Tương tác chỉ bằng Alpine trong `src/assets/js/main.js` (script thường, không bundler). Không thêm thư viện client.
- Mọi thành phần mới có style `dark:`, focus thấy được (`focus-visible:outline-*`), vùng bấm ≥ 44px trên mobile, nhãn
  truy cập. Nhãn UI bằng tiếng Anh (spec 001, FR-017).
- Không hardcode dữ liệu site trong template; đọc từ `site` (`src/_data/site.js`).
- Không đổi URL nào. Sau mỗi phase chạy `npm test && npm run build`, kết quả phải là 0 lỗi.

---

## Phase 1: Setup

- [X] T001 Thêm devDependencies `fast-xml-parser@^5` và `turndown@^7` (`npm i -D`), thêm scripts `"popular": "node scripts/fetch-popular.mjs"` và `"import:disqus": "node scripts/import-disqus.mjs"` vào `package.json`; cập nhật `package-lock.json`
- [X] T002 [P] Thêm vào `.gitignore`: `*disqus*.xml`, `disqus-export*`, `ga-sa*.json` (file export Disqus và khoá service account không bao giờ được commit)
- [X] T003 Đo mốc hiệu năng **trước khi sửa code** (SC-006): `npm run build && npm run preview`, Lighthouse mobile (DevTools, throttling mặc định) trên `/`, một bài dài (vd. bài có nhiều codepen) và `/portfolio/`; ghi Performance, Accessibility, LCP, CLS, TBT vào bảng "Baseline (main @ 9618b3d)" trong `specs/002-listing-sidebar-portfolio-comments/checklists/release.md` (tạo file mới, kèm mục "Sau thay đổi" để trống)
- [X] T004 [P] Thêm 2 mục vào `legacy/url-inventory.json` (giữ thứ tự theo `path` như file hiện có): `{ "path": "/page/2/", "kind": "pagination", "expect": 200 }` và `{ "path": "/page/3/", "kind": "pagination", "expect": 200 }` (FR-005, R2); kiểm `scripts/verify.mjs` chấp nhận `kind` mới (chỉ dựa trên `expect`, không cần sửa nếu đúng vậy)

---

## Phase 2: Foundational (chặn mọi story)

- [X] T005 Tạo `src/_includes/partials/icons.njk`: macro `icon(name, cls = "h-5 w-5")` trả về `<svg aria-hidden="true" focusable="false" class="{{ cls }}" viewBox="0 0 24 24">`. Gồm: `grid` (4 ô vuông), `list` (3 dòng có chấm), `x` (path Simple Icons "X", fill currentColor), `facebook`, `linkedin` (Simple Icons, CC0), `link`, `check`, `share`, `arrow-up`, `chevron-left`, `chevron-right`, `close`, `external`. Icon nét dùng `fill="none" stroke="currentColor" stroke-width="2"`. Ghi nguồn Simple Icons (CC0) trong comment đầu file
- [X] T006 [P] Sửa `src/_data/site.js`:
  - `postsPerPage: 12`
  - **xoá** `disqus`
  - thêm `comments: { provider: "giscus", repo: "lbngoc/blog.ngoclb.com", repoId: "R_kgDOWLeCnA", category: "Comments", categoryId: process.env.GISCUS_CATEGORY_ID || "", mapping: "specific", strict: true, reactions: true, inputPosition: "top", lang: "en" }`. Ghi chú: `categoryId` ghi cứng vào đây khi chủ site tạo xong category `Comments` (ID không phải secret); env chỉ để thử trước đó
  - thêm `share: [{ id: "x", label: "X", url: "https://twitter.com/intent/tweet?url={url}&text={title}" }, { id: "facebook", label: "Facebook", url: "https://www.facebook.com/sharer/sharer.php?u={url}" }, { id: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/sharing/share-offsite/?url={url}" }]`
  - thêm `commentsEnabled` getter = `!!(comments.provider && comments.repoId && comments.categoryId)` (data-model §6)
- [X] T007 [P] Sửa `themeToggle.apply()` trong `src/assets/js/main.js`: sau khi toggle class, phát `window.dispatchEvent(new CustomEvent("themechange", { detail: { dark } }))`. `mq` change cũng đi qua `apply()` nên được phủ luôn (R9)
- [X] T008 Cập nhật `test/site.test.js`: test `postsPerPage === 12` khớp `pagination.size` của `src/pages/index.njk` (giữ test hiện có, đổi kỳ vọng), và `site.disqus === undefined`. Chạy test và xác nhận FAIL cho tới khi T006 và T013 xong

**Checkpoint**: `npm test` (trừ test của các story), `npm run build` vẫn chạy.

---

## Phase 3: User Story 1: Đọc lướt danh sách theo list/grid (P1) 🎯 MVP

**Goal**: Mọi trang danh sách bài có nút chuyển lưới/danh sách, lựa chọn được nhớ và không nháy; 12 bài/trang (FR-001…006).

**Independent Test**: quickstart §2 #1–#4. `/` → list → `/page/2/`, `/tags/javascript/`, reload: vẫn list, không nháy;
768px và 1280px: hàng cuối đầy.

- [X] T009 [US1] Thêm vào `src/assets/css/main.css` (sau `@custom-variant dark`): `@custom-variant list-view (&:where([data-view=list] [data-listing] *));` (R1; giới hạn trong container `data-listing` để card ở chỗ khác, như bài liên quan, luôn là grid)
- [X] T010 [US1] Sửa `src/_includes/partials/theme-script.njk`: trong cùng IIFE (khối `try` riêng), thêm `if (localStorage.getItem("view") === "list") document.documentElement.dataset.view = "list"`. Giá trị khác hoặc không có thì không đặt attribute (grid mặc định, data-model §1)
- [X] T011 [US1] Thêm `Alpine.data("viewToggle")` vào `src/assets/js/main.js`:
  - `mode` khởi tạo từ `document.documentElement.dataset.view === "list" ? "list" : "grid"`
  - `toggle()` đổi `mode`; nếu `list` thì đặt `dataset.view = "list"`, ngược lại `delete dataset.view`
  - ghi `localStorage.setItem("view", mode)` trong `try/catch`, lỗi thì bỏ qua (FR-003)
  - giữ vị trí cuộn: lưu `scrollY` của phần tử card đầu tiên trong viewport trước khi đổi, sau đó `scrollIntoView({ block: "start" })` card đó nếu nó lệch quá 200px (US1-2)
- [X] T012 [P] [US1] Tạo `src/_includes/partials/view-toggle.njk`:
  - nhóm `role="group" aria-label="Layout"` gồm 2 nút `x-data="viewToggle"`
  - nút Grid: `icon("grid")`, `aria-label="Grid view"`, `x-bind:aria-pressed="mode === 'grid'"`; nút List: `icon("list")`, `aria-label="List view"`
  - class trạng thái chọn `bg-primary-600 text-white`, chưa chọn `bg-neutral-100 dark:bg-neutral-800`, kích thước `h-10 w-10`
  - bọc `x-cloak` để ẩn khi không có JS (không JS ⇒ chỉ grid)
- [X] T013 [US1] Sửa `src/pages/index.njk`:
  - `pagination.size: 12`
  - container danh sách: `<div data-listing class="grid gap-6 md:grid-cols-2 xl:grid-cols-3 list-view:grid-cols-1 list-view:gap-4">`
  - include `partials/view-toggle.njk` ở hàng tiêu đề "Latest posts" (đổi `h2.sr-only` thành tiêu đề hiện ra, đặt cạnh toggle, `flex items-center justify-between`)
- [X] T014 [US1] Sửa `src/_includes/partials/post-card.njk` để một markup phục vụ hai biến thể (FR-006):
  - `<article>` thêm `list-view:flex-row list-view:items-start list-view:gap-4 list-view:p-3`
  - khung ảnh `list-view:aspect-square list-view:w-24 list-view:shrink-0 sm:list-view:w-40 sm:list-view:aspect-video list-view:rounded`
  - phần thân `list-view:p-0`
  - tiêu đề giữ cỡ chữ; thêm `{{ content | readingTime }} min read` cạnh ngày (dùng `post.templateContent`)
  - tóm tắt `line-clamp-3 list-view:line-clamp-2`
  - ảnh thiếu thì dùng placeholder `div` cùng tỉ lệ có nền `bg-neutral-100 dark:bg-neutral-800` (edge case: không CLS)
  - giữ `eager` cho card đầu
- [X] T015 [US1] Sửa `src/_includes/partials/project-card.njk` cùng quy ước với T014 (ảnh trái, nội dung phải ở `list-view`; `object-top` giữ nguyên); nút "Live preview" ẩn ở list-view trên mobile (`max-sm:list-view:hidden`)
- [X] T016 [US1] Sửa `src/pages/taxonomy-term.njk`: container dùng cùng class lưới/list và `data-listing` như T013, include `partials/view-toggle.njk` cạnh `h1`, khi `term.items.length > 1`
- [X] T017 [US1] Chạy `npm test` (T008 PASS) và `npm run build`; kiểm `_site/page/3/index.html` tồn tại với 6 card, `verify` 0 lỗi (gồm inventory `/page/2/`, `/page/3/`)

**Checkpoint**: US1 dùng được độc lập. Đây là MVP.

---

## Phase 4: User Story 2: Lối đi tiếp ở cạnh nội dung (P1)

**Goal**: Layout sidebar dùng chung; listing có categories/series/popular/top tags; trang bài có rail sticky
(TOC/series/share), cuối bài có icon share và 3 bài liên quan; Popular lấy từ snapshot GA4 (FR-007…011, 008a, 009a, 009b).

**Independent Test**: quickstart §2 #5–#9 và §3. Desktop: sidebar đúng khối, mọi link 200, không khối rỗng; mobile:
main trước aside, 320px không tràn; `fetch-popular --dry-run` in top path.

### Tests (viết trước, phải FAIL)

- [X] T018 [P] [US2] Tạo `test/sidebar.test.js` với fixture posts/taxonomies tối giản (`{ url, date, data: { title, tags, categories, series, featured } }`), test các hàm của `lib/collections/sidebar.js`:
  - `sidebarCategories`: sắp `items.length` desc rồi `name`
  - `seriesList`: chỉ series có ≥ 2 bài; bài nháp không có trong `posts` nên không được đếm
  - `topTags({min:3,max:10})`
  - `popularPosts(posts, snapshot, aliasMap, {max:5})`:
    - bài ghim đứng đầu (mới nhất trước), rồi theo views
    - path alias gộp về đúng bài và cộng views
    - path không phải bài thì bị bỏ, không trùng
    - snapshot `null`, `{}` hoặc `items` không phải mảng thì chỉ còn bài ghim
  - `relatedPosts(posts, page, {max:3})`: điểm 3×tag + 1×category, hoà điểm thì ngày mới hơn đứng trước, loại chính bài và bài cùng series, bù bài mới nhất cho đủ 3
  - `seriesProgress`: `null` khi < 2 bài; `{ name, index, total, prev, next }` đúng
- [X] T019 [P] [US2] Tạo `test/fetch-popular.test.js` cho các hàm export của `scripts/fetch-popular.mjs`:
  - `normalizePath`: bỏ query/hash, thêm `/` cuối (trừ path có đuôi file như `.xml`), decode percent, gộp `//`
  - `toSnapshot(rows, meta)`: gộp path trùng (cộng views), sắp desc, ≤ 200, bỏ views < 1
  - `sameItems(a, b)`
  - `buildJwt(key, now)`: header `{"alg":"RS256","typ":"JWT"}`, claim `iss`=client_email, `scope`=`https://www.googleapis.com/auth/analytics.readonly`, `aud`=`https://oauth2.googleapis.com/token`, `exp`=now+3600; verify chữ ký bằng `crypto.verify` với một cặp khoá sinh trong test

### Implementation

- [X] T020 [US2] Tạo `lib/collections/sidebar.js` export `sidebarCategories`, `seriesList`, `topTags`, `popularPosts`, `relatedPosts`, `seriesProgress` theo data-model §5 (tái dùng `popularTerms`, `termsOf`, `seriesPosts` của `lib/collections/series.js`). Thêm `buildAliasMap({ posts, projects, pages, taxonomies })` dựng từ `collectAliases()` (`lib/redirects-build.js`) cộng `parseLegacy()` (`src/_data/legacyRedirects.js`), chỉ giữ rule nội bộ (đích bắt đầu bằng `/`). T018 phải PASS
- [X] T021 [US2] Đăng ký trong `eleventy.config.js`: các filter `sidebarCategories`, `seriesList`, `topTags`, `relatedPosts`, `seriesProgress`; collection `popularPosts`:
  - đọc `src/_data/popular.json` bằng `readFileSync` + `JSON.parse` trong `try`; lỗi thì `console.warn("[popular] snapshot thiếu/hỏng — chỉ dùng bài ghim")` và dùng `null`
  - gọi `popularPosts(postsCollection(api), snapshot, buildAliasMap(...), { max: 5 })`
  - path snapshot không khớp bài nào thì in cảnh báo gộp (số lượng), không lỗi (edge case)
- [X] T022 [P] [US2] Tạo `src/_data/popular.json` khởi đầu: `{ "source": "ga4", "items": [] }` (contracts/popular-snapshot.md)
- [X] T023 [P] [US2] Sửa `lib/validate-front-matter.js`: nếu có `featured` mà không phải boolean thì báo lỗi build `featured: phải là true/false` (data-model §2)
- [X] T024 [US2] Tạo `src/_includes/layouts/with-sidebar.njk`:
  - `{% extends "layouts/base.njk" %}`
  - `{% block main %}` gồm `<div class="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-8 lg:grid-cols-[minmax(0,1fr)_18rem]">`
  - bên trong: `<main id="main" class="min-w-0">{% block content %}{% endblock %}</main>`, sau đó `<aside aria-label="Sidebar" class="min-w-0 {{ asideClass }}">{% block sidebar %}{% endblock %}</aside>`
  - thứ tự DOM main trước aside (FR-010)
- [X] T025 [P] [US2] Tạo các widget trong `src/_includes/partials/sidebar/`. Mỗi widget bọc `<section aria-labelledby data-widget="<tên>">` (verify dùng attribute này để bắt khối rỗng), có tiêu đề `h2` nhỏ (`text-sm font-semibold uppercase tracking-wide`), và không render gì khi danh sách rỗng:
  - `categories.njk`: danh sách `sidebarCategories`, mỗi dòng `name` + số bài (`tabular-nums`), `aria-current="page"` và style đậm khi `term.slug` trùng
  - `series.njk`: `seriesList`, mỗi dòng tên + "n parts"
  - `popular.njk`: tiêu đề "Popular posts", ≤ 5 bài (tiêu đề + ngày), danh sách có đánh số
  - `top-tags.njk`: chip `#tag` + số, cuối có link "All tags →" tới `/tags/`
- [X] T026 [US2] Tạo `src/_includes/layouts/listing.njk` extends `with-sidebar`:
  - `content` = `{{ content | safe }}`
  - `sidebar` gồm `categories` và `series`, mỗi widget bọc `<details open x-data x-init="if (!matchMedia('(min-width: 1024px)').matches) $el.open = false">` với `<summary>` là tiêu đề widget (trên desktop ẩn mũi tên của summary bằng `lg:list-none lg:pointer-events-none`, nên luôn mở). Không có JS thì widget mở sẵn. Sau đó `popular` và `top-tags` với `hidden lg:block`
  - `space-y-8` giữa các widget; tổng link ≤ 30 (FR-008)
- [X] T027 [US2] Chuyển `src/pages/index.njk` và `src/pages/taxonomy-term.njk` sang `layout: layouts/listing.njk`:
  - bỏ wrapper `<main id="main" class="mx-auto max-w-5xl …">` (layout đã có `main`), giữ nội dung bên trong
  - truyền `term` cho widget categories (đánh dấu category đang xem)
  - lưới card giữ `md:grid-cols-2 xl:grid-cols-3` của T013. Ở `xl` (1280px), container `max-w-6xl` (72rem) trừ padding, sidebar 18rem và gap 2.5rem còn cột chính khoảng 50rem, mỗi card khoảng 16rem. Tiêu chí: mỗi card rộng ≥ 15rem ở 1280px, đo bằng DevTools. Không đạt thì đổi thành `2xl:grid-cols-3`. 12 bài đầy hàng ở cả 2 và 3 cột nên SC-002 đạt với cả hai lựa chọn
- [X] T028 [P] [US2] Tạo `src/_includes/partials/share.njk`:
  - tham số `variant` (`"row"` | `"rail"`)
  - lặp `site.share`, thay `{url}` và `{title}` bằng `urlencode`
  - mỗi kênh là `<a rel="noopener" target="_blank" aria-label="Share on {{ ch.label }}" title="Share on {{ ch.label }}" class="inline-flex h-11 w-11 items-center justify-center rounded-full …">{{ icon(ch.id) }}</a>`
  - nút Copy dùng `x-data="copyLink"`: `icon("link")` ↔ `icon("check")`, `x-bind:aria-label="copied ? 'Copied' : 'Copy link'"`, `title`, cùng một vùng `aria-live="polite"` sr-only báo "Link copied"
  - nút "Share…" dùng `x-data="shareNative"` với `x-show="canShare" x-cloak` (FR-009b)
- [X] T029 [P] [US2] Thêm `Alpine.data("shareNative")` vào `src/assets/js/main.js`: `canShare: !!navigator.share`; `share()` gọi `navigator.share({ title: document.title, url: location.href })` và bỏ qua `AbortError`
- [X] T030 [P] [US2] Tạo `src/_includes/partials/related.njk`:
  - `<section aria-labelledby="related-title" class="mt-12">`, `h2` "Related posts"
  - lưới `grid gap-6 sm:grid-cols-2 lg:grid-cols-3`, 3 `post-card.njk`
  - card bên trong luôn là grid: T009 phải dùng variant giới hạn trong container listing,
    `@custom-variant list-view (&:where([data-view=list] [data-listing] *));`, và T013, T016 thêm attribute
    `data-listing` vào container danh sách. `related.njk` không có `data-listing` nên không theo `data-view` (R6)
- [X] T031 [P] [US2] Tạo `src/_includes/partials/sidebar/post-rail.njk`:
  - `<div class="sticky top-20 max-h-[calc(100vh-6rem)] space-y-8 overflow-y-auto">`; mỗi khối con (TOC, series) là `<section data-widget="…">`
  - nội dung: TOC (chuyển nội dung `partials/toc-aside.njk` vào đây, giữ `x-data="tocSpy"`, bỏ `hidden lg:block` riêng vì aside bài đã ẩn trên mobile)
  - tiến độ series (`seriesProgress`): "Part {{ index }} of {{ total }} · {{ name }}" + link ← prev / next →
  - `share.njk` variant `rail` + nút "Back to top" (`icon("arrow-up")`, `x-data="backToTop"`, gọi `go()`). Để không có 2 nút trên desktop: `post.njk` đặt `{% set hasRail = true %}`, và `src/_includes/layouts/base.njk` thêm class `lg:hidden` cho nút nổi `backToTop` khi `hasRail`
  - rỗng thì không render gì (FR-009)
- [X] T032 [US2] Sửa `src/_includes/layouts/post.njk`:
  - `{% extends "layouts/with-sidebar.njk" %}`; giữ block `head`
  - chuyển nội dung `<article>` vào block `content` (bỏ lưới và `<main>` tự dựng)
  - `{% set asideClass = "hidden lg:block" %}`
  - block `sidebar` = `post-rail.njk`
  - thay khối "Share:" chữ bằng `{% include "partials/share.njk" %}` (variant `row`)
  - giữ khối series trong bài và prev/next
  - chèn `{% include "partials/related.njk" %}` sau prev/next và trước khu bình luận (FR-009a)
  - xoá `src/_includes/partials/toc-aside.njk` sau khi đã chuyển vào rail
- [X] T033 [US2] Kiểm `max-w-prose` của `<article>` vẫn giữ (FR-011) và 320px không tràn ngang trên `/`, `/tags/javascript/`, một bài dài; sửa class nếu cần trong các file ở T024–T032

### Popular snapshot (GA4)

- [X] T034 [US2] Tạo `scripts/fetch-popular.mjs` theo contracts/popular-snapshot.md (chỉ dùng `node:crypto`, `node:fs` và `fetch`):
  - export `normalizePath`, `toSnapshot`, `sameItems`, `buildJwt`
  - CLI: đọc env `GA4_SA_KEY` (JSON) và `GA4_PROPERTY_ID`; thiếu thì exit 2
  - xin token tại `https://oauth2.googleapis.com/token` (`grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer`)
  - gọi `POST https://analyticsdata.googleapis.com/v1beta/properties/{id}:runReport`, body: `dateRanges [{startDate:"90daysAgo",endDate:"today"}]`, `dimensions [{name:"pagePath"}]`, `metrics [{name:"screenPageViews"}]`, `dimensionFilter {filter:{fieldName:"hostName",stringFilter:{matchType:"EXACT",value:host}}}`, `orderBys [{metric:{metricName:"screenPageViews"},desc:true}]`, `limit:"200"`
  - API lỗi thì exit 1 và in `error.message`
  - flag `--dry-run` (in top 20), `--out`, `--days`, `--host`
  - `items` không đổi thì không ghi file và in "unchanged"
  - T019 phải PASS
- [X] T035 [P] [US2] Tạo `.github/workflows/popular-posts.yml`:
  - `on: schedule: [{cron: "0 2 * * 1"}]` và `workflow_dispatch`
  - `permissions: contents: write`; `concurrency: popular-posts`
  - các bước: `actions/checkout` và `actions/setup-node` **pin theo commit SHA** của bản v4 mới nhất (ghi tag trong comment), checkout ref `main`, (`node-version: 24`), `node scripts/fetch-popular.mjs` với env từ `secrets.GA4_SA_KEY` và `secrets.GA4_PROPERTY_ID`
  - nếu `git status --porcelain src/_data/popular.json` khác rỗng: cấu hình git user `github-actions[bot]`, commit `chore(data): refresh popular posts`, push
- [X] T036 [US2] Chạy `npm test && npm run build`; kiểm bằng tay snapshot giả (`items` gồm 1 path bài, 1 alias cũ của chính bài đó, 1 path `/about/`): khối Popular có đúng 1 bài với views cộng gộp, không có `/about/`; rồi khôi phục `src/_data/popular.json` về trạng thái của T022

**Checkpoint**: US1 và US2 chạy độc lập.

---

## Phase 5: User Story 3: Portfolio dạng bảng tin + hộp thoại (P2)

**Goal**: Feed 1 cột, card có gallery "+N"; bấm card mở `<dialog>` chi tiết, URL `/project/<slug>/`, carousel; trang
riêng giữ nguyên (FR-012…018).

**Independent Test**: quickstart §2 #10–#13. 25 card; mở/đóng bằng chuột, Esc, nền, Back; copy URL ra tab mới thì là
trang riêng; tắt JS thì link tới trang riêng; mọi `/project/<slug>/` và alias đều trả 200 hoặc 301.

- [X] T037 [P] [US3] Thêm `Alpine.data("carousel")` vào `src/assets/js/main.js`:
  - state `index` = 0, `total` = số `[data-slide]`
  - `go(i)`: `slides[i].scrollIntoView({ behavior: reduced ? "auto" : "smooth", inline: "start", block: "nearest" })`
  - `prev()`/`next()` có chặn biên
  - `@keydown.left` / `@keydown.right` trên root (root có `tabindex="0"`)
  - `IntersectionObserver` (`root` = track, `threshold: 0.6`) cập nhật `index`
  - `init()` đọc `this.$root.dataset.start` để mở đúng ảnh được bấm (R8)
- [X] T038 [P] [US3] Tạo `src/_includes/partials/carousel.njk` (biến `gallery`, `title`):
  - track `<div x-ref="track" class="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none]">`, mỗi slide `<figure data-slide class="w-full shrink-0 snap-start">`
  - ảnh: `<img src="{{ img.src }}" alt="{{ title }} screenshot {{ loop.index }}" class="aspect-[16/10] w-full object-contain bg-neutral-100 dark:bg-neutral-900">`; ảnh đầu eager, các ảnh sau `loading="lazy"`
  - nút prev/next (`icon("chevron-left/right")`, `aria-label="Previous image"` / `"Next image"`, `x-bind:disabled` ở biên) và chỉ số `<p aria-live="polite"><span x-text="index + 1"></span>/{{ gallery.length }}</p>`
  - gallery chỉ 1 ảnh thì không render nút và chỉ số
- [X] T039 [US3] Tạo `src/_includes/partials/project-detail.njk` với root `<div data-project-detail data-title="{{ title }} · {{ site.title }}">`:
  - `h1` (hoặc `h2` khi `inDialog`; dialog thay bằng `aria-labelledby`, id `project-title`), năm
  - technologies (link `/technologies/<slug>/`), nút "Live preview" có `icon("external")`
  - `carousel.njk`, rồi `prose` mô tả `{{ content | safe }}`
  - di chuyển markup hiện có của `layouts/project.njk` vào đây (FR-016, DRY)
- [X] T040 [US3] Sửa `src/_includes/layouts/project.njk`: giữ link "← Back to portfolio", `<main id="main" class="mx-auto max-w-4xl px-4 py-8">` + `{% include "partials/project-detail.njk" %}`; JSON-LD `CreativeWork` không đổi
- [X] T041 [P] [US3] Tạo `src/_includes/partials/project-feed-card.njk` (biến `project`, `eager`):
  - `<article class="rounded-xl border … dark:…">`
  - header gồm tiêu đề là `<a href="{{ project.url }}" data-project-open class="…">` và năm
  - technologies chip
  - tóm tắt `line-clamp-3`, lấy `project.data.summary` hoặc `project.templateContent | excerpt(40)` (data-model §3)
  - gallery:
    - 1 ảnh: `aspect-video` full width
    - 2 ảnh: `grid-cols-2`
    - 3 ảnh: ô đầu `row-span-2`
    - ≥ 4 ảnh: `grid-cols-2` 4 ô, ô thứ 4 có lớp phủ `bg-black/50 text-white text-2xl` "+{{ n - 4 }}" khi n > 4
    - mỗi ô là `<a href="{{ project.url }}" data-project-open data-index="{{ i }}" aria-label="{{ project.data.title }}, image {{ i+1 }}">`
    - chỉ card đầu có ảnh eager; ảnh `object-cover object-top`
  - nút "Live preview" (nếu có) ở footer card
- [X] T042 [US3] Thêm `Alpine.data("projectDialog")` vào `src/assets/js/main.js` theo contracts/ui-contract.md:
  - `cache = new Map()`; `fetchDetail(url)` gọi `fetch(url)`, rồi `new DOMParser().parseFromString(html, "text/html").querySelector("[data-project-detail]")`, lưu cache dạng Promise
  - prefetch khi `pointerenter`/`focusin` trên `[data-project-open]` (event delegation trên root)
  - `click`: bỏ qua khi `e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey`; ngược lại `preventDefault()` rồi gọi `open(a.href, Number(a.dataset.index || 0), a)`
  - `open`:
    - lưu `returnFocus = a` và `prevTitle = document.title`
    - chèn node đã clone vào `$refs.body`, đặt `data-start` cho carousel, gọi `dialog.showModal()`
    - `document.documentElement.style.overflow = "hidden"`
    - `history.pushState({ project: url }, "", new URL(url).pathname)`, `document.title = node.dataset.title`
    - lỗi thì `location.assign(url)`
  - `close(fromPop = false)`:
    - `dialog.close()`, khôi phục overflow, title và focus
    - nếu `!fromPop && history.state?.project` thì `history.back()`
  - `window` `popstate`: nếu dialog đang mở và `!history.state?.project` thì `close(true)`
  - trên `dialog`: `cancel` (Esc) thì `preventDefault()` + `close()`; `click` mà `e.target === dialog` thì `close()`
- [X] T043 [US3] Viết lại `src/pages/portfolio.njk`:
  - giữ front matter và bộ lọc technology (`x-data="{ active }"`)
  - đổi `x-data` của `<main>` thành `x-data="{ active: 'all', ...projectDialog() }"`, hoặc lồng: bọc feed bằng `<div x-data="projectDialog">` bên trong `main` có bộ lọc; chọn cách lồng để giữ `active` độc lập
  - feed `<div class="mx-auto max-w-2xl space-y-8">` lặp `collections.projects` (mới nhất trước), mỗi card bọc `div[data-tech]` + `x-show` như hiện tại và include `project-feed-card.njk` (`eager = loop.first`)
  - cuối trang: `<dialog x-ref="dialog" aria-labelledby="project-title" class="m-auto w-full max-w-4xl rounded-xl p-0 backdrop:bg-black/70 dark:bg-neutral-900 dark:text-neutral-100 max-sm:h-dvh max-sm:max-h-none max-sm:w-screen max-sm:max-w-none max-sm:rounded-none">`
  - bên trong dialog: header sticky có nút đóng (`icon("close")`, `aria-label="Close"`, `h-11 w-11`, `x-on:click="close()"`), rồi `<div x-ref="body" class="p-4 sm:p-6"></div>`
- [X] T044 [US3] Sửa `lib/filters/json-ld.js`: với `page.url === "/portfolio/"`, thêm vào node `CollectionPage` thuộc tính `mainEntity: { "@type": "ItemList", itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs(site, p.url), name: p.data.title })) }`. `projects` truyền qua ctx (`collections.projects`); kiểm filter `jsonLd` truyền được `collections`. Thêm test trong `test/seo.test.js`: portfolio có ItemList 25 mục
- [X] T045 [US3] Chạy `npm test && npm run build`; kiểm `verify` 0 lỗi (25 `/project/<slug>/` vẫn 200, alias 301); mở `/portfolio/` bằng `npm run preview` theo quickstart §2 #10–#13, ở cả 375px và 1440px, sáng và tối

**Checkpoint**: US3 chạy độc lập với US1 và US2.

---

## Phase 6: User Story 4: Bình luận giscus thay Disqus (P2)

**Goal**: giscus lazy, theo theme, gắn theo path bài; gỡ Disqus; import bình luận Disqus cũ qua bot, chạy lại không tạo
trùng (FR-019…024).

**Independent Test**: quickstart §2 #14–#16 và §4. Không có request giscus trước khi cuộn tới; theme đổi theo; dry-run
import báo `unmapped = 0`; chạy lại thì "to create 0".

### Tests (viết trước, phải FAIL)

- [X] T046 [P] [US4] Tạo `test/import-disqus.test.js` với fixture XML nhỏ trong test (2 thread, trong đó 1 link alias cũ `https://ngoclb.com/flexbox-cheat-sheet-luke-duncan`; 6 post gồm 1 deleted, 1 spam, chuỗi trả lời 3 cấp, có HTML `<p><a><code><b>` và `@user`), test các hàm export của `scripts/import-disqus.mjs`:
  - `parseExport(xml)` trả về `{ threads: Map(id → {link}), posts: [{id, threadId, parentId, author, createdAt, html, isDeleted, isSpam}] }`
  - `threadPath(link)` bỏ host (`ngoclb.com`, `www.`, `blog.`), query và hash, thêm `/` cuối
  - `resolvePost(path, redirects, exists)` dùng rule nội bộ và kiểm tồn tại; `redirects` là mảng `{from,to}` được inject, `exists` là hàm được inject
  - `planImport(parsed, resolver)`: bỏ deleted/spam, gom theo bài, sắp `createdAt`, tính `topLevelAncestor` và `depth`
  - `commentBody(post, parentAuthor)` đúng định dạng contracts/disqus-import.md: dòng đầu `**{author}** · YYYY-MM-DD · _imported from Disqus_`, dòng `> replying to **…**` chỉ khi depth ≥ 3, `@user` thành `@​user`, marker `<!-- disqus-id: … -->`, không email
  - `discussionBody(term)` chứa `<!-- sha1: {sha1hex(term)} -->`
  - `existingIds(bodies)` trích marker

### Implementation

- [X] T047 [P] [US4] Tạo `src/_includes/partials/comments.njk` theo contracts/ui-contract.md "Comments markup":
  - render chỉ khi `site.commentsEnabled`
  - `data-*` lấy từ `site.comments`; `data-term="{{ page.url }}"`
  - `min-h-64` giữ chỗ
  - nút "Show comments" (`x-show="!loaded"`), `<div class="giscus" x-ref="host"></div>`
  - khối lỗi `x-show="failed" x-cloak` có link `https://github.com/{{ site.comments.repo }}/discussions`
  - `<noscript>` có link discussions
- [X] T048 [P] [US4] Tạo `giscus.json` ở gốc repo: `{ "origins": ["https://blog.ngoclb.com"], "originsRegex": ["^http://localhost:\d+$"], "defaultCommentOrder": "oldest" }` (không gồm `*.pages.dev`: preview chỉ hiện link GitHub, FR-022); thêm `giscus.json` vào `eleventyConfig.ignores` trong `eleventy.config.js` cho chắc
- [X] T049 [US4] Thay `Alpine.data("disqusLoader")` bằng `Alpine.data("commentsLoader")` trong `src/assets/js/main.js`:
  - `loaded`, `failed`
  - IntersectionObserver `rootMargin: "400px"` gọi `load()`
  - `load()` tạo `<script src="https://giscus.app/client.js" async crossorigin="anonymous">` với các attribute:
    - `data-repo`, `data-repo-id`, `data-category`, `data-category-id` lấy từ dataset
    - `data-mapping="specific"`, `data-term`, `data-strict="1"`
    - `data-reactions-enabled="1"`, `data-emit-metadata="0"`, `data-input-position="top"`, `data-lang="en"`, `data-loading="lazy"` (tùy chọn, chưa xác minh với mã nguồn client giscus; xoá nếu không có tác dụng vì script đã chỉ chèn khi cuộn tới gần)
    - `data-theme` = `document.documentElement.classList.contains("dark") ? "noborder_dark" : "noborder_light"`
  - append vào `$refs.host`
  - `script.onerror` hoặc sau 10s mà chưa có `iframe.giscus-frame` thì `failed = true` (US4-6)
  - nghe `window` `themechange`: `$refs.host.querySelector("iframe.giscus-frame")?.contentWindow.postMessage({ giscus: { setConfig: { theme } } }, "https://giscus.app")` (FR-021)
- [X] T050 [US4] Sửa `src/_includes/layouts/post.njk`: thay `{% include "partials/disqus.njk" %}` bằng `{% include "partials/comments.njk" %}` (đặt sau `related.njk`); xoá file `src/_includes/partials/disqus.njk`
- [X] T051 [US4] Kiểm tra tự động, mỗi chỗ một việc, không trùng nhau:
  - `test/site.test.js` chỉ kiểm mã nguồn: `src/assets/js/main.js` không chứa `disqus`, không còn file `src/_includes/partials/disqus.njk`, `site.disqus === undefined`
  - `scripts/verify.mjs` kiểm bản build (luôn chạy trong `npm run build`, nên chặn deploy). Thêm các nhóm lỗi sau:
    - `disqus`: không file `.html` nào trong `_site` chứa `disqus`, không phân biệt hoa thường (SC-008)
    - `post-page`: mọi trang bài (`_site/YYYY/MM/slug/index.html`) có `id="related-title"` kèm đúng 3 card, và có các `aria-label="Share on X|Facebook|LinkedIn"` (FR-009a, FR-009b)
    - `empty-widget`: không trang nào có `<section` widget sidebar (`data-widget`) mà không có `<li` bên trong (SC-003). Để kiểm được, các widget ở T025 và T031 thêm attribute `data-widget="<tên>"`
- [X] T052 [US4] Tạo `scripts/import-disqus.mjs` theo contracts/disqus-import.md:
  - export các hàm ở T046 (dùng `fast-xml-parser` với `ignoreAttributes:false`, `attributeNamePrefix:""`, và `turndown` cho HTML → Markdown, ảnh thành link)
  - CLI: `--export`, `--dry-run`, `--limit`, `--allow-unmapped`
  - đọc `_site/_redirects` (thiếu `_site` thì exit 2)
  - đọc `site.comments` bằng `import("../src/_data/site.js")`
  - GraphQL `https://api.github.com/graphql` với `Authorization: bearer ${GITHUB_TOKEN_BOT}`:
    - lấy `repository(owner,name){ id discussionCategories }`
    - tìm discussion: `search(query:"repo:{repo} in:body {sha1}", type: DISCUSSION, first: 5)` và lọc category
    - `createDiscussion(input:{repositoryId, categoryId, title: term, body: discussionBody(term)})`
    - đọc `discussion.comments(first:100){ nodes{ id body replies(first:100){ nodes{ body } } } }`, có phân trang
    - `addDiscussionComment(input:{discussionId, body, replyToId?})`
  - map `disqusId → githubCommentId` để reply tìm được tổ tiên cấp 1 (kể cả khi tổ tiên đã import từ lần chạy trước: tra theo marker)
  - nghỉ 1000ms giữa các mutation; gặp 403/secondary rate limit thì chờ `retry-after` (mặc định 60s), thử lại tối đa 3 lần
  - báo cáo stdout đúng mẫu; exit code 0/1/2/3 theo bảng
  - T046 phải PASS
- [X] T053 [US4] Chạy `npm test && npm run build`; kiểm `node scripts/import-disqus.mjs --export <fixture>` ở chế độ `--dry-run` với fixture XML của T046 (lưu tạm ngoài repo) cho báo cáo đúng định dạng; kiểm trang bài khi `site.commentsEnabled` là false (chưa có ID): không có khu bình luận, build không lỗi

**Checkpoint**: Cả 4 story hoàn tất.

---

## Phase 7: Polish & Cross-Cutting

- [X] T054 [P] Cập nhật `README.md`: mục "Comments (giscus)" (Discussions của `lbngoc/blog.ngoclb.com`, category `Comments` kiểu Announcement, `giscus.json`, cách lấy `categoryId`, cách chạy import Disqus + dry-run, token bot); mục "Popular posts" (service account, quyền Viewer GA4, secrets `GA4_SA_KEY`/`GA4_PROPERTY_ID`, chạy tay workflow, `npm run popular -- --dry-run`); trường front matter mới `featured`, `summary` (project)
- [X] T055 Kiểm a11y bằng tay theo quickstart §5: axe DevTools trên `/`, 1 bài, `/portfolio/` (dialog đang mở), 0 lỗi critical; điều hướng bàn phím toàn bộ toggle, rail, share, dialog, carousel
- [X] T056 Kiểm hiệu năng theo quickstart §5: Lighthouse mobile trên `/`, 1 bài dài, `/portfolio/` (Performance ≥ 90 và không thấp hơn `main` hiện tại, LCP < 2.5s, CLS < 0.1); ghi kết quả vào mục "Sau thay đổi" của `specs/002-listing-sidebar-portfolio-comments/checklists/release.md` (tạo ở T003), so với baseline; thêm vào file đó các bước ngoài repo ở quickstart §0 dạng checkbox (gồm commit `giscus.json`): repo public + Discussions (đã xong), category `Comments`, app giscus, ID vào `site.js`, bot + PAT, export và import Disqus, GA service account + secrets, chạy workflow lần đầu)
- [X] T057 Chạy toàn bộ quickstart §2 (16 kịch bản) ở 375px và 1440px, sáng và tối; sửa lỗi phát hiện được; `npm test && npm run build` cuối cùng 0 lỗi

---

## Dependencies & Execution Order

- **Setup (T001–T004)** → **Foundational (T005–T008)** → các story.
- **US1 (T009–T017)**: chỉ phụ thuộc Foundational. Là MVP.
- **US2 (T018–T036)**: phụ thuộc Foundational. Dùng chung `post-card.njk` và `index.njk` với US1: nếu làm song song,
  T027 phải rebase lên T013 và T016. T030 dựa vào `data-listing` của T009/T013/T016.
- **US3 (T037–T045)**: chỉ phụ thuộc Foundational (`icons.njk`). Độc lập với US1 và US2.
- **US4 (T046–T053)**: phụ thuộc T006 và T007. T050 sửa `post.njk`, nên nếu US2 đã xong thì đặt `comments` sau `related`.
- **Polish (T054–T057)**: sau mọi story.

### Trong từng story

Test (T018, T019, T046) viết trước và phải FAIL → `lib`/`scripts` → partial → layout/page → tích hợp và kiểm.

## Parallel Examples

```text
# Phase 1–2
T002, T004 song song; T006, T007 song song sau T005.

# US2: tests + widget tĩnh cùng lúc
T018, T019, T022, T023, T025, T028, T029, T030, T031, T035

# US3: thành phần độc lập
T037 (carousel JS), T038 (carousel.njk), T041 (feed card)

# US4
T046 (test), T047 (comments.njk)
```

## Implementation Strategy

1. **MVP = US1**: Setup + Foundational + T009–T017, rồi deploy được ngay (list/grid + 12 bài/trang).
2. **US2**: sidebar và rail, rồi deploy. Workflow GA chạy được khi chủ site thêm secrets; trước đó khối Popular ẩn.
3. **US3**: portfolio feed và dialog, rồi deploy.
4. **US4**: giscus. Merge được trước khi có ID (khu bình luận ẩn, Disqus đã gỡ). Sau khi chủ site cấu hình (quickstart
   §0), điền ID vào `site.js` rồi chạy import Disqus.
5. Polish và release checklist.

---

## Phase 8: Convergence

- [X] T058 Khi hộp thoại project đang mở, phím ←/→ phải lật ảnh mà người dùng không cần focus vào carousel trước. Trong `src/assets/js/main.js` (`projectDialog`), sau `showModal()`, nghe `keydown` trên `this.$refs.dialog`: với `ArrowLeft`/`ArrowRight`, bỏ qua khi `e.target` là `input`/`textarea`/`[contenteditable]`; ngược lại gọi `prev()`/`next()` của carousel trong `$refs.body` (qua `Alpine.$data(carouselEl)`), rồi `preventDefault()`. Giữ phím mũi tên hiện có trên carousel của trang riêng `/project/<slug>/` per FR-014 / US3/AC3 (partial)
- [X] T059 Các chip công nghệ trên card feed phải là link tới trang technology. Trong `src/_includes/partials/project-feed-card.njk`, đổi mỗi chip `<span>` thành `<a href="/technologies/{{ t | urlize }}/">` (dùng cùng class hover như `project-card.njk`), để mở trang technology chứ không mở hộp thoại; link này không có `data-project-open` per FR-012 (partial)
- [X] T060 Trên origin mà `giscus.json` không cho phép (preview `*.pages.dev`), không nạp giscus mà hiện ngay thông báo kèm link GitHub. Trong `commentsLoader.load()` (`src/assets/js/main.js`), nếu `location.origin` khác `https://blog.ngoclb.com` và không khớp `^http://localhost:\d+$` thì đặt `failed = true`, đổi nội dung thông báo thành "Comments are available on the live site." kèm link discussions, và không chèn script. Danh sách origin lấy từ `data-origins` do `src/_includes/partials/comments.njk` render từ `site.url`, không hardcode trong JS. Hiện giscus tự hiện lỗi origin trong iframe, nên khối `failed` không bao giờ xuất hiện per FR-022 / Edge Cases (preview) (partial)
- [X] T061 Sửa thứ bậc heading của card khi card nằm dưới một section có `h2`. Trong `src/_includes/partials/post-card.njk` và `src/_includes/partials/project-card.njk`, thêm biến `headingLevel` (mặc định `2`) và render `<h{{ headingLevel }}>`. Đặt `headingLevel = 3` ở `src/pages/index.njk` (dưới "Latest posts") và `src/_includes/partials/related.njk` (dưới "Related posts"); trang term giữ `2` vì dưới `h1` per FR-025 (WCAG 1.3.1) (partial)
- [X] T062 Sửa định dạng `src/_data/site.js`: tách `],  ga4Id,` thành `],` và `ga4Id,` trên hai dòng riêng per plan: Constitution III (style) (partial)

---

## Phase 9: Góp ý giao diện 2026-12-10 (R11–R15)

**Goal**: Link live site không nổi bật. Chi tiết project gọn trong một màn hình (2 cột). Thêm trường nội dung project kèm
bản nháp có duyệt. Trang chủ bỏ khối giới thiệu. Portfolio dạng timeline theo năm (FR-004a, FR-012, FR-013a, FR-014a,
FR-014b, SC-004a).

**Independent Test**: quickstart §2b, kịch bản #17–#29.

### Tests (viết trước, phải FAIL)

- [X] T063 [P] Tạo `test/portfolio.test.js`:
  - `groupByYear(projects)` (export từ `lib/collections/portfolio.js`) trả về `[{ year, items }]`, năm giảm dần, trong mỗi năm sắp ngày giảm dần, không có nhóm rỗng.
  - `validateFrontMatter` (`lib/validate-front-matter.js`) báo lỗi khi `status` không thuộc `live` | `offline` | `archived`, khi `highlights` không phải mảng chuỗi, và chấp nhận khi các trường mới vắng mặt.

### Implementation

- [X] T064 [P] Tạo `lib/collections/portfolio.js` export `groupByYear` (năm lấy từ `item.date.getFullYear()`), đăng ký filter `groupByYear` trong `eleventy.config.js`. Sửa `lib/validate-front-matter.js`: thêm `highlights` vào `ARRAYS`, kiểm `status` thuộc enum, kiểm `type`, `role`, `client`, `industry`, `summary` là chuỗi nếu có. T063 phải PASS
- [X] T065 [P] Tạo `src/_includes/partials/live-link.njk` theo R11, với các biến `preview`, `status`, `title`, `variant`:
  - Không render khi `preview` rỗng hoặc `status` là `offline`/`archived`.
  - `variant = "meta"`: `<a target="_blank" rel="noopener" aria-label="Open {{ title }} live site (new tab)" class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100 max-lg:-my-2 max-lg:py-2">Live site {{ icon("external", "h-3.5 w-3.5") }}</a>`.
  - `variant = "button"`: cùng nội dung, class `inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-300 px-4 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800`.
- [X] T066 Sửa `src/_includes/partials/project-feed-card.njk`:
  - Thêm biến `headingLevel` (mặc định 2) và `showYear` (mặc định true).
  - Hàng meta: năm (khi `showYear`) và `live-link.njk` variant `meta`.
  - Xoá khối `<p class="p-4">` chứa nút Live preview ở chân card.
  - `src/_includes/partials/project-card.njk`: thay nút `bg-primary-600` bằng `live-link.njk` variant `meta` đặt dưới tiêu đề (FR-012)
- [X] T067 Viết lại `src/_includes/partials/carousel.njk` và `Alpine.data("carousel")` trong `src/assets/js/main.js` theo R12:
  - Khung `h-[45dvh] lg:h-full` (trang riêng: `lg:h-[calc(100dvh-10rem)]`, truyền qua biến `frameClass`). Ảnh `h-full w-full object-contain`. Bỏ `aspect-[16/10]`.
  - Thumbnail strip khi ≥ 2 ảnh, chỉ hiện từ lg: các nút `h-14 w-20` chứa ảnh nhỏ `object-cover`, `x-on:click="go(i)"`, `x-bind:aria-current="index === i"`, `aria-label="Show image i"`.
  - State `tall`: `naturalHeight / naturalWidth > 1.6` của ảnh hiện tại, tính khi ảnh `load` và khi đổi `index`. `tall` đúng thì hiện link "Open full image ↗" (`href` = src gốc của slide, đọc từ `data-full` trên `<figure>`, `target="_blank"`).
  - Giữ nút ‹ ›, chỉ số, phím mũi tên, `data-start`.
- [X] T068 Viết lại `src/_includes/partials/project-detail.njk` theo R12 và R13:
  - Root `[data-project-detail]` giữ nguyên. Khi có ảnh: `<article class="grid lg:h-full lg:grid-cols-[3fr_2fr]">`, cột media `bg-neutral-100 dark:bg-neutral-950 lg:min-h-0`, cột info `flex flex-col gap-4 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto`. Khi không có ảnh: chỉ cột info với `mx-auto max-w-2xl`.
  - Cột info gồm:
    - `h1#project-title` (`text-2xl sm:text-3xl`) và năm.
    - Chip công nghệ (link).
    - `summary` (lead `text-base text-neutral-700 dark:text-neutral-300`, thiếu thì `excerpt`).
    - `<dl>` "Project info" với các dòng Year · Type · Role · Client · Industry · Stack · Status. Dòng trống thì không render. `Stack` là danh sách công nghệ ngăn bằng dấu phẩy.
    - `<ul>` highlights có icon check.
    - Nội dung (`prose prose-sm dark:prose-invert`).
    - `live-link.njk` variant `button`.
  - Biến `context` (`"page"` | `"dialog"`) để layout chọn class chiều cao.
- [X] T069 Sửa hộp thoại trong `src/pages/portfolio.njk` theo R12:
  - `<dialog>` đổi sang `lg:h-[min(90dvh,48rem)] lg:max-w-6xl lg:overflow-hidden`; mobile giữ toàn màn hình.
  - Bỏ header sticky. Nút đóng đổi sang `absolute right-2 top-2 z-20 h-11 w-11 rounded-full bg-black/50 text-white hover:bg-black/70`.
  - `$refs.body` dùng `lg:h-full`.
  - Kiểm lại trong `src/assets/js/main.js` (`projectDialog`) rằng `dialog.scrollTop = 0` vẫn đúng trên mobile, và phím ←/→ của T058 vẫn chạy với carousel mới.
- [X] T070 Sửa `src/_includes/layouts/project.njk`: dùng `project-detail.njk` với `context = "page"` trong `<main class="mx-auto max-w-6xl px-4 py-8">`. Từ lg, cột info `lg:sticky lg:top-20 lg:self-start` (không cuộn lồng), cột media giới hạn `lg:max-h-[calc(100dvh-10rem)]`. Giữ link "← Back to portfolio" và JSON-LD `CreativeWork` (FR-016)
- [X] T071 [P] Sửa `src/pages/index.njk` theo R14 (FR-004a):
  - Xoá `<section>` avatar, tên và tagline.
  - Hàng tiêu đề thành `<h1 class="text-2xl font-bold tracking-tight">Latest posts</h1>` cạnh `view-toggle` trên mọi trang.
  - Đặt `headingLevel = 2` cho card (bỏ giá trị 3 của T061 ở trang này). Related posts giữ 3.
  - Kiểm `_site/index.html` chỉ có đúng một `<h1`.
- [X] T072 Viết lại phần feed của `src/pages/portfolio.njk` thành timeline theo R15 (FR-013a):
  - Chuyển `x-data="{ active: 'all' }"` lên phần tử bao cả thanh năm và feed.
  - Lưới `lg:grid-cols-[8rem_minmax(0,42rem)] lg:justify-center gap-8`.
  - Lặp `collections.projects | groupByYear`, mỗi năm là một `<section data-year id="y-{{ year }}" aria-labelledby="y-{{ year }}-h" x-data="{ get visible() { return [...$el.querySelectorAll('[data-tech]')].filter(el => active === 'all' || el.dataset.tech.split('|').includes(active)).length } }" x-show="visible > 0">`.
  - `h2#y-{{ year }}-h`: `sticky top-16 z-10 bg-white/90 py-2 backdrop-blur dark:bg-neutral-950/90`, nội dung `{{ year }} · <span x-text="visible">{{ items.length }}</span> project(s)`.
  - `<ol class="relative space-y-8 border-l border-neutral-200 pl-6 dark:border-neutral-800">`, mỗi `<li data-tech="…" x-show="…" class="relative before:absolute before:-left-[1.95rem] before:top-6 before:h-3 before:w-3 before:rounded-full before:bg-primary-600">` chứa `project-feed-card.njk` với `headingLevel = 3`, `showYear = false`. Card đầu tiên toàn trang là `eager`.
  - Thanh năm `<nav aria-label="Years" x-data="yearSpy">`: desktop `lg:sticky lg:top-20 lg:self-start` dạng cột, mobile `flex overflow-x-auto gap-2` dưới bộ lọc. Mỗi mục `<a href="#y-YYYY">YYYY</a>` ẩn khi năm đó không còn project (cùng biểu thức đếm, lấy theo `[data-year]`).
  - Sau các section: `<p class="mt-12 border-l border-dashed … pl-6 text-neutral-700 dark:text-neutral-300">More recent work is on <a href="{{ site.social.linkedin }}" rel="me noopener">LinkedIn</a> and <a href="{{ site.social.github }}" rel="me noopener">GitHub</a>.</p>`, không bị bộ lọc ẩn.
  - Giữ `projectDialog` bao feed. Giữ thứ tự `ItemList` JSON-LD.
- [X] T073 [P] Thêm `Alpine.data("yearSpy")` vào `src/assets/js/main.js`:
  - IntersectionObserver các `section[data-year]` với `rootMargin: "-20% 0px -70% 0px"`, đặt `aria-current="true"` cho link `#y-YYYY` tương ứng và gỡ ở link khác.
  - Bấm link thì `scrollIntoView({ behavior: reduced ? "auto" : "smooth" })` và cập nhật `history.replaceState` với hash, nhưng không động vào `history.state.project` của `projectDialog`.
- [X] T074 [P] Tạo `scripts/check-project-links.mjs` (chỉ đọc, không ghi file):
  - Đọc front matter `content/projects/*.md` bằng `lib/front-matter.js`.
  - Với mỗi `preview`, gọi `fetch(url, { redirect: "follow", signal: AbortSignal.timeout(10000) })` với method `HEAD`, lỗi thì thử `GET`.
  - In bảng `slug | preview | HTTP | final host | gợi ý status`. Gợi ý `live` khi 2xx/3xx và host cuối cùng cùng domain gốc (bỏ `www.`), ngược lại `offline`. Không có preview thì gợi ý `—`.
  - Thêm npm script `"check:projects": "node scripts/check-project-links.mjs"` vào `package.json`.
- [X] T075 Soạn **bản nháp** nội dung cho 25 file `content/projects/*.md` theo R13. Chỉ dùng mô tả gốc, `technologies`, `date` và kết quả T074; tuyệt đối không thêm sự kiện, số liệu, khách hàng hay vai trò không có trong mô tả.
  - Ngay trên các trường mới, thêm dòng comment YAML `# draft: generated from existing description — review`.
  - `summary`: 1–2 câu tiếng Anh viết lại từ mô tả gốc.
  - `type`: suy từ công nghệ và mô tả, ví dụ "WordPress theme", "WordPress plugin", "Mobile app", "Web app", "Landing page", "CLI tool".
  - `highlights`: 2–5 ý tách từ các câu có sẵn trong mô tả. Mô tả quá ngắn thì bỏ trường này.
  - `status`: theo gợi ý của T074; không có `preview` thì không đặt.
  - **Không** thêm `role`, `client`, `industry`.
  - Giữ nguyên nội dung Markdown gốc.
  - Sau khi build, kiểm `npm test` (validate front matter) đạt.
- [X] T076 Cập nhật `README.md` mục front matter project: các trường `summary`, `type`, `role`, `client`, `industry`, `status`, `highlights` (kiểu dữ liệu, cách hiển thị, quy ước dòng `# draft`) và lệnh `npm run check:projects`
- [X] T077 Chạy `npm test && npm run build` (verify 0 lỗi). Kiểm `_site/index.html` có đúng 1 `h1`. Kiểm `_site/portfolio/index.html` có 7 `section[data-year]` theo thứ tự 2020 → 2014 và dòng "More recent work". Chạy tay quickstart §2b (#17–#29) ở 375×667, 1366×768, 1440×900, sáng và tối. Ghi kết quả vào `checklists/release.md`

---

## Phase 10: Convergence

- [X] T078 Áp bố cục **hộp thoại** cho chi tiết project bằng CSS, không dùng biến build:
  - **Vấn đề**: hộp thoại lấy HTML từ trang riêng, vốn render với `context = "page"`. Vì vậy trong `<dialog>` (cao `min(90dvh,48rem)`, `overflow-hidden`):
    - Khung ảnh vẫn cao `lg:h-[calc(100dvh-10rem)]`, nên hàng thumbnail và chỉ số bị cắt.
    - Cột info là `lg:sticky` chứ không phải `lg:overflow-y-auto`, nên nội dung dài bị cắt mà không cuộn được.
  - **Cách sửa**:
    - Thêm `@custom-variant in-dialog (&:where(dialog *));` vào `src/assets/css/main.css`.
    - Trong `src/_includes/partials/project-detail.njk`:
      - root `in-dialog:lg:h-full`
      - `<article>` `in-dialog:lg:h-full in-dialog:lg:items-stretch`
      - cột media `in-dialog:lg:h-full in-dialog:lg:max-h-none in-dialog:lg:min-h-0`
      - cột info `in-dialog:lg:static in-dialog:lg:self-stretch in-dialog:lg:overflow-y-auto`
    - Trong `src/_includes/partials/carousel.njk`, khung ảnh thêm `in-dialog:lg:h-auto in-dialog:lg:min-h-0 in-dialog:lg:flex-1`, để ảnh co theo chiều cao hộp thoại và chừa chỗ cho chỉ số và thumbnail.
    - Bỏ nhánh `context` trong các template (khi đó chỉ còn một markup).
  - **Kiểm ở 1366×768 và 1440×900** với `mbookclub` (7 ảnh), một project có ảnh chụp cả trang và `hulo` (nội dung dài nhất): hàng thumbnail hiện đủ, cột info cuộn được bên trong hộp thoại, không có gì bị cắt. Trang riêng `/project/<slug>/` giữ nguyên bố cục hiện tại.
  - per FR-014a (partial)

---

## Phase 11: Convergence

- [X] T079 Sửa lỗi dính class trong `src/_includes/partials/project-detail.njk` (dòng `<article>`): chuỗi `lg:grid-cols-[3fr_2fr]lg:items-start` thiếu dấu cách, nên trình duyệt coi đó là một class không tồn tại.
  - **Hậu quả**: bố cục 2 cột ảnh/info **không áp dụng** ở cả trang riêng `/project/<slug>/` lẫn hộp thoại (HTML build ra `_site/project/hulo/index.html` đang chứa đúng token dính này).
  - **Cách sửa**: tách thành `lg:grid-cols-[3fr_2fr] lg:items-start`.
  - **Chống tái diễn**: thêm kiểm tra vào `scripts/verify.mjs` (nhóm `ui`), báo lỗi khi trong `_site/**/*.html` có thuộc tính `class` chứa token dạng `\][a-z-]+:` (một variant dính liền sau `]`).
  - **Kiểm**: build lại, rồi xác nhận 2 cột ở 1440×900 trên `/project/mbookclub/` và trong hộp thoại.
  - per FR-014a (partial)
