---
description: "Task list — 005 Portfolio filter UX"
---

# Tasks: Cải tiến UX trang portfolio — bộ lọc gọn, lọc theo URL, summary không trùng

**Input**: `specs/005-portfolio-filter-ux/`: plan.md, spec.md (US1–US5, Clarifications 2026-12-11), research.md (R1–R10),
data-model.md, contracts/ui-contract.md, quickstart.md

**Prerequisites**: Node ≥ 24; `npm ci`; nhánh `feat/005-portfolio-filter-ux` (worktree `blog-wt-feat-005-portfolio-filter-ux/`).

**Tests**: Có — plan.md liệt kê `test/portfolio.test.js`, `test/summary-overlap.test.js` (mới), `test/main-js.test.js`.
Viết test trước phần cài đặt tương ứng và xác nhận FAIL trước khi cài.

**Organization**: Nhóm theo user story: US1 bộ lọc gọn, US2 lọc theo URL/lịch sử, US3 summary trùng, US5 "View N
screenshots". **US4 (thanh dính mobile) là backlog — không có task** (Clarifications 2026-12-11).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: chạy song song được (khác file, không phụ thuộc task chưa xong)
- **[Story]**: US1, US2, US3, US5 theo spec.md
- Path tính từ gốc repo

## Quy ước chung cho mọi task

- ESM, không TypeScript, không thêm dependency. Logic thuần ở `lib/` (test bằng `node --test`).
- Tương tác chỉ bằng Alpine trong `src/assets/js/main.js` (script thường, không bundler).
- Mọi phần UI mới: có style `dark:`, focus thấy được (`focus-visible:outline-*`), vùng chạm cao ≥ 44px trên mobile, nhãn UI
  tiếng Anh, chỉ báo trạng thái không chỉ bằng màu. Không tràn ngang ở 320px.
- Không đổi URL nào; `/technologies/<slug>/`, `/technologies/`, `/project/<slug>/` giữ nguyên.
- Sau mỗi phase: `npm test && npm run build` ⇒ 0 lỗi.

---

## Phase 1: Setup

- [X] T001 Đo baseline Lighthouse **trước khi sửa code** (FR-020, research R9): tại commit hiện tại của nhánh (chưa đổi code), `npm run build && npm run preview`, Lighthouse DevTools `/portfolio/` mobile + desktop, mỗi chế độ 3 lần, lấy trung vị Performance / Accessibility / Best Practices / SEO và CLS / LCP; điền cột "trước" của bảng §0 trong `specs/005-portfolio-filter-ux/quickstart.md`, ghi kèm commit SHA. Đồng thời chạy axe DevTools trên `/portfolio/` và ghi số lỗi critical/serious hiện có ngay dưới bảng (mốc cho FR-019 "không thêm serious")

---

## Phase 2: Foundational (chặn US1 + US2)

**Purpose**: Dữ liệu build-time dùng chung cho bộ lọc (data-model §TechFilterTerm, §YearGroup).

- [X] T002 Viết test trong `test/portfolio.test.js` (giữ test hiện có):
  - `techFilterTerms(terms)` với term giả `{ name, slug, url, items }` (items có `url` dạng `/project/<slug>/` hoặc bài `/YYYY/MM/x/`): trả `{ name, slug, url, count, rank }`; `count` = số item là **project** (url bắt đầu `/project/`); sắp `count` giảm dần, bằng nhau theo `name` A–Z không phân biệt hoa/thường (vd. "angular" trước "Blogger"); `rank` = index 0-based sau sắp; term `count = 0` bị loại
  - `groupByYear(items)` trả thêm `techs`: chuỗi các slug công nghệ (qua `hugoUrlize`) **không trùng**, cách nhau 1 khoảng trắng, của mọi project trong năm; project không có `technologies` ⇒ không góp gì; năm không có công nghệ nào ⇒ `techs === ""`
  - Xác nhận FAIL
- [X] T003 Cài trong `lib/collections/portfolio.js`: export `techFilterTerms(terms)` và mở rộng `groupByYear` thêm trường `techs` theo T002 (import `hugoUrlize` từ `../url/hugo-urlize.js`). Đăng ký filter `techFilterTerms` trong `eleventy.config.js` cạnh nơi đăng ký `groupByYear`. `npm test` PASS

**Checkpoint**: `npm test` xanh; build không đổi giao diện.

---

## Phase 3: User Story 1 — Thấy timeline ngay, bộ lọc gọn (P1) 🎯 MVP

**Goal**: Mobile: bộ lọc 1 hàng cuộn ngang; desktop: bộ lọc trong cột trái dính dưới danh sách năm, 8 chip + "+N more".

**Independent Test**: quickstart §2 (320, 375×667, 1366×768, 1440×900; sáng + tối) — card đầu thấy ở 375×667 chưa cuộn; desktop không còn khối chip trên timeline; "+N more" chạy bằng chuột và bàn phím.

- [X] T004 [US1] Thêm test markup vào `test/portfolio.test.js` (đọc `src/pages/portfolio.njk` dạng text như test carousel hiện có): có `<aside` chứa cả `aria-label="Years"` và `aria-label="Filter by technology"` theo đúng thứ tự đó; chip dùng `| techFilterTerms`; không còn nút "All" (`active = 'all'`); có link "+N more" `href="/technologies/"` với `aria-expanded` và `aria-controls="tech-list"`. Xác nhận FAIL
- [X] T005 [US1] Tái cấu trúc `src/pages/portfolio.njk` (research R1, contract §Markup):
  - Xoá khối `<ul … aria-label="Filter by technology">` phía trên grid và nút "All"
  - Grid đổi thành `lg:grid-cols-[12rem_minmax(0,42rem)]`
  - Cột trái thành `<aside class="… lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto">` chứa: (1) `<nav aria-label="Years">` hiện có (giữ `x-data="yearSpy"`, bỏ `lg:sticky lg:top-20` khỏi nav vì aside đã dính); (2) `<nav aria-label="Filter by technology">` với `<ul id="tech-list">` lặp `collections.taxonomies | termsOf("technologies") | techFilterTerms`
  - Mỗi chip: `<a href="{{ t.url }}" data-tech-chip="{{ t.slug }}" data-name="{{ t.name }}" data-count="{{ t.count }}">{{ t.name }} <span>{{ t.count }}</span></a>`; style giống link năm mobile (`shrink-0 rounded-full bg-neutral-100 px-3 py-1.5 … dark:bg-neutral-800`), `min-h-11` ở mobile
  - Mobile (< lg): `<ul>` là `flex gap-2 overflow-x-auto` **không wrap** (cùng kiểu hàng năm), `pb-1` cho thanh cuộn; lg: `lg:flex-wrap lg:overflow-visible`
  - Chip `t.rank >= 8` có thêm class `lg:hidden` lúc render (thu gọn sẵn, không cần JS — R3)
  - Sau `</ul>`: nếu số công nghệ > 8, `<a href="/technologies/" aria-controls="tech-list" aria-expanded="false" class="hidden lg:inline-flex …">+{{ total - 8 }} more</a>` (ẩn ở mobile vì hàng mobile hiện đủ)
- [X] T006 [US1] Thêm Alpine `portfolioFilter` (bản tối thiểu cho US1) vào `src/assets/js/main.js` và gắn `x-data="portfolioFilter"` lên `<main>` của `src/pages/portfolio.njk` (thay `{ active: 'all' }`): `active: ""` khởi tạo từ `document.documentElement.dataset.techActive || ""`; `expanded: false`; `toggleMore(e)` chặn điều hướng link "+N more" và đảo `expanded`. Trong template: link "+N more" bind `x-bind:aria-expanded="expanded"` và chữ `x-text="expanded ? 'Show less' : '+{{ n }} more'"` (chữ mặc định render sẵn); chip rank ≥ 8 bind `x-bind:class="{ 'lg:hidden': !expanded && active !== '{{ t.slug }}' }"` (FR-004: chip đang chọn luôn hiện). Focus giữ trên nút khi đổi. `npm test` (T004) PASS
- [X] T007 [US1] Kiểm thủ công quickstart §2 mục 1–4 (mục 5 kiểm sau US2) ở sáng + tối; sửa class trong `src/pages/portfolio.njk` nếu tràn ngang 320px, chip vỡ dòng trong cột 12rem, hoặc cột trái không cuộn được ở 1366×768

**Checkpoint**: Bố cục US1 kiểm được độc lập; lọc tại chỗ chỉ hoạt động lại sau T009–T010 (giữa chừng chip là link tới trang technology).

---

## Phase 4: User Story 2 — Lọc, chia sẻ, quay lại bằng địa chỉ trang (P1)

**Goal**: Lọc tại chỗ, dòng "Tech · N projects ✕", `?tech=` đồng bộ, Back/Forward + vị trí cuộn đúng, không nháy khi mở link.

**Independent Test**: quickstart §3 mục 1–10 trên Chrome, Firefox, Safari.

- [X] T008 [US2] Viết test sandbox trong `test/main-js.test.js` cho `portfolioFilter` (mở rộng `loadComponents` với `history` giả: `state`, `pushState`, `replaceState` ghi log; `location` với `search`/`href`; `document.documentElement.dataset`; `scrollY`; `matchMedia`): 
  - `select("php")` từ không lọc ⇒ `active === "php"`, `dataset.techActive === "php"`, `replaceState` ghi `scroll` vào state hiện tại **trước**, rồi `pushState({ tech: "php" }, "", "/portfolio/?tech=php")`
  - `select("php")` khi đang `php` ⇒ bỏ lọc: `dataset.techActive` bị xoá, URL `/portfolio/`
  - giữ tham số khác: từ `?utm_source=x` chọn php ⇒ URL chứa cả `utm_source=x` và `tech=php`; hash `#y-2016` bị bỏ
  - `onPop()` với `history.state = { project: "/project/a/" }` ⇒ không làm gì
  - `onPop()` với `location.search = "?tech=mysql"` ⇒ `active === "mysql"`, **không** gọi `pushState`
  - Xác nhận FAIL
- [X] T009 [US2] Hoàn thiện `portfolioFilter` trong `src/assets/js/main.js` theo contract §Alpine `portfolioFilter`:
  - `select(slug, { push = true, announce = true } = {})`: `slug === active` ⇒ `slug = ""`; ghi `active`; đặt/xoá `document.documentElement.dataset.techActive`; nếu `push`: `history.replaceState({ ...history.state, scroll: scrollY }, "")` rồi `pushState({ tech: slug || null }, "", url)` với `url` dựng bằng `new URL(location.href)`: set/xoá `tech`, `hash = ""`, trả `pathname + search`
  - `announce` ⇒ ghi "N projects"/"1 project" (N = số `[data-card]` đang hiện) vào `$refs.live`
  - FR-008a: sau `$nextTick`, nếu `$refs.status` đang hiện và `getBoundingClientRect().top < 64` hoặc `> innerHeight` ⇒ `scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" })` (bỏ lọc ⇒ cuộn tới section năm đầu tiên theo cùng quy tắc); không đổi focus
  - Mobile: chip vừa chọn nằm ngoài khung hàng ⇒ `row.scrollTo({ left: chip.offsetLeft - row.offsetLeft - 16 })` (không dùng `scrollIntoView`)
  - `onChipClick(e)`: chỉ xử lý `[data-tech-chip]`, bỏ qua khi `e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey`; `preventDefault()` rồi `select(el.dataset.techChip)`
  - `clear()`: nhớ slug cũ, `select("")`, rồi focus chip cũ nếu `offsetParent !== null`, không thì chip đầu `#tech-list a`
  - `onPop()`: `if (history.state?.project) return`; `slug` = `tech` của `location.search` (chữ thường) nếu hợp lệ (có `[data-tech-chip="slug"]`) else `""`; khác `active` ⇒ `select(slug, { push: false })` rồi `requestAnimationFrame(() => scrollTo(0, history.state?.scroll ?? scrollY))`
  - `init()`: nếu URL có `tech` nhưng không hợp lệ/rỗng ⇒ `history.replaceState(history.state, "", url bỏ tech)` (không thêm lịch sử, không announce); nếu `active` có giá trị ⇒ cuộn **riêng hàng chip** tới chip đang chọn (cùng cách `row.scrollTo` ở trên, chỉ khi hàng đang cuộn ngang được tức < lg) — edge case "chip ngoài khung qua link `?tech=`"
  - `count(scope)`: một hàm đếm dùng chung = số `[data-card]` trong `scope` có `dataset.techs.split(" ").includes(active)` (`active === ""` ⇒ đếm tất cả). **Không** dùng `offsetParent`/layout — để test được trong sandbox
  - Dùng `x-on:popstate.window="onPop()"` trên `<main>`. `npm test` (T008) PASS
- [X] T010 [US2] Thêm vào `src/pages/portfolio.njk` (contract §Markup, research R4):
  - Ngay sau mở `<main>`: `<script>` inline #1 — đọc `new URLSearchParams(location.search).get("tech")`, hạ chữ thường, nếu nằm trong mảng slug nhúng (`{{ slugs | dump | safe }}`) ⇒ `document.documentElement.dataset.techActive = slug`; bọc `try/catch`
  - `<style>` sinh lúc build, một rule mỗi slug: `[data-tech-active="S"] :is([data-card],[data-year-sec],[data-year-link]):not([data-techs~="S"]){display:none}` và `[data-filter-status]{display:none}[data-tech-active] [data-filter-status]{display:flex}`
  - Card `li`: đổi `data-tech="a|b"` thành `data-card data-techs="a b"` (slug cách khoảng trắng), **bỏ** `x-show`
  - Section năm: thêm `data-year-sec data-techs="{{ g.techs }}"`, **bỏ** `x-show="visible > 0"`; số đếm trong `h2` giữ `x-text="count($el.closest('section'))"` (hàm `count` của T009 — đếm theo `data-techs` khớp `active`, không theo layout); số render sẵn lúc build là tổng của năm, bọc trong `<span data-year-count data-total="{{ g.items | length }}">`
  - Link năm: thêm `data-techs="{{ g.techs }}"`, **bỏ** `x-show="count(…) > 0"`
  - Đầu cột phải (trước section đầu): `<p data-filter-status x-ref="status" class="scroll-mt-20 mb-4 items-center gap-2 rounded-full bg-primary-50 … dark:…"><span data-filter-label>…</span><button type="button" x-on:click="clear()" aria-label="Clear filter" class="inline-flex h-11 w-11 …">{{ icon("close") }}</button></p>`; nội dung chữ dạng "<Name> · N projects" (1 ⇒ "1 project") bind `x-text` theo `active`
  - Ngay sau dòng trạng thái: `<script>` inline #2 — nếu có `dataset.techActive`, lấy chip `[data-tech-chip="slug"]` và điền `"<data-name> · <data-count> project(s)"` vào `[data-filter-label]` (để có chữ trước khi Alpine chạy)
  - Ngay trước `</main>` (sau toàn bộ timeline, trước khi Alpine `defer` chạy): `<script>` inline #3 — nếu có `dataset.techActive`, với mỗi `section[data-year-sec]` ghi số `li[data-card]` có `data-techs` chứa slug vào `[data-year-count]` của nó và sửa hậu tố "project"/"projects" (FR-009: số đếm năm đúng ngay lần vẽ đầu). Ba script inline gộp lại ≲ 1 KB, bọc `try/catch`
  - `<p role="status" x-ref="live" class="sr-only"></p>` (live region, luôn có trong DOM)
  - Chip: `x-on:click="onChipClick($event)"`, `x-bind:aria-current="active === '{{ t.slug }}' ? 'true' : null"`, chip đang chọn có nền `bg-primary-600 text-white` **và** dấu ✓ (`{{ icon("check", "h-4 w-4") }}` hiện khi chọn) — tương phản ≥ 4.5:1 sáng + tối
  - `npm run build` ⇒ 0 lỗi
- [X] T011 [US2] Cập nhật `yearSpy` trong `src/assets/js/main.js`: `count(year, active)` dùng cùng quy tắc đếm với `portfolioFilter.count` (tách thành một hàm cục bộ `countCards(scope, active)` trong `main.js` để hai component gọi chung, đọc `el.dataset.techs.split(" ")` thay cho `data-tech.split("|")`, `active === ""` nghĩa là không lọc (thay `'all'`)); nếu `yearSpy` không còn nơi nào gọi `count` sau T010 thì xoá hàm thay vì giữ; `jump()` giữ nguyên (URL `#y-YYYY` tương đối đã giữ query). Sửa test liên quan trong `test/main-js.test.js` nếu có
- [X] T012 [US2] Kiểm thủ công quickstart §3 mục 1–10 trên Chrome, Firefox, Safari (mục 2 — chuỗi A → B → Back → Back — làm **3 lần mỗi trình duyệt**, SC-003) và §2 mục 5; ghi trình duyệt/kết quả vào cuối `specs/005-portfolio-filter-ux/quickstart.md` (mục "Kết quả kiểm"). Sửa trong `src/assets/js/main.js` / `src/pages/portfolio.njk` nếu Back không khôi phục đúng bộ lọc hoặc vị trí cuộn, hoặc có nháy khi mở `?tech=php` ở Slow 4G

**Checkpoint**: US1 + US2 xong = toàn bộ phần P1.

---

## Phase 5: User Story 3 — Tóm tắt project không lặp nội dung (P2)

**Goal**: `verify` cảnh báo summary gần trùng đoạn đầu (không chặn); sửa `itviecs-blog`.

**Independent Test**: quickstart §1 (0 cảnh báo sau sửa; bản copy cố ý trùng ⇒ đúng 1 cảnh báo, exit 0) và §4.

- [X] T013 [P] [US3] Viết `test/summary-overlap.test.js` cho `summaryOverlap(summary, body)` (`lib/summary-overlap.js`):
  - trùng: giống hệt; khác hoa/thường + dấu câu; có/không mạo từ đầu "A/An/The" (`"A new modern theme for Itviec's blog."` vs `"New modern theme for Itviec's blog"` ⇒ `match: true`); body có markdown (`**`, link `[x](y)`, HTML `<p>`) quanh câu trùng
  - không trùng: summary ngắn "Web app" nằm trong đoạn đầu dài (tỉ lệ dài < 0.6); summary khác ý chỉ chung vài từ; summary trùng một câu **giữa** nội dung (không phải câu/đoạn đầu); summary rỗng; body rỗng
  - trả `{ match, score, lead }` với `score` trong [0, 1] và `lead` là đoạn gốc đã so khớp
  - `findSummaryOverlaps(dir)`: với thư mục tạm (`fs.mkdtempSync` trong `os.tmpdir()`) chứa 2 file `.md` — 1 file summary trùng câu đầu (thêm "A ", đổi hoa/thường), 1 file bình thường — trả **đúng 1** phần tử `{ slug, summary, lead, score }` cho file trùng (slug = `data.slug ?? basename`); xoá thư mục tạm trong `after()`
  - `formatSummaryWarnings(list)`: `[]` ⇒ `""`; 1 phần tử ⇒ chuỗi theo contract (`cảnh báo: 1 project có summary trùng đoạn đầu nội dung` + dòng `- <slug>: summary "…" ≈ "…" (score 0.93)`, cắt ~80 ký tự)
  - test dữ liệu thật: đọc mọi `content/projects/*.md` (qua `splitFrontMatter` từ `lib/front-matter.js`), số `match` = **0** (sẽ FAIL tới khi T016 xong — test này là SC-006 "0 cảnh báo sai")
  - Xác nhận FAIL
- [X] T014 [P] [US3] Tạo `lib/summary-overlap.js` (research R7, data-model §SummaryOverlap): chuẩn hoá = bỏ HTML tag và cú pháp markdown (link giữ chữ, bỏ `*_`#>` và backtick), hạ chữ thường, bỏ dấu câu, gộp khoảng trắng, bỏ mạo từ đầu `a|an|the`; "đoạn đầu" = đoạn văn đầu tiên không rỗng của body và câu đầu của nó; quy tắc: "bằng nhau ∨ (chứa trọn ∧ ngắn/dài ≥ 0.8) ∨ `score ≥ 0.96`" với `score` = hệ số Dice trên bigram ký tự; "Summary hoặc nội dung rỗng ⇒ `match = false`". Export thêm `findSummaryOverlaps(dir = "content/projects")` (đọc `*.md` bằng `splitFrontMatter`, trả danh sách match) và `formatSummaryWarnings(list)`. Các test T013 trừ test dữ liệu thật PASS
- [X] T015 [US3] Trong `scripts/verify.mjs`: `const out = formatSummaryWarnings(findSummaryOverlaps())`, nếu khác rỗng ⇒ `console.warn(out)` sau phần cảnh báo `<img>` hiện có. **Không** gọi `fail()`/không đẩy vào `errors` — exit code chỉ phụ thuộc `errors` như hiện tại (kiểm bằng đọc diff: dòng mới không chạm `errors`)
- [X] T016 [US3] Viết lại nội dung `content/projects/blog-itviec.md` (FR-014, research R10): giữ nguyên front matter (kể cả `summary: "A new modern theme for Itviec's blog."`); thay câu nội dung bằng 1–2 câu chỉ dùng dữ liệu có sẵn — WordPress theme cho blog của Itviec, làm năm 2020, dựng với PHP, WordPress và Webpack, đang chạy tại itviec.com/blog. Không thêm vai trò, khách hàng, số liệu. Đánh dấu trong mô tả PR là cần chủ site duyệt. `npm test` (T013 dữ liệu thật) PASS, `npm run build` ⇒ 0 cảnh báo summary
- [X] T017 [US3] Kiểm cảnh báo trên build thật mà **không** thêm file vào `content/projects/` (file mới làm lệch inventory ⇒ `verify` fail vì lỗi khác): sau T016, chép `content/projects/blog-itviec.md` ra scratchpad, tạm đổi **dòng đầu nội dung** thành `New modern theme for Itviec's blog` (trùng summary), chạy `npm run build; echo $?` ⇒ in đúng 1 cảnh báo cho `itviecs-blog` và exit 0; chép bản ở scratchpad trở lại, chạy lại ⇒ 0 cảnh báo; `git diff content/projects/blog-itviec.md` chỉ còn thay đổi của T016

**Checkpoint**: US3 độc lập với US1/US2.

---

## Phase 6: User Story 5 — Nút mở chi tiết ghi rõ số ảnh (P3)

**Goal**: Card > 4 ảnh có "View N screenshots".

**Independent Test**: quickstart §5.

- [X] T018 [P] [US5] Thêm test markup vào `test/portfolio.test.js` đọc `src/_includes/partials/project-feed-card.njk`: có nhánh `n > 4` render link `data-project-open data-index="0"` với chữ `View {{ n }} screenshots` và `aria-label="View {{ n }} screenshots of {{ project.data.title }}"`. Xác nhận FAIL
- [X] T019 [US5] Sửa `src/_includes/partials/project-feed-card.njk`: sau khối gallery, `{%- if n > 4 %}` thêm `<a href="{{ project.url }}" data-project-open data-index="0" aria-label="View {{ n }} screenshots of {{ project.data.title }}" class="flex min-h-11 items-center justify-center gap-2 border-t border-neutral-200 text-sm font-medium text-primary-700 hover:bg-neutral-50 dark:border-neutral-800 dark:text-primary-300 dark:hover:bg-neutral-800">View {{ n }} screenshots</a>`; card 0–4 ảnh không đổi. Hộp thoại mở qua `projectDialog.onClick` sẵn có (không sửa JS). T018 PASS; kiểm quickstart §5

---

## Phase 7: Polish & Cross-Cutting

- [X] T020 [P] (Rebase `origin/main` trước khi làm, để không xung đột với PR docs của spec 002 nếu có.) Trong `specs/002-listing-sidebar-portfolio-comments/contracts/ui-contract.md` thêm dòng "Xem bổ sung 005: `specs/005-portfolio-filter-ux/contracts/ui-contract.md`" dưới mục Alpine components của file đó, và xoá mục backlog "UX: `/portfolio/` mobile — 27 chip … `itviecs-blog` summary trùng nội dung" trong bảng follow-up cuối `specs/002-listing-sidebar-portfolio-comments/spec.md` (ghi "→ spec 005")
- [X] T021 Kiểm a11y quickstart §6: axe DevTools `/portfolio/` ở 3 trạng thái (không lọc, đang lọc, desktop mở rộng) ⇒ 0 critical, số serious ≤ mốc T001; toàn bộ §2–§3 bằng bàn phím, focus thấy rõ sáng + tối; ghi kết quả vào `specs/005-portfolio-filter-ux/quickstart.md`
- [X] T022 Đo Lighthouse sau thay đổi cùng điều kiện T001, điền cột "sau" bảng §0 trong `specs/005-portfolio-filter-ux/quickstart.md`; mọi ô ≥ "trước", CLS < 0.1. Thấp hơn ⇒ tìm nguyên nhân và sửa trước khi PR
- [X] T023 Chạy `npm test && npm run build` lần cuối (0 lỗi, 0 cảnh báo summary); kiểm FR-013 trên output: `grep -c "?tech=" _site/sitemap.xml` ⇒ 0 và `grep -o '<link rel="canonical"[^>]*>' _site/portfolio/index.html` trỏ `https://blog.ngoclb.com/portfolio/`; xem lại diff không còn tham chiếu `data-tech=` dạng `|` hay `active === 'all'` (`grep -rn "data-tech=\"\|'all'" src/`)

---

## Dependencies & Execution Order

- **Phase 1 (T001)** trước mọi thay đổi code (baseline phải đo trên code cũ).
- **Phase 2 (T002–T003)** chặn US1 và US2 (cần `techFilterTerms`, `groupByYear().techs`).
- **US1 (T004–T007)** → **US2 (T008–T012)**: US2 dùng markup aside/chip và component `portfolioFilter` tạo ở US1.
- **US3 (T013–T017)** độc lập với Phase 2/US1/US2 — làm song song được ngay sau T001.
- **US5 (T018–T019)** độc lập — chỉ đụng `project-feed-card.njk`.
- **Polish (T020–T023)** sau khi mọi story xong.

Trong từng story: test (FAIL) → cài đặt → kiểm thủ công.

## Parallel Opportunities

```text
Sau T001:
  Nhánh A: T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012
  Nhánh B: T013 ∥ T014 → T015 → T016 → T017
  Nhánh C: T018 → T019
Polish: T020 ∥ (T021 → T022) → T023
```

- T013 và T014 khác file (test vs lib) — viết song song, chạy test sau.
- T018/T019 (card) không chạm `portfolio.njk`/`main.js` nên không xung đột với nhánh A.

## Implementation Strategy

1. **MVP = Phase 1 + 2 + US1 + US2** (cả hai P1). Sau T005, chip chỉ là link tới `/technologies/<slug>/` cho tới khi US2 xong, nên không tách PR giữa US1 và US2 — tránh mất chức năng lọc tại chỗ đang có (FR-021).
2. US3 và US5 nhỏ, độc lập — gộp cùng PR hoặc làm trước trong lúc chờ kiểm US2.
3. Sau mỗi story: `npm test && npm run build`, kiểm mục quickstart tương ứng.

---

## Phase 8: Convergence

- [X] T024 Trả ngưỡng `summaryOverlap` về đúng FR-015 trong `lib/summary-overlap.js`: `DICE_MIN = 0.8`, `CONTAIN_MIN = 0.6` (quy tắc "bằng nhau ∨ (chứa trọn ∧ ngắn/dài ≥ 0.6) ∨ Dice ≥ 0.8"); sửa comment cạnh hằng số và JSDoc cho khớp; sửa các test trong `test/summary-overlap.test.js` đang mã hoá ngưỡng 0.96/0.8 (giữ ca "không trùng": summary ngắn nằm trong đoạn dài với tỉ lệ < 0.6, summary khác ý, trùng câu giữa nội dung); hoàn nguyên ghi chú ngưỡng trong `specs/005-portfolio-filter-ux/research.md` (R7), `specs/005-portfolio-filter-ux/data-model.md` (§SummaryOverlap) và dòng "Ngưỡng `summaryOverlap` đổi…" trong `specs/005-portfolio-filter-ux/quickstart.md` — các ca ở ngưỡng 0.8 là trùng thật, không phải báo nhầm (chủ site chốt 2026-12-11) per FR-015 (contradicts)
- [X] T025 Viết lại **đoạn đầu nội dung** (giữ nguyên `summary` và front matter) của 9 project bị cảnh báo ở ngưỡng FR-015, để summary và đoạn đầu không còn lặp ý/câu: `content/projects/dcorp-global-ltd.md`, `content/projects/hb-electronics.md`, `content/projects/kodo.md`, `content/projects/mbookclub.md`, `content/projects/my-pham-noi-tieng.md`, `content/projects/pizza-bia.md`, `content/projects/qtrans.md`, `content/projects/tilray-ca.md`, `content/projects/tittles-for-parents.md`. Cách làm như T016: đoạn đầu mới kể chi tiết **khác** summary, chỉ lấy từ dữ liệu sẵn có trong file (phần còn lại của nội dung cũ, `technologies`, năm, `type`, link `preview`) — không thêm vai trò, khách hàng, số liệu; sửa lỗi chính tả rõ ràng trong câu được viết lại ("mordern", "a ecommerce"). Sau khi sửa: `npm test` (test dữ liệu thật của T013) PASS và `npm run build` ⇒ 0 cảnh báo summary. Ghi danh sách 9 project vào mô tả PR, cần chủ site duyệt per FR-014, FR-015, SC-006 (partial)
- [X] T026 [P] Đánh dấu mục backlog đã xử lý trong `specs/002-listing-sidebar-portfolio-comments/spec.md` (dòng bảng follow-up "UX: `/portfolio/` mobile — 27 chip công nghệ … `itviecs-blog` summary trùng nội dung"): đổi cột cuối thành "→ spec 005" (phần còn thiếu của T020) per tasks T020 (partial)
- [X] T027 [P] Chống lỗi khi `?tech=` chứa ký tự đặc biệt trong `src/assets/js/main.js`: `chipOf(slug)` đang ghép thẳng giá trị từ URL vào `querySelector` (`[data-tech-chip="${slug}"]`), nên `?tech=a"b` rồi Back/Forward ném `SyntaxError` trong `onPop`. Dùng `CSS.escape(slug)` (hoặc tìm trong danh sách `[data-tech-chip]` bằng so sánh `dataset.techChip === slug`); thêm ca test vào `test/main-js.test.js` (`onPop` với `location.search = '?tech=a%22b'` ⇒ không ném, `active === ""`) per spec Edge Cases "slug không tồn tại" (partial)
- [X] T028 [P] FR-004 ngay từ lần vẽ đầu: mở `/portfolio/?tech=<công nghệ ngoài top 8>` trên desktop, chip đang chọn bị `lg:hidden` cho tới khi Alpine chạy. Trong khối `<style>` sinh lúc build của `src/pages/portfolio.njk`, thêm cho mỗi chip `rank ≥ 8` một rule trong `@media (min-width: 64rem)` hiện lại `li` chứa chip đó khi `[data-tech-active="<slug>"]` (vd. gắn `data-chip-li="<slug>"` lên `li` và rule `[data-tech-active="S"] [data-chip-li="S"]{display:list-item}` hoặc giá trị display đang dùng); kiểm `?tech=zend-framework` ở 1440×900 không nháy cột trái per FR-004 (partial)

---

## Phase 9: Convergence

- [X] T029 Sửa câu sai dữ liệu trong `content/projects/pizza-bia.md`: đoạn đầu mới viết "are live at [pizzaandbia.com]…" (hiện tại) trong khi front matter có `status: offline` — đổi sang quá khứ như các project offline khác (vd. "…and were live at [pizzaandbia.com](https://pizzaandbia.com) in <năm của `date`>"), không thêm thông tin mới; giữ nguyên summary; `npm run build` ⇒ 0 cảnh báo summary per FR-014 (chỉ dùng dữ liệu sẵn có) (contradicts)
- [X] T030 Sửa `content/projects/qtrans.md`: (1) câu "It is listed on the [Chrome Web Store]…" (hiện tại) mâu thuẫn `status: offline` — đổi sang quá khứ ("It was published on the Chrome Web Store…"); (2) khôi phục đoạn thứ hai của nội dung cũ đã bị xoá ngoài phạm vi T025 ("Quick Translate can help you translate any text to your language, using Bing Translator for best performance.") — T025 chỉ cho viết lại **đoạn đầu**; giữ summary; `npm test` (test dữ liệu thật) PASS và `npm run build` ⇒ 0 cảnh báo summary per FR-014, tasks T025 (contradicts)
