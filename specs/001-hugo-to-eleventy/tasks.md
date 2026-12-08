---
description: "Task list — 001 Migrate blog Hugo sang blog.ngoclb.com (11ty)"
---

# Tasks: Migrate blog Hugo sang blog.ngoclb.com (11ty)

**Input**: `specs/001-hugo-to-eleventy/` — plan.md, spec.md, research.md (R1–R15, F1–F13), data-model.md,
contracts/ (url-contract, content-schema, build-contract), quickstart.md

**Prerequisites**: Node ≥ 24; `../src/` (repo Hugo cũ) có mặt — **chỉ đọc, không ghi bất kỳ file nào trong đó** (FR-029).

**Tests**: Có — plan/research R13 yêu cầu unit test `node --test` (urlize, permalink, shortcode, redirects, featured
image) và bộ `npm run verify` chặn build (FR-023). Test viết trước phần cài đặt tương ứng.

**Organization**: Nhóm theo user story của spec (US1–US5) để mỗi story kiểm độc lập.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: chạy song song được (khác file, không phụ thuộc task chưa xong)
- **[Story]**: US1…US5 theo spec.md
- Path tính từ gốc repo (`blog-wt-feat-001-hugo-to-eleventy/`)

## Quy ước chung cho mọi task

- ESM (`"type": "module"`), không TypeScript. Logic thuần ở `lib/` (export hàm, không đọc biến toàn cục) để unit test.
- Template Nunjucks; Markdown **không** qua Nunjucks (`markdownTemplateEngine: false`, R4).
- Mọi component có style dark (`dark:`), focus thấy được, đạt WCAG 2.1 AA.
- Không ghi cứng menu/social/URL site trong template — đọc từ `site` (`src/_data/site.js`).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Khởi tạo project rỗng build được.

- [X] T001 Tạo `package.json`: `"name": "blog-ngoclb"`, `"type": "module"`, `"private": true`, `"engines": {"node": ">=24"}`; devDependencies `@11ty/eleventy@^3.1`, `@11ty/eleventy-img@^7`, `@11ty/eleventy-plugin-rss@^3`, `@11ty/eleventy-plugin-syntaxhighlight@^5`, `markdown-it-anchor@^10`, `markdown-it-footnote`, `tailwindcss@^4.3`, `@tailwindcss/cli@^4.3`, `@tailwindcss/typography`, `katex@^0.19`, `smol-toml`, `npm-run-all2`, `wrangler`; dependencies `alpinejs@^3.17`; scripts theo `contracts/build-contract.md`: `start` (`run-p dev:*` với `dev:11ty`=`eleventy --serve`, `dev:css`=`tailwindcss -i src/assets/css/main.css -o _site/assets/main.css --watch`), `build:blog` (`eleventy && tailwindcss -i src/assets/css/main.css -o _site/assets/main.css --minify`), `build` (`npm run build:blog && npm run verify`), `verify` (`node scripts/verify.mjs`), `test` (`node --test test/`), `migrate` (`node scripts/migrate-hugo.mjs --src ../src`), `inventory` (`node scripts/build-inventory.mjs --src ../src`), `check:live` (`node scripts/check-live.mjs`); chạy `npm install` để có `package-lock.json`
- [X] T002 [P] Cập nhật `.gitignore`: thêm `node_modules/`, `_site/`, `.cache/`, `.wrangler/`, `.env` (giữ các dòng đang có như `.specify/reply-language`)
- [X] T003 [P] Tạo `.nvmrc` (`24`) và `.editorconfig` (utf-8, lf, indent 2 space, trim trailing whitespace trừ `*.md`)
- [X] T004 Tạo `eleventy.config.js` khung: input `.`, output `_site`, `dir.includes = "src/_includes"`, `dir.data = "src/_data"`; `ignores` cho `specs/**`, `scripts/**`, `lib/**`, `test/**`, `legacy/**`, `legacy-domain/**`, `content/images/**`, `content/static/**` (hai thư mục này chỉ passthrough — nguồn có `content/images/index.md` không được render thành trang), `node_modules/**`, `README.md`, `CLAUDE.md`, `.specify/**`, `.claude/**`; `templateFormats: ["md","njk","11ty.js"]`, `markdownTemplateEngine: false`, `htmlTemplateEngine: "njk"`; addWatchTarget `src/assets/`; passthrough `src/assets/js` → `assets/js` và `node_modules/alpinejs/dist/cdn.min.js` → `assets/js/alpine.min.js`; đọc env `SITE_INDEXING`, `GA4_ID`, `DRAFTS` qua `src/_data/site.js` (T012), không đọc trực tiếp trong template
- [X] T005 [P] Tạo `src/assets/css/main.css` Tailwind v4: `@import "tailwindcss";`, `@plugin "@tailwindcss/typography";`, `@custom-variant dark (&:where(.dark, .dark *));`, `@source` trỏ `src/**/*.{njk,js}`, `lib/**/*.js`, `content/**/*.md`; khối `@theme` design token (màu primary/neutral/accent có cặp sáng-tối đạt tương phản AA, font sans hệ thống + mono, cỡ chữ đọc 18px mobile / 19px desktop, `--container-prose: 70ch`)
- [X] T006 [P] Tạo khung thư mục rỗng có `.gitkeep`: `content/posts/`, `content/projects/`, `content/pages/`, `content/terms/`, `content/images/`, `content/static/`, `src/_includes/layouts/`, `src/_includes/partials/`, `src/pages/`, `src/feeds/`, `lib/url/`, `lib/markdown/`, `lib/shortcodes/`, `lib/collections/`, `lib/filters/`, `lib/images/`, `scripts/`, `legacy/`, `test/`
- [X] T007 Tạo `src/_includes/layouts/base.njk` tối thiểu (`<!doctype html>`, `<html lang="{{ lang or site.lang }}">`, `<title>`, link `/assets/main.css`, `{{ content | safe }}`) và `src/pages/index.njk` tạm in "ok"; chạy `npx eleventy` thành công ra `_site/index.html`

**Checkpoint**: `npm install && npx eleventy` chạy không lỗi.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Danh mục URL cũ đóng băng, hàm URL tương thích Hugo, nội dung đã migrate vào repo, collections + dữ liệu
site. **Mọi user story phụ thuộc phase này.**

### Tests cho nền tảng (viết trước, phải FAIL trước khi cài đặt)

- [X] T008 [P] Viết `test/hugo-urlize.test.js`: các ca bắt buộc (F1, F2) — `"DCorp Global Ltd."` → `"dcorp-global-ltd."`; `"command-failed-node-pre-gyp-install---fallback-to-build"` → `"command-failed-node-pre-gyp-install-fallback-to-build"`; `"Ionic Framework"` → `"ionic-framework"`; `"query_posts"` → `"query_posts"`; `"dev.to"` → `"dev.to"`; `"Luke Duncan"` → `"luke-duncan"`; tiếng Việt có dấu giữ chữ Unicode (Hugo không bỏ dấu); thêm test đọc `legacy/url-inventory.json` (nếu tồn tại) và với mọi mục `kind: "term"` khẳng định `hugoUrlize(name) === slug` (inventory lưu `name` gốc khi có)
- [X] T009 [P] Viết `test/permalink.test.js`: `postPermalink({date: "2016-09-16T05:46:15+00:00", slug: "x"})` → `/2016/09/x/`; `date: "2022-07-01T01:00:00+07:00"` → `/2022/07/…` (không lùi về 06 do UTC — F3); `date: "2019-03-05"` → `/2019/03/…`; `date` là đối tượng `Date` (YAML parse) vẫn ra đúng tháng theo chuỗi gốc — vì vậy hàm nhận thêm `rawDate` đọc từ file; `projectPermalink({slug: "itviecs-blog"})` → `/project/itviecs-blog/`; thiếu `slug` ⇒ dùng `hugoUrlize(title)`

### Cài đặt nền tảng

- [X] T010 [P] Cài `lib/url/hugo-urlize.js` export `hugoUrlize(str)`: trim, lowercase, thay khoảng trắng bằng `-`, bỏ ký tự không thuộc chữ/số Unicode và `._~-`, gộp nhiều `-` liên tiếp thành một, bỏ `-` ở đầu/cuối (giữ `.` cuối như `ltd.`); cho T008 pass
- [X] T011 [P] Cài `lib/url/permalink.js` export `yearMonthFromRaw(raw)` (regex `^(\d{4})-(\d{2})` trên chuỗi gốc), `postPermalink({rawDate, slug, title})`, `projectPermalink({slug, title})`; cho T009 pass
- [X] T012 [P] Tạo `src/_data/site.js` theo data-model §9: `url: "https://blog.ngoclb.com"`, `title: "ngoclb"`, `description: "Fullstack Developer and Freelancer"`, `author: "ngoclb"`, `lang: "en"`, `dateFormat` (kiểu "January 2, 2006"), `menu: [{name:"Home",url:"/"},{name:"Portfolio",url:"/portfolio/"},{name:"About",url:"/about/"}]`, `social: {email:"hi@ngoclb.com", linkedin:"https://www.linkedin.com/in/ngoclb/", stackoverflow:"https://stackoverflow.com/users/4715089/ng%E1%BB%8Dc-l%C6%B0%C6%A1ng", github:"https://github.com/lbngoc", rss:"/index.xml"}`, `copyright` (lấy từ `../src/config.toml`, năm cập nhật tới năm hiện tại), `homepageImage: "/images/homepage-image.jpg"`, `disqus: {shortname:"ngoclb", threadBaseUrl:"https://ngoclb.com"}`, `ga4Id` = `process.env.GA4_ID` nếu khớp `^G-[A-Z0-9]+$` (sai định dạng ⇒ `console.warn` và `null`), `indexing: process.env.SITE_INDEXING === "true"`, `drafts: process.env.DRAFTS === "true"`, `postsPerPage: 10`
- [X] T013 [P] Tạo `src/_data/legacyRedirects.js` export mảng chuỗi — **17 dòng copy nguyên văn (thực tế nguồn có 18 dòng, copy đủ; 2 chỗ chỉnh nhẹ — xem comment đầu file)** từ `../src/static/_redirects` (giữ thứ tự, giữ `:splat`; affiliate không thêm status ⇒ 302 mặc định; riêng 2 rule nội bộ `/sitemap_index.xml /sitemap.xml` và `/categories/devtools /tags/devtools` thêm `301`); export thêm `parseLegacy()` trả `[{from, to, status, external}]` dùng chung cho blog và `legacy-domain/`
- [X] T014 Viết `scripts/build-inventory.mjs --src <dir>`: đọc `<src>/public/sitemap.xml` (166 `<loc>`, bỏ origin `https://ngoclb.com`), mọi `aliases`/`alias` trong front matter `<src>/content/**` (YAML `---` và TOML `+++`, bỏ `.obsidian`), dòng `from` của `<src>/static/_redirects`, file trong `<src>/static/` (trừ `_redirects`, `uploads`) và `<src>/themes/hugo-theme-chunky-poster/static/` (trừ `dist/`), ảnh `<src>/content/images/**`; phân loại `kind` (`page|post|project|term|section|alias|legacy-redirect|static|image`) và `expect` (200 cho page/post/project/term/static/image; 301 cho alias và `section` — URL sitemap thuộc danh sách gộp của research R10: `/post/`, `/posts/`, `/articles/`, `/blog/`, `/showcase/`, `/showcases/`, `/docs/`, `/projects/`, `/project/`; legacy-redirect: 301 nếu đích nội bộ, 302 nếu đích ngoài); với term lưu thêm `taxonomy` và `name` gốc (lấy từ front matter); ghi `legacy/url-inventory.json` sắp theo `path`; in tổng theo `kind`. Không ghi gì vào `<src>`
- [X] T015 Chạy `npm run inventory`, kiểm số liệu (sitemap 166; post 30; project 25), commit `legacy/url-inventory.json`
- [X] T016 Viết `scripts/migrate-hugo.mjs --src <dir>` (R2, R3, R14, R15): (a) bài `<src>/content/post/*.md` và `*/index.md` (bỏ `_index.md`, `.obsidian/`, `.DS_Store`) → `content/posts/` giữ dạng file/bundle (bundle copy cả tài nguyên); (b) project `<src>/content/project/*.md` (bỏ `_index.md`) → `content/projects/`; (c) `<src>/content/about.md` → `content/pages/about.md`; (d) `<src>/content/tags/devtools/_index.md` và `categories/*/_index.md`, `authors/ngoclb/_index.md` → `content/terms/<taxonomy>/<slug>.md` (giữ title/description/aliases/alias); (e) `<src>/content/images/**` → `content/images/**`; `<src>/static/**` (trừ `_redirects`, `css/`, `js/`, symlink `uploads`) và `<src>/themes/hugo-theme-chunky-poster/static/*` (trừ `dist/`) → `content/static/`; front matter: TOML `+++` → YAML `---` (smol-toml), gộp `alias` vào `aliases`, giữ nguyên chuỗi `date` gốc (không đổi múi giờ/định dạng), ghi `slug` = segment cuối của URL inventory khớp (bài: khớp theo `YYYY/MM` + `slug` khai báo hoặc `hugoUrlize(title)`; project: `hugoUrlize(title)` hoặc slug) — **không tìm thấy URL khớp trong inventory với bài/project không nháp ⇒ in `URL mismatch <file>` và exit 1**; đặt `lang: vi` khi tỉ lệ ký tự có dấu tiếng Việt (`[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]`) > 3% số chữ cái, in danh sách để duyệt; giữ thân bài nguyên văn (shortcode Hugo giữ nguyên); chạy lại được (xoá và ghi lại các thư mục đích trên); in báo cáo `posts: N (public, draft) · projects · pages · terms · images · lang=vi`
- [X] T017 Chạy `npm run migrate`; xác nhận báo cáo `posts: 36 (30 public, 6 draft) · projects: 25`, 0 `URL mismatch`, `git -C ../src status --porcelain` rỗng; duyệt tay danh sách `lang: vi`; commit `content/`
- [X] T018 [P] Tạo `content/posts/posts.11tydata.js`: `layout: "layouts/post.njk"`, `tags: ["posts"]` (collection), `eleventyComputed.rawDate` = chuỗi `date` nguyên văn đọc từ front matter thô của `page.inputPath` (regex `^date\s*:\s*["']?([^"'\n]+)` trong khối `---` đầu file — YAML đã parse `date` thành `Date` UTC nên không dùng được, F3); `eleventyComputed.permalink` = `false` nếu `draft && !site.drafts`, ngược lại `postPermalink({rawDate, slug, title})`; `eleventyComputed.eleventyExcludeFromCollections` = `draft && !site.drafts`; `lang` mặc định `"en"`
- [X] T019 [P] Tạo `content/projects/projects.11tydata.js`: `layout: "layouts/project.njk"`, `tags: ["projects"]`, `permalink` = `projectPermalink(...)`; và `content/pages/pages.11tydata.js` (`layout: "layouts/page.njk"`, `permalink: (data) => `/${data.page.fileSlug}/`` — **hàm JS**, không dùng chuỗi `{{ }}` vì Markdown không qua Nunjucks); `content/terms/terms.11tydata.js` (`permalink: false`, `eleventyExcludeFromCollections: true` — chỉ làm dữ liệu cho taxonomy)
- [X] T020 Cấu hình passthrough trong `eleventy.config.js`: `content/static` → `/`, `content/images` → `/images`; collections `posts` (sắp `date` giảm dần), `projects` (sắp `date` giảm dần) đăng ký từ `lib/collections/posts.js`, `lib/collections/projects.js`
- [X] T021 Tạo `lib/markdown/index.js` export `createMarkdown()`: markdown-it `{html: true, linkify: false, typographer: false}` + `markdown-it-anchor` (slug = `hugoUrlize` của text heading, `level: [2,3,4]`, không permalink symbol) + `markdown-it-footnote` (nhãn quay về `^`); đăng ký `eleventyConfig.setLibrary("md", createMarkdown())`. (Plugin shortcode thêm ở US2 — T033)

**Checkpoint**: `npm test` pass (T008, T009); `npx eleventy` ra 30 file bài tại đúng path inventory (layout có thể còn sơ sài).

---

## Phase 3: User Story 1 - Link cũ vẫn tới đúng bài (Priority: P1) 🎯 MVP

**Goal**: Mọi URL của bản cũ trả 200 hoặc 301 đúng đích trên `blog.ngoclb.com`; build tự chặn khi thiếu URL.

**Independent Test**: `npm run build` → `verify` báo `inventory ✓ 0 missing · links ✓ · redirects ✓`; `npx wrangler pages dev _site` + `npm run check:live -- --origin http://localhost:8788` → 0 lỗi (quickstart §2–3).

### Tests cho User Story 1

- [X] T022 [P] [US1] Viết `test/redirects.test.js` cho `lib/redirects.js` (T026): sinh đúng thứ tự 4 nhóm (legacy → alias → section → feed); alias sinh cả biến thể có và không có `/` cuối; phát hiện `from` trùng ⇒ throw; phát hiện đích nội bộ không nằm trong tập trang ⇒ throw; đếm static/dynamic (rule có `*` hoặc `:placeholder` là dynamic) và throw khi static ≥ 2000 hoặc dynamic ≥ 100
- [X] T023 [P] [US1] Viết `test/taxonomies.test.js` cho `lib/collections/taxonomies.js` (T025): gom term từ `categories|tags|series|technologies|authors` của bài công khai + `technologies` của project; term trùng `from` rule cũ (`/categories/devtools/`) không có trong `flatTerms`; taxonomy rỗng vẫn có key; slug = `hugoUrlize(name)`; trùng slug ⇒ gộp; items sắp ngày giảm dần

### Implementation cho User Story 1

- [X] T024 [P] [US1] Tạo `src/_includes/layouts/post.njk` (kế thừa `base.njk`) tối thiểu: `<article>` có `<h1>{{ title }}</h1>`, `<time datetime>` ngày đăng, danh sách link term, `{{ content | safe }}`; `src/_includes/layouts/project.njk` và `src/_includes/layouts/page.njk` tương tự (giao diện hoàn chỉnh ở US2/US3)
- [X] T025 [US1] Cài `lib/collections/taxonomies.js` export `buildTaxonomies(posts, projects, termData)` → `{ [taxonomy]: [{ name, slug, url: "/<tax>/<slug>/", items, aliases, description }] }` (dùng `content/terms/**` cho alias/mô tả) và `flatTerms` (mảng phẳng cho pagination); term có URL trùng `from` của rule cũ trong `parseLegacy()` (so sánh sau khi chuẩn hoá `/` cuối, vd. `/categories/devtools/`) bị loại khỏi `flatTerms` (không sinh trang — rule cũ thắng, url-contract R-2) nhưng vẫn giữ trong danh sách term của bài; luôn trả đủ 5 key taxonomy kể cả mảng rỗng; đăng ký collection `taxonomies` và `terms` trong `eleventy.config.js`; cho T023 pass
- [X] T026 [US1] Cài `lib/redirects.js` export `buildRedirects({legacy, pages, aliases, sections, feeds})` → `{ lines, stats }` theo `contracts/url-contract.md` §3: (1) legacy nguyên văn; (2) alias bài/project/page/term → URL chuẩn, 301, kèm `/contact/` → `/about/`, `/about-us/` → `/authors/ngoclb/`; (3) section `/post/ /posts/ /articles/ /blog/ /showcase/ /showcases/ /docs/` → `/`, `/projects/` và `/project/` → `/portfolio/`, `/page/1/` → `/`; (4) feed `/:section/index.xml` và `/:tax/:term/index.xml` → `/index.xml` 301; bất biến R-1, R-2, R-3; cho T022 pass
- [X] T027 [US1] Tạo `src/pages/taxonomy-list.njk` (pagination qua `collections.taxonomies` theo key, permalink `/{{ tax }}/`) và `src/pages/taxonomy-term.njk` (pagination `collections.terms` size 1, permalink `{{ term.url }}`) render danh sách item tối thiểu (tiêu đề + link + ngày); trang `/{tax}/` sinh cho **đủ 5 taxonomy kể cả rỗng** (hiện "Nothing here yet" — `/series/` có trong inventory); dùng layout `base.njk`
- [X] T028 [US1] Tạo `src/pages/portfolio.njk` (`/portfolio/`, danh sách project tối thiểu), `src/pages/404.njk` (`permalink: /404.html`, link về trang chủ, danh sách 5 bài mới) và `src/_redirects.njk` (`permalink: /_redirects`, `eleventyExcludeFromCollections: true`, in `buildRedirects(...).lines`, dữ liệu alias lấy từ collections + `content/terms`)
- [X] T029 [US1] Trong `eleventy.config.js` thêm hook `eleventy.after`: với mỗi bài dạng bundle (thư mục chứa `index.md`), copy mọi file không phải `.md` sang `_site{permalink}` (giữ URL tài nguyên bundle cũ — R6, url-contract §1)
- [X] T030 [US1] Viết `scripts/verify.mjs` (exit 1 nếu có lỗi, in bảng tóm tắt) với 3 kiểm tra đầu: **inventory** — mỗi mục `legacy/url-inventory.json`: `expect 200` ⇒ tồn tại `_site/<path>/index.html` hoặc `_site/<path>` (file); `expect 301/302` (gồm `kind: section`) ⇒ khớp một dòng `_site/_redirects` (so khớp cả `*`/`:placeholder`) có đích ngoài hoặc đích nội bộ tồn tại; **links** — quét mọi `_site/**/*.html`, lấy `href`/`src`/`srcset` nội bộ (bắt đầu `/` hoặc tương đối), bỏ `#fragment` và query, kiểm tồn tại file hoặc khớp redirect; **redirects** — parse `_site/_redirects`, kiểm R-1/R-2/R-3 (không chain, không loop, giới hạn). Viết thêm `scripts/check-live.mjs --origin <url> [--expect-host blog.ngoclb.com]`: với mỗi mục inventory gửi request `redirect: "manual"`, kiểm mã, đếm số bước tới trang 200 (≤ 1 bước nội bộ; khi `--expect-host` thì **đúng một bước**: mục affiliate ⇒ 302 thẳng tới đích đối tác, mục khác ⇒ 301 tới URL chuẩn trên host đó (alias đã được giải sẵn), giữ query, và đích trả 200), chạy song song 8 request, in danh sách lỗi
- [X] T031 [P] [US1] Viết `test/legacy-domain.test.js` cho `legacy-domain/lib/resolve.js` (T032): `/vultr-vps` ⇒ `{status: 302, location: "https://www.vultr.com/?ref=6922713-3B"}`; `/namesilo/domain/search?x=1` ⇒ 302 `https://www.namesilo.com/domain/search?rid=fbba864gf` (thay `:splat`; query gốc nối thêm bằng `&x=1`); `/envato/codecanyon.net/item/1` ⇒ 302 `https://1.envato.market/c/5012974/275988/4415?u=https://codecanyon.net/item/1`; `/2022/07/fish-shell-abbr/?a=1` ⇒ 301 `https://blog.ngoclb.com/2022/07/fish-shell-abbr/?a=1`; `/` ⇒ 301 `https://blog.ngoclb.com/`; alias `/contact/` ⇒ 301 thẳng `https://blog.ngoclb.com/about/`; `/sitemap_index.xml` ⇒ 301 `https://blog.ngoclb.com/sitemap.xml`
- [X] T032 [US1] Tạo `legacy-domain/` (R8, url-contract §4): `lib/resolve.js` export `resolve(url, {legacy, aliases})` → `{status, location}` theo bảng §4 (legacy ngoài ⇒ 302 đối tác; alias ⇒ 301 thẳng URL chuẩn; còn lại ⇒ 301 `https://blog.ngoclb.com` + path + query); `build.mjs` (chạy ở thư mục `legacy-domain`: `npm ci --prefix ..` + `npm run build:blog --prefix ..` nếu chưa có `../_site/_redirects`, rồi ghi `functions/_rules.js` gồm `parseLegacy()` của `../src/_data/legacyRedirects.js` và bảng alias 301 nội bộ parse từ `../_site/_redirects`, và `public/index.html` tối thiểu); `functions/[[path]].js` (`onRequest` gọi `resolve` với `_rules.js`, trả `Response.redirect`); `README.md` cấu hình Pages project `ngoclb-legacy` theo build-contract; cho T031 pass

**Checkpoint**: `npm run build` xanh với 3 kiểm tra; mọi URL cũ 200/301 trên `wrangler pages dev` — **MVP có thể deploy thử trên URL preview `*.pages.dev` (tự noindex); chưa gắn domain thật trước khi xong T067 (cờ noindex)**.

---

## Phase 4: User Story 2 - Đọc bài thoải mái trên điện thoại (Priority: P1)

**Goal**: Trang bài hiển thị đầy đủ mọi loại nội dung cũ, giao diện đọc mobile-first, TOC, tiến độ đọc, dark mode, ảnh tối ưu, Disqus.

**Independent Test**: quickstart §3 — bài CodePen, `/2024/02/console-delight/`, `/2016/11/flexbox-cheat-sheet/`, bài nháp với `DRAFTS=true`; 375px và 1440px × sáng/tối; tắt JS vẫn đọc được.

### Tests cho User Story 2

- [X] T033 [P] [US2] Viết `test/hugo-shortcodes.test.js`: parse `{{< codepen id="JuLjg" user="jtholloran" >}}` (tham số tên), `{{< youtube ZJthWmvUzzc >}}` (vị trí), `{{< instagram_simple BGvuInzyFAe hidecaption >}}`, cặp `{{< raw-html >}}<div>x</div>{{< /raw-html >}}` (nhiều dòng, HTML nguyên văn), `{{< highlight html >}}…{{< /highlight >}}`, `{{< css.inline >}}…{{< /css.inline >}}`, `{{% … %}}` (inner render Markdown), escape `{{</* codepen id="x" */>}}` → in nguyên văn `{{< codepen id="x" >}}`, shortcode nằm trong code fence ```` ``` ```` **không** bị xử lý, shortcode lạ ⇒ throw `Unknown shortcode "<name>"` kèm file:line; không còn `{{<` nào trong HTML output của mọi ca hợp lệ
- [X] T034 [P] [US2] Viết `test/featured-image.test.js` cho `lib/images/featured.js`: `images[0]` URL `http(s)` ⇒ giữ nguyên; có file trong thư mục bundle ⇒ path bundle; ngược lại ⇒ `content/images/<path>` → URL `/images/<path>`; không tồn tại ⇒ throw với tên bài

### Implementation cho User Story 2

- [X] T035 [US2] Cài `lib/markdown/hugo-shortcodes.js`: plugin markdown-it (block rule cho shortcode đứng riêng dòng/cặp nhiều dòng + inline rule cho shortcode trong đoạn) nhận dạng `{{< name args >}}`, `{{% name args %}}`, đóng `{{< /name >}}`, hậu tố `.inline`, escape `{{</* */>}}`; parse args (chuỗi có nháy, `key=value`, vị trí); gọi registry `lib/shortcodes/index.js` `render(name, {args, named, inner, env})` với `env` có `page.inputPath`, `page.url`, `collectCss(css)`; tên lạ ⇒ throw; gắn vào `lib/markdown/index.js`; cho T033 pass
- [X] T036 [P] [US2] Cài `lib/shortcodes/codepen.js` (R5): mặc định `user="ngoclb"`, `height=500`, `tab="result"`, `theme=8862`; output `<figure class="embed embed-codepen"><iframe loading="lazy" title="CodePen: {id} by {user}" height="{height}" style="width:100%" src="https://codepen.io/{user}/embed/{id}?default-tab={tab}&theme-id={theme}" allowfullscreen></iframe><figcaption><a href="https://codepen.io/{user}/pen/{id}">See the Pen on CodePen</a></figcaption></figure>` — không dùng `ei.js`
- [X] T037 [P] [US2] Cài `lib/shortcodes/iframe.js` (mặc định `width="100%"`, `height` khi `"auto"` ⇒ dùng tỉ lệ 16:9 qua wrapper `aspect-video`; `title` mặc định từ host của `src`; `loading="lazy"`, `allowfullscreen`, `allow="clipboard-write"`, link dự phòng tới `src`) và `lib/shortcodes/raw-html.js` (trả `inner` nguyên văn)
- [X] T038 [P] [US2] Cài `lib/shortcodes/figure.js` (`src`, `alt`, `caption`|`title`, `link`, `class` → `<figure><img src alt>` (+`<a>` nếu `link`) `<figcaption>`; ảnh đi qua image transform ở T043) và `lib/shortcodes/highlight.js` (`lang` vị trí 1, option `linenos`, `hl_lines` → dùng Prism từ `@11ty/eleventy-plugin-syntaxhighlight` `pairedShortcode`/highlighter; số dòng bằng CSS counter)
- [X] T039 [P] [US2] Cài `lib/shortcodes/youtube.js` và `lib/shortcodes/vimeo_simple.js` (facade: `<div x-data="embedFacade" class="embed-video aspect-video">` có `<a href="https://www.youtube.com/watch?v={id}">` + `<img>` thumbnail `https://i.ytimg.com/vi/{id}/hqdefault.jpg` (vimeo: link `https://vimeo.com/{id}`, poster dùng nền + tiêu đề) + nút play có `aria-label`; bấm ⇒ Alpine thay bằng iframe `https://www.youtube-nocookie.com/embed/{id}?autoplay=1` / `https://player.vimeo.com/video/{id}?autoplay=1`; không JS ⇒ link vẫn dùng được)
- [X] T040 [P] [US2] Cài `lib/shortcodes/twitter_simple.js` (`<blockquote class="embed-social">` "Post on X" + link `https://twitter.com/{user|i}/status/{id}`) và `lib/shortcodes/instagram_simple.js` (thẻ tĩnh + link `https://www.instagram.com/p/{id}/`), không tải widget
- [X] T041 [P] [US2] Cài `lib/shortcodes/math.js` (KaTeX `renderToString`, `displayMode` cho dạng khối, inline cho `.inline`, đánh dấu `env.needsKatex = true`) và `lib/shortcodes/css.js` (gọi `env.collectCss(inner)`, trả rỗng); trong layout post: nếu bài `math: true` hoặc có `needsKatex` thì link `katex/dist/katex.min.css` (passthrough từ `node_modules/katex/dist` → `/assets/katex/`), in CSS gom được trong `<style>` ở `<head>`; hỗ trợ `customCSS` front matter (link file trong thư mục bài); đăng ký mọi shortcode vào `lib/shortcodes/index.js`
- [X] T042 [US2] Tạo `src/assets/js/main.js` (script thường, không bundler — Constitution V) đăng ký component trong `document.addEventListener('alpine:init', () => Alpine.data(...))`; `base.njk` nạp `/assets/js/main.js` rồi `/assets/js/alpine.min.js`, cả hai `defer` theo thứ tự đó. Component: `themeToggle` (3 trạng thái system/light/dark, lưu `localStorage.theme`, cập nhật class `dark` trên `<html>`), `tocSpy` (IntersectionObserver trên `h2[id],h3[id]`, set `aria-current` cho link TOC), `readingProgress` (scroll passive + rAF, cập nhật `transform: scaleX()` của thanh), `embedFacade`, `disqusLoader` (T047), `backToTop`; tổng JS gzip ≤ 25KB
- [X] T043 [US2] Cấu hình `eleventyImageTransformPlugin` trong `eleventy.config.js` (R6): `formats: ["avif","webp","auto"]`, `widths: [480, 800, 1200, "auto"]`, `urlPath: "/img/"`, `outputDir: "_site/img/"`, `htmlOptions.imgAttributes: {loading: "lazy", decoding: "async", sizes: "(min-width: 768px) 720px, 100vw"}`, `cacheOptions: {directory: ".cache", duration: "1w"}`; **mọi ảnh đều qua eleventy-img (Constitution II)**: GIF động `sharpOptions: {animated: true}` (xuất webp động + gif), SVG `svgShortCircuit: true` (giữ vector, có width/height), ảnh ngoài `http(s)` được tải và xử lý — tải lỗi ⇒ cảnh báo, giữ URL gốc; thiếu file gốc ⇒ build lỗi rõ tên trang
- [X] T044 [US2] Cài `lib/images/featured.js` export `resolveFeatured(post)` → `{ src, url, isExternal }` theo data-model §6; cho T034 pass; đăng ký filter `featured`
- [X] T045 [US2] Cài `lib/filters/toc.js` (`toc(html, {minWords: 400})` → HTML `<ol>` lồng h2–h3 lấy `id` từ anchor; rỗng khi `wordCount ≤ 400` hoặc `toc === false` — F8), `lib/filters/reading-time.js` (200 từ/phút, tối thiểu 1, tách từ theo khoảng trắng sau khi bỏ tag), `lib/filters/date.js` (`readableDate` theo `site.dateFormat` tiếng Anh, `isoDate`), `lib/filters/excerpt.js` (30 từ đầu, không HTML); đăng ký trong `eleventy.config.js`
- [X] T046 [US2] Thêm vào `lib/markdown/index.js` rule rewrite link: `href` khớp `^https?://(www\.)?ngoclb\.com(/.*)?$` ⇒ path tương đối (giữ query/hash) (F13, FR-027)
- [X] T047 [P] [US2] Tạo `src/_includes/partials/disqus.njk` (R9): `<section id="comments" x-data="disqusLoader">` có nút "Show comments"; tải `https://ngoclb.disqus.com/embed.js` khi section vào viewport (IntersectionObserver rootMargin 400px) hoặc bấm nút; `disqus_config` set `this.page.url = site.disqus.threadBaseUrl + page.url`, **không set `this.page.identifier`**; shortname từ `site.disqus.shortname`; `<noscript>` link
- [X] T048 [P] [US2] Tạo `src/_includes/partials/theme-script.njk` (script inline ≤ 500 byte đặt đầu `<head>`: đọc `localStorage.theme` hoặc `matchMedia('(prefers-color-scheme: dark)')`, set class `dark` trước paint, `<meta name="color-scheme" content="light dark">`) và `src/_includes/partials/theme-toggle.njk` (nút 3 trạng thái, `aria-label`, icon SVG inline)
- [X] T049 [P] [US2] Tạo `src/_includes/partials/toc.njk` (mobile: `<details>` "Table of contents" đầu bài, đóng mặc định; ≥1024px: `<nav aria-label="Table of contents">` sticky cột phải với `x-data="tocSpy"`; danh sách `<ol>` có số) và `src/_includes/partials/reading-progress.njk` (thanh cố định đầu trang `role="progressbar"` `aria-valuenow`, `x-data="readingProgress"`)
- [X] T050 [US2] Hoàn thiện `src/_includes/layouts/base.njk`: `theme-script` đầu `<head>`, `<meta viewport>`, CSS `/assets/main.css`, `<script defer src="/assets/js/main.js">` rồi `<script defer src="/assets/js/alpine.min.js">`, skip link "Skip to content", `partials/header.njk` (logo, menu từ `site.menu`, theme toggle; mobile menu Alpine `x-data` mở/đóng, phím Esc) và `partials/footer.njk` (social từ `site.social` với icon SVG + nhãn ẩn, copyright); vùng `{% block head %}` cho trang con
- [X] T051 [US2] Hoàn thiện `src/_includes/layouts/post.njk`: reading-progress; header bài (h1, ngày `readableDate`, `readingTime` phút, tác giả, categories); ảnh đại diện (`featured`, ẩn khi `showFeaturedImage === false`, `eleventy:loading="eager" fetchpriority="high"`); TOC; thân bài trong `prose dark:prose-invert max-w-prose` (code block: cuộn ngang trong khối `overflow-x-auto`, không tràn trang); dòng "Source: <link>" khi có `source`; tags; nút chia sẻ (X, Facebook, LinkedIn, copy link — link thuần, không SDK); nút về đầu trang; Disqus; `lang="{{ lang }}"` trên `<article>`
- [X] T052 [US2] Thêm style trong `src/assets/css/main.css`: theme Prism sáng/tối bằng CSS variables (token đạt tương phản AA trên nền khối code), style `.embed*`, figure/figcaption, bảng cuộn ngang, footnote, khối KaTeX cuộn ngang, `scroll-margin-top` cho heading (không bị header sticky che), `prefers-reduced-motion` tắt animation
- [X] T053 [US2] Đăng ký `@11ty/eleventy-plugin-syntaxhighlight` trong `eleventy.config.js` (code fence ```` ```lang ```` → Prism build-time, `preAttributes: {tabindex: 0}` để cuộn bằng bàn phím)

**Checkpoint**: quickstart §3 dòng 1–5 đạt; `DRAFTS=true npm start` các bài nháp hiển thị đủ 11 shortcode; không còn `{{<` trong `_site`.

---

## Phase 5: User Story 3 - Khám phá bài và portfolio (Priority: P2)

**Goal**: Trang chủ, taxonomy, portfolio, project, series, trước/sau với giao diện hoàn chỉnh.

**Independent Test**: Duyệt `/` → `/page/2/` → `/tags/typescript/` → bài; `/portfolio/` lọc technology → `/project/itviecs-blog/` → `/technologies/ionic-framework/`; `verify` links ✓.

- [X] T054 [P] [US3] Tạo `src/_includes/partials/post-card.njk` (ảnh đại diện tỉ lệ cố định 16:9 qua `featured`, tiêu đề link, ngày, `excerpt`/`summary`, tối đa 3 tag; tham số `eager` cho card đầu tiên) và `src/_includes/partials/project-card.njk` (thumbnail, tên, chips technologies, nút "Live preview" khi có `preview` — `rel="noopener"`)
- [X] T055 [P] [US3] Tạo `src/_includes/partials/pagination.njk` (Prev/Next + số trang, `aria-label="Pagination"`, `aria-current="page"`)
- [X] T056 [US3] Viết lại `src/pages/index.njk`: pagination `collections.posts` size `site.postsPerPage`, permalink `/` cho trang 1 và `/page/{{ pagination.pageNumber + 1 }}/` cho trang sau; khối giới thiệu ngắn (ảnh `site.homepageImage`, `site.description`); lưới post-card 1 cột mobile / 2 cột ≥768px / 3 cột ≥1280px; card đầu `eager`
- [X] T057 [US3] Hoàn thiện `src/pages/taxonomy-list.njk` (lưới term + số bài, tiêu đề "Tags"/"Categories"/"Series"/"Technologies"/"Authors") và `src/pages/taxonomy-term.njk` (tiêu đề term, mô tả từ `content/terms` nếu có, danh sách post-card hoặc project-card theo loại item, trang tác giả `ngoclb` hiển thị hồ sơ từ `src/_data/authorProfiles.js` (không đặt tên `authors` — trùng front matter `authors` của bài))
- [X] T058 [P] [US3] Tạo `src/_data/authorProfiles.js` (không đặt tên `authors` — trùng front matter `authors` của bài): `ngoclb` {name "Ngoc Luong", url "https://luongbaongoc.com", bio từ `content/pages/about.md` đoạn đầu, avatar nếu có trong `content/static/images`}; các tác giả nguồn trong inventory `authors` (codementor, cssauthor, dev.to, freebiesupply, freecodecamp, frontendmasters, luke-duncan, philipwalton, themefisher, zach-saucier) với `name` hiển thị đúng như front matter
- [X] T059 [US3] Hoàn thiện `src/pages/portfolio.njk`: lưới project-card 25 project; bộ lọc technology bằng Alpine (`x-data` lọc theo chip, mặc định "All"; không JS ⇒ hiện tất cả + link tới `/technologies/<slug>/`)
- [X] T060 [US3] Hoàn thiện `src/_includes/layouts/project.njk`: tiêu đề, ngày, ảnh (gallery tất cả `images`), technologies (link term), nút preview, mô tả, link quay lại `/portfolio/`; và `layouts/page.njk` (about: prose + link luongbaongoc.com)
- [X] T061 [US3] Cài `lib/collections/series.js` + filter `seriesPosts(post)` và `prevNext(post)` (theo `collections.posts`); thêm vào `post.njk` khối "In this series" (khi bài có `series`) và điều hướng bài trước/sau
- [X] T062 [US3] Hoàn thiện `src/pages/404.njk`: thông điệp thân thiện, link trang chủ, 5 bài mới nhất, link tag phổ biến; trả qua `/404.html` (Cloudflare Pages tự dùng với mã 404)

**Checkpoint**: Independent Test US3 đạt; `verify` links ✓ sau khi thêm trang.

---

## Phase 6: User Story 4 - Máy tìm kiếm chuyển uy tín sang domain mới (Priority: P2)

**Goal**: Canonical, OG, JSON-LD, sitemap, RSS, robots, cờ lập chỉ mục, header, GA4.

**Independent Test**: Kiểm `<head>` 1 bài, 1 project, trang chủ theo `contracts/url-contract.md` §6; Rich Results Test; `SITE_INDEXING` bật/tắt đổi `robots.txt`, `_headers`, meta robots.

- [X] T063 [P] [US4] Cài `lib/filters/json-ld.js` export `jsonLd(page, data, site)` trả chuỗi JSON (escape `</`) theo url-contract §6: `WebSite` (+ `Person` author) cho `/`; `BlogPosting` {headline, description, datePublished (`rawDate`), dateModified (`lastmod` || `rawDate`), author {Person name url}, image (URL tuyệt đối ảnh OG), mainEntityOfPage, inLanguage = `lang`} + `BreadcrumbList` (Home › category đầu › bài) cho bài; `CreativeWork` + `BreadcrumbList` cho project; `CollectionPage` + `BreadcrumbList` cho list/term
- [X] T064 [US4] Tạo `src/_includes/partials/seo.njk` include trong `base.njk`: `<title>` = `{{ title }} · ngoclb` (trang chủ: `ngoclb — {{ site.description }}`); `meta description` = `description` → `summary` → `excerpt` (cắt ≤ 160 ký tự); `link rel=canonical` = `site.url + page.url`; `meta robots noindex, nofollow` khi `!site.indexing`; OG `og:title|description|url|type(article/website)|locale (en_US / vi_VN theo lang)|site_name|image` + `twitter:card=summary_large_image`; ảnh OG: ảnh đại diện xử lý bằng `Image()` của eleventy-img 1200px `jpeg` (shortcode `ogImage`), mặc định `site.homepageImage`; `link rel=alternate type=application/rss+xml href=/index.xml`; JSON-LD từ T063
- [X] T065 [P] [US4] Tạo `src/feeds/index.xml.njk` (permalink `/index.xml`, RSS 2.0 qua `@11ty/eleventy-plugin-rss` filters, 20 bài mới nhất từ `collections.posts`, link tuyệt đối `site.url`, `<atom:link rel="self">`)
- [X] T066 [P] [US4] Tạo `src/feeds/sitemap.xml.njk` (permalink `/sitemap.xml`; gồm `/`, trang phân trang, bài, project, `/portfolio/`, `/about/`, trang taxonomy; **loại** nháp, `/404.html`, URL redirect; `<lastmod>` từ `lastmod`/`rawDate`)
- [X] T067 [P] [US4] Tạo `src/feeds/robots.txt.njk` (`User-agent: *`, `Allow: /`; dòng `Sitemap: https://blog.ngoclb.com/sitemap.xml` **chỉ khi** `site.indexing`) và `src/_headers.njk` (permalink `/_headers`: `/*` các header bảo mật theo url-contract §5 + `X-Robots-Tag: noindex` khi `!site.indexing`; `/img/*`, `/assets/*` cache `public, max-age=31536000, immutable`)
- [X] T068 [US4] Tạo `src/_includes/partials/analytics.njk` include cuối `<head>`: chỉ khi `site.ga4Id` — `<script async src="https://www.googletagmanager.com/gtag/js?id={{ site.ga4Id }}"></script>` + inline config `gtag('config', id)`; không có ⇒ không in gì (FR-028)
- [X] T069 [US4] Mở rộng `scripts/verify.mjs` thêm kiểm SEO: mỗi HTML (trừ 404) có đúng 1 `rel=canonical` bắt đầu `https://blog.ngoclb.com/`, có `meta description` không rỗng, có `og:title`; mỗi trang bài có JSON-LD parse được với `@type` `BlogPosting`; `sitemap.xml` không chứa URL nằm trong `_redirects` hoặc không tồn tại

**Checkpoint**: Independent Test US4 đạt; build với `SITE_INDEXING` trống ⇒ có `X-Robots-Tag: noindex`; với `SITE_INDEXING=true` ⇒ không có.

---

## Phase 7: User Story 5 - Tác giả viết bài mới dễ dàng (Priority: P3)

**Goal**: Viết bài Markdown như cũ, build kiểm schema, hướng dẫn rõ.

**Independent Test**: Tạo bài mẫu file đơn + bundle có ảnh lớn ⇒ xuất hiện đúng permalink, trang chủ, tag, sitemap, RSS; `draft: true` ⇒ không xuất bản; xoá bài mẫu sau khi kiểm.

- [X] T070 [US5] Cài `lib/validate-front-matter.js` và gọi trong `content/posts/posts.11tydata.js`/`projects.11tydata.js` (`eleventyComputed` hoặc `eleventy.before` duyệt file) theo `contracts/content-schema.md` §2: `title` chuỗi bắt buộc; `date` bắt buộc, ISO hợp lệ; `draft`, `toc`, `math`, `showFeaturedImage` boolean nếu có; `categories|tags|series|authors|aliases|images|technologies` là mảng chuỗi nếu có; `lang ∈ {en, vi}`; `description` ≤ 160 ký tự (cảnh báo); vi phạm ⇒ throw `"<file>: <field> <lỗi>"`
- [X] T071 [US5] Thêm test `test/new-post.test.js`: bài không có `slug` ⇒ permalink từ `hugoUrlize(title)`; `date: 2026-12-31T23:30:00+07:00` ⇒ `/2026/12/…` (rawDate từ front matter thô); `date` chỉ có ngày ⇒ đúng tháng — dùng hàm đọc rawDate tách ra `lib/url/raw-date.js` (refactor từ T018 nếu cần)
- [X] T072 [P] [US5] Viết `README.md`: giới thiệu, yêu cầu (Node 24), lệnh (`npm start`, `npm run build`, `npm test`, `DRAFTS=true npm start`), **cách viết bài mới** (vị trí file, front matter mẫu, ảnh, shortcode — dẫn `specs/001-hugo-to-eleventy/contracts/content-schema.md`), biến môi trường, deploy Cloudflare Pages
- [X] T073 [US5] Kiểm end-to-end US5 theo Independent Test (tạo `content/posts/zz-sample.md` và `content/posts/zz-sample-bundle/index.md` + ảnh > 1MB, build, kiểm, rồi xoá) — ghi kết quả vào checklist PR

**Checkpoint**: Thêm bài mới không cần sửa code; SC-009.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T074 Mở rộng `scripts/verify.mjs` hai kiểm tra cuối (R13): **content** — không có `{{<` hoặc `{{%` trong `_site/**/*.html` ngoài phần tử `<code>`/`<pre>`; số trang bài công khai = số mục `kind: post` trong inventory (30) và project = 25; không `<img>` thiếu `alt` (cảnh báo) hoặc thiếu `width`/`height` (lỗi, trừ SVG); **budget** — tổng file `_site` < 20.000, file nào ≥ 25 MiB ⇒ lỗi; in tổng số file và dung lượng
- [X] T075 [P] Audit a11y: chạy `npx @axe-core/cli` (hoặc Lighthouse a11y) trên `/`, 1 bài dài, `/portfolio/`, 1 trang tag, 404 — sáng và tối; sửa lỗi tương phản/label/landmark trong các file `src/_includes/**` liên quan
- [X] T076 [P] Đo Lighthouse mobile (trang chủ, `/2017/12/css-timeline-examples-from-codepen/`, 1 bài nhiều ảnh, 1 bài ngắn) trên `npx wrangler pages dev _site`: Performance/A11y/Best Practices/SEO ≥ 90, LCP < 2.5s, CLS < 0.1 (SC-004); đo tổng byte ảnh 1 bài so với bản live cũ ≥ 40% giảm (SC-005); ghi số liệu vào `specs/001-hugo-to-eleventy/checklists/release.md`
- [X] T077 Kiểm thủ công 30 bài + 25 project so với bản live `ngoclb.com` (không mất khối code/ảnh/nhúng/bảng — SC-002) và mọi trang ở 320px + 1440px × sáng/tối không tràn ngang (SC-010); tạo `specs/001-hugo-to-eleventy/checklists/release.md` với 1 dòng checkbox mỗi bài/project + kết quả
- [X] T078 Hoàn thiện `checklists/release.md` mục vận hành theo quickstart §4–5: tạo Pages project (build `npm run build`, output `_site`, env `NODE_VERSION=24`, `GA4_ID`), gắn `blog.ngoclb.com`, thêm Disqus Trusted Domain, diff sitemap live `https://ngoclb.com/sitemap.xml` với `legacy/url-inventory.json`, `check:live` trên blog, Rich Results Test 3 bài, bình luận cũ hiện (SC-006, SC-008); mở 1 PR thử ⇒ có preview URL `*.pages.dev` và header `X-Robots-Tag: noindex` (FR-022); tạo Pages project `ngoclb-legacy` (root `legacy-domain`, build `node build.mjs`) và thử trên `*.pages.dev` của nó; bước chuyển domain (`SITE_INDEXING=true` + gắn `ngoclb.com`/`www.ngoclb.com` vào `ngoclb-legacy` + `check:live --origin https://ngoclb.com --expect-host blog.ngoclb.com` + Search Console Change of Address) và rollback — các bước ngoài repo do chủ site thực hiện
- [X] T079 Chạy toàn bộ `npm test && npm run build` sạch từ `rm -rf _site .cache`, ghi thời gian build (rủi ro build ảnh > 5 phút — plan §Rủi ro) vào `checklists/release.md`

---

## Dependencies & Execution Order

### Phase

- **Setup (P1)** → **Foundational (P2)** → chặn mọi story.
- **US1** (Phase 3) phụ thuộc Foundational. Là MVP.
- **US2** (Phase 4) phụ thuộc Foundational; dùng layout tối thiểu của T024 (có thể làm song song US1 nếu T024 xong trước).
- **US3** (Phase 5) phụ thuộc T024, T025, T027, T028 (US1) — nâng cấp trang đã có; dùng `featured` (T044) cho card.
- **US4** (Phase 6) phụ thuộc T050 (base layout) và T044 (ảnh OG); độc lập US3.
- **US5** (Phase 7) phụ thuộc Foundational + T018/T019.
- **Polish** sau khi các story cần thiết xong.

### Trong từng phase

- Test (T008–T009, T022–T023, T033–T034) viết trước, FAIL trước khi cài.
- `lib/*` trước template dùng nó; `verify.mjs` mở rộng dần: T030 → T069 → T074.
- T014 → T015 → T016 → T017 tuần tự (migrate cần inventory).
- T032 cần T013 (`parseLegacy`) và T026/T028 (`_site/_redirects`).

### Song song

- Setup: T002, T003, T005, T006 cùng lúc sau T001.
- Foundational: T008 ∥ T009; T010 ∥ T011 ∥ T012 ∥ T013; T018 ∥ T019 sau T017.
- US1: T022 ∥ T023 ∥ T024 ∥ T031.
- US2: T033 ∥ T034; sau T035 thì T036–T041 song song (mỗi shortcode 1 file); T047 ∥ T048 ∥ T049.
- US3: T054 ∥ T055 ∥ T058.
- US4: T063 ∥ T065 ∥ T066 ∥ T067.
- Polish: T075 ∥ T076.

## Parallel Example: User Story 2

```text
# Sau T035 (parser + registry):
Task: "T036 codepen shortcode in lib/shortcodes/codepen.js"
Task: "T037 iframe + raw-html in lib/shortcodes/iframe.js, lib/shortcodes/raw-html.js"
Task: "T038 figure + highlight in lib/shortcodes/figure.js, lib/shortcodes/highlight.js"
Task: "T039 youtube + vimeo facade in lib/shortcodes/youtube.js, lib/shortcodes/vimeo_simple.js"
Task: "T040 twitter/instagram static in lib/shortcodes/twitter_simple.js, lib/shortcodes/instagram_simple.js"
Task: "T041 math + css in lib/shortcodes/math.js, lib/shortcodes/css.js"
```

## Implementation Strategy

### MVP (US1)

1. Phase 1 + Phase 2 (nội dung đã migrate, URL đúng).
2. Phase 3 (US1): mọi URL cũ 200/301, `verify` chặn build.
3. **Dừng & kiểm**: `npm run build` + `wrangler pages dev` + `check:live` local. Chưa gắn domain thật tới khi có cờ noindex (T067).

### Tăng dần

1. US2 → trang bài hoàn chỉnh (cùng P1, nên làm ngay sau MVP).
2. US3 → khám phá/portfolio.
3. US4 → SEO + cờ noindex ⇒ **có thể deploy chạy thử trên `blog.ngoclb.com`** (FR-030 bước 1).
4. US5 → viết bài mới.
5. Polish → đủ điều kiện chuyển domain (FR-030 bước 2, quickstart §5).

## Notes

- Không commit `_site/`, `.cache/`; commit `content/` và `legacy/url-inventory.json` (đóng băng).
- `../src` chỉ đọc — sau T017 kiểm `git -C ../src status --porcelain` rỗng.
- Commit sau mỗi task hoặc nhóm task logic.

## Phase 9: Convergence

- [X] T080 Escape HTML thô viết trong nguồn Markdown để không thành thẻ thật: trong `lib/markdown/index.js` đánh dấu token do `lib/markdown/hugo-shortcodes.js` sinh (`token.meta = { shortcode: true }` cho `html_block`/`html_inline`), rồi override renderer `html_block`/`html_inline`: token có `meta.shortcode` hoặc là comment `<!-- … -->` ⇒ in nguyên văn, còn lại ⇒ `escapeHtml(content)`; thêm test `test/markdown-raw-html.test.js` (`"|via multiple <script> tags|"` ra `&lt;script&gt;`, `{{< raw-html >}}<div>x</div>{{< /raw-html >}}` vẫn ra `<div>x</div>`, `<!--more-->` không bị escape); build lại và xác nhận `/2024/02/console-delight/` có đủ bảng, 9 ảnh `<picture>` và Disqus sau đoạn bảng per US2/AC3, FR-001, SC-002 (contradicts)
- [X] T081 Làm `scripts/verify.mjs` bắt lỗi kiểu T080: (a) trong `<article>` của mỗi trang, mọi phần tử raw-text (`script`, `style`, `textarea`, `title`, `template`, `xmp`, `plaintext`) không thuộc whitelist (JSON-LD, Disqus, `<style>` do `css`/`customCSS` gom vào `<head>`) ⇒ lỗi `content`; (b) với mỗi bài, số ảnh Markdown `![…](…)` không phải SVG/URL ngoài trong file nguồn ≤ số `<picture>`/`<img width height>` trong `<article>`, thiếu ⇒ lỗi; bỏ cách xoá `<script>…</script>` bằng regex trước khi quét `<img>`; giữ `failOnError: false` của image plugin nhưng nâng thành lỗi build khi `verify` thấy `<img>` nội bộ thiếu `width`/`height` per FR-023, SC-003, Constitution II (partial)
- [X] T082 Bảo đảm mọi URL cũ qua domain cũ chỉ 1 bước trong `legacy-domain/lib/resolve.js`: (a) path không có phần mở rộng file và không kết thúc bằng `/` ⇒ thêm `/` trước khi tạo `location` (tránh 308 của Pages); (b) xử lý rule feed placeholder `/:section/index.xml`, `/:tax/:term/index.xml` ⇒ 301 thẳng `https://blog.ngoclb.com/index.xml`; (c) `/page/1` ⇒ `/`; `legacy-domain/build.mjs` đưa các rule có placeholder 301 nội bộ vào `_rules.js` (đang bị bỏ vì regex `[*:]`); thêm ca vào `test/legacy-domain.test.js` (`/2016/11/flexbox-cheat-sheet` ⇒ `…/flexbox-cheat-sheet/`, `/tags/css/index.xml` ⇒ `…/index.xml`, `/ads.txt` giữ nguyên) per Constitution IV, FR-020, url-contract §4 (partial)
- [X] T083 Render công thức toán dạng `$$…$$` (khối) và `\(…\)` / `$…$` (inline, chỉ khi có dấu cách hợp lệ) bằng KaTeX lúc build khi front matter `math: true` (markdown-it rule trong `lib/markdown/index.js` hoặc `lib/shortcodes/math.js` dùng chung `renderToString`), không đụng code block; kiểm bằng `DRAFTS=true` bài `/2019/03/math-typesetting/` không còn `$$` thô per FR-007, research R5 (partial)
- [X] T084 Hỗ trợ `<!--more-->` như Hugo trong `lib/filters/excerpt.js` và `lib/filters/meta.js`: khi bài không có `summary`/`description`, tóm tắt = phần trước `<!--more-->` (bỏ tag, cắt 160 ký tự cho meta); thêm test vào `test/seo.test.js` per FR-001, data-model §1 (partial)
- [X] T085 Trong `lib/redirects.js` sinh thêm biến thể không có `/` cuối cho nhóm section (`/posts`, `/articles`, `/blog`, `/showcase`, `/showcases`, `/docs`, `/projects`, `/project`, `/post`) giống nhóm alias; cập nhật `test/redirects.test.js` per FR-004, url-contract §3 (partial)
- [X] T086 Sau T080–T085: chạy lại Lighthouse mobile 4 trang trong `specs/001-hugo-to-eleventy/checklists/release.md` §2 trên `npx wrangler pages dev _site` (build `SITE_INDEXING=true` để đo SEO), cập nhật bảng số liệu, bỏ ghi chú "đo trước khi sửa", sửa nhãn `FR-022` → `FR-030` ở chú thích SEO, và đánh dấu lại dòng console-delight ở §3 sau khi T080 xong per SC-004, SC-002 (partial)
