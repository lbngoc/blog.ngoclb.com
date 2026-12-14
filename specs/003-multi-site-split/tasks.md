# Tasks: Tách blog thành 3 site (blog / work / about) cùng một codebase, đổi thương hiệu

**Input**: Design documents from `specs/003-multi-site-split/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R15), data-model.md, contracts/ (url, deploy, ui), quickstart.md

**Tests**: spec không yêu cầu TDD, nhưng repo có bộ `node --test` (`test/*.test.js`) và `scripts/verify.mjs` chặn build —
mỗi task đổi hành vi phải cập nhật test hiện có liên quan; các task test riêng bên dưới là phần kiểm bắt buộc của dự án.

**Organization**: theo user story (spec.md). US1–US3 (P1) → US4, US5 (P2) → US6 (P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: chạy song song được (khác file, không phụ thuộc task chưa xong)
- **[Story]**: US1…US6 theo spec.md

## Path Conventions

Single project ở gốc repo (worktree `blog-wt-feat-003-multi-site-split`): `lib/`, `src/`, `content/`, `scripts/`, `test/`,
`legacy-domain/`. Output `_site/<site>/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: dependency, font, khung lệnh npm

- [X] T001 Sửa `.specify/memory/constitution.md` theo research R15 **trước mọi task code** (sửa sau /speckit-analyze D1 — task redirect/canonical không được chạy khi constitution 1.0.0 còn hiệu lực): nguyên tắc I (redirect một bước tới đích cuối trên blog/work/about, bài giữ path), IV (canonical theo domain từng site; structured data theo loại trang gồm `CreativeWork`, `CollectionPage`, `ProfilePage`/`Person`; sitemap mỗi site; RSS chỉ blog), Ràng buộc kỹ thuật (một repo, nhiều site chọn bằng `SITE`); ghi lý do; Version 1.1.0, Last Amended 2026-12-11
- [X] T002 Thêm `pdfkit` vào `devDependencies` trong `package.json` (`npm install -D pdfkit`), cập nhật `package-lock.json`
- [X] T003 [P] Thêm font TTF giấy phép OFL có dấu tiếng Việt (Be Vietnam Pro Regular + SemiBold, hoặc Noto Sans) vào `assets/fonts/` kèm file `assets/fonts/OFL.txt` (research R12); thêm `assets/**` vào ignores trong `eleventy.config.js`
- [X] T004 Viết lại `scripts` trong `package.json` theo deploy-contract §1: `build:blog|work|about` (`SITE=<s> eleventy && tailwindcss -i src/assets/css/main.css -o _site/<s>/assets/main.css --minify && node scripts/fingerprint-assets.mjs _site/<s>`), `verify:blog|work|about` (`node scripts/verify.mjs --site <s>`), `build` (3 build rồi 3 verify), `dev:blog|work|about` (`SITE=<s>` + eleventy --serve + tailwind --watch ra `_site/<s>`), `start` = `dev:blog`, `preview:blog|work|about` (`wrangler pages dev _site/<s>`); giữ nguyên các script khác

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: build được blog theo `SITE` với kết quả tương đương trước tách. ⚠️ Chặn mọi user story.

- [X] T005 Tạo `src/_data/sites.js` theo data-model §Site (constitution III — dữ liệu site ở `_data/`; export default = registry để Eleventy nạp thành global `sites`, kèm named export): registry `blog|work|about` với `key`, `origin` (`https://blog.ngoclb.com`, `https://work.ngoclb.com`, `https://about.ngoclb.com`, không `/` cuối), `name` (`Blog`/`Work`/`About`), `description` (tạm giữ mô tả hiện tại, US5 thay), `feed` (chỉ blog `true`), `comments` (blog, work `true`; about `false`), `outDir` `_site/<key>`, `templates` `src/sites/<key>/`, `content` (blog: `content/posts`, `content/terms`, `content/pages`; work: `content/projects`; about: `content/about`), `taxonomies` (blog: `categories, tags, series, authors`; work: `technologies`; about: `[]`); export `SITES`, `resolveSite(value)` ném `Error("SITE phải là một trong blog|work|about")` khi thiếu/sai, `currentSite()` đọc `process.env.SITE`
- [X] T006 [P] Viết `test/sites.test.js`: `resolveSite` hợp lệ cho 3 key, ném lỗi với `undefined`, `""`, `"hub"`; origin không có `/` cuối; chỉ blog có `feed`
- [X] T007 Viết lại `src/_data/site.js`: lấy site hiện tại từ `currentSite()` (`src/_data/sites.js`); giữ các field cũ cho template (`url` = origin site hiện tại, `title` "ngoclb", `description`, `author`, `lang`, `social`, `comments`, `share`, `ga4Id`, `indexing`, `drafts`, `postsPerPage`, `commentsEnabled` — `commentsEnabled` thêm điều kiện `site.comments` của registry), thêm `key`, `name`, `feed`, `sites` (cả registry, để link chéo); `menu` tạm giữ, US4 thay
- [X] T008 Di chuyển template: `src/pages/404.njk` → `src/shared/404.njk`; `src/feeds/robots.txt.njk`, `src/feeds/sitemap.xml.njk` → `src/shared/`; `src/_redirects.njk`, `src/_headers.njk` → `src/shared/`; `src/pages/index.njk`, `taxonomy-list.njk`, `taxonomy-term.njk` → `src/sites/blog/`; `src/feeds/index.xml.njk` → `src/sites/blog/index.xml.njk`; `src/pages/portfolio.njk` → `src/sites/work/index.njk` (giữ nguyên nội dung, US1 sửa); tạo `src/sites/about/` rỗng (`.gitkeep`); xoá thư mục `src/pages`, `src/feeds` rỗng (dùng `git mv`)
- [X] T009 Sửa `eleventy.config.js`: `const SITE = currentSite()` ở đầu (lỗi ⇒ dừng); `ignores` thêm `src/sites/<site khác>/**`, `assets/**`, và content không thuộc site theo registry (`content/posts/**`, `content/terms/**`, `content/pages/**` khi không phải blog; `content/about/**` khi không phải about; `content/projects/**` KHÔNG ignore ở blog/about vì cần dữ liệu — permalink do US1 xử lý); `dir.output` = `_site/<SITE>`; image transform `outputDir` = `_site/<SITE>/img/`; passthrough `content/images` cho blog và work; about chỉ copy `content/static` (favicon, manifest…) — ảnh chân dung thêm ở T035
- [X] T010 [P] Tham số hoá thư mục output: `lib/images/og.js` (`outputDir` từ `src/_data/sites.js` theo `SITE`, URL ảnh tuyệt đối theo `site.url`), `lib/bundle-assets.js` (không đổi logic, chỉ chạy khi blog), `scripts/fingerprint-assets.mjs` (bắt buộc đối số thư mục, không còn mặc định `_site`)
- [X] T011 Sửa `src/shared/sitemap.xml.njk`: chỉ liệt kê trang của site hiện tại — blog: `/`, `/page/N/`, taxonomy + term của blog, bài; bỏ `/portfolio/`, `/about/`, project; khối work/about thêm ở US1/US2 (dùng `{% if site.key == "…" %}`)
- [X] T012 [P] Sửa `src/_includes/partials/seo.njk`: thẻ `<link rel="alternate" type="application/rss+xml">` chỉ khi `site.feed`; canonical/`og:url` giữ `site.url + page.url` (giờ là origin site hiện tại)
- [X] T013 [P] Sửa `src/_includes/partials/footer.njk`: icon RSS chỉ hiện khi `site.feed` (link tuyệt đối `https://blog.ngoclb.com/index.xml` không cần vì chỉ blog có)
- [X] T014 [P] Sửa `src/shared/404.njk` theo `site.key` (ui-contract §8): blog giữ bài mới + tag; work 5 project mới nhất + link `/technologies/`; about chỉ link sang blog/work; mọi site dùng layout chung, không danh sách rỗng
- [X] T015 Sửa `scripts/verify.mjs` nhận `--site <s>` (bắt buộc): `SITE_DIR` = `_site/<s>`, `SITE_URL` = origin trong `src/_data/sites.js`; nhóm inventory + content (đếm bài) chỉ chạy khi `blog`; mọi nhóm khác chạy cho mọi site; thêm kiểm "feed": `index.xml` tồn tại ⇔ `site.feed`; cảnh báo summary trùng của spec 005 (`findSummaryOverlaps`, đọc `content/projects`) chỉ chạy khi `--site work`; giữ nguyên các kiểm hiện có
- [X] T016 Cập nhật test đang tham chiếu đường dẫn cũ (`src/pages/…`, `src/feeds/…`, `_site/…`) trong `test/*.test.js` (vd `test/site.test.js`, `test/sidebar.test.js`, `test/seo.test.js`, `test/portfolio.test.js`) sang đường dẫn mới; chạy `npm test` xanh
- [X] T017 Kiểm mốc Foundation: build `main` (vào thư mục tạm) và nhánh này, so `<article>…</article>` của 5 bài (gồm 1 bài bundle, 1 bài có KaTeX/code) — phải giống hệt (US3 kịch bản 1); `npm run build:blog && npm run verify:blog` — lỗi chỉ được phép ở nhóm liên quan portfolio/project/about (sẽ xử lý US1/US2); ghi tạm danh sách lỗi đó vào ghi chú PR, không sửa verify cho qua

**Checkpoint**: `SITE` chọn site; blog build vào `_site/blog`; `SITE=` trống ⇒ build dừng.

---

## Phase 3: User Story 1 — Portfolio sống ở work.ngoclb.com (Priority: P1) 🎯 MVP

**Goal**: work có timeline, trang project `/<slug>/`, `/technologies/…`; blog không còn route portfolio; mọi URL cũ blog 301 một bước sang work; giữ thread giscus.

**Independent Test**: `npm run build:work && npm run verify:work`, `npm run build:blog && npm run verify:blog`; quickstart §2, §3 (phần work).

- [X] T018 [US1] Sửa `content/projects/projects.11tydata.js`: computed `permalink` = `SITE === "work"` ? `/<slug>/` : `false` (slug: `data.slug || hugoUrlize(data.title)`), thêm computed `legacyPath` = `/project/<slug>/`, `workUrl` = `https://work.ngoclb.com/<slug>/`, `commentTerm` = `legacyPath` (data-model §Project); sửa `lib/url/permalink.js` `projectPermalink` thành hàm theo site (trả `/<slug>/`) và thêm `legacyProjectPath(slug)` trả `/project/<slug>/` (dùng cho `legacyPath`, moves)
- [X] T019 [US1] Sửa `lib/collections/projects.js`: không lọc bỏ item `permalink: false` nữa (blog/about vẫn có dữ liệu project); sort theo `date` giảm dần như cũ; mọi template dùng `project.url` trên work và `project.data.workUrl` ở site khác
- [X] T020 [P] [US1] Sửa `lib/validate-front-matter.js`: khi `SITE=work`, slug project ∈ {`technologies`, `404`, `img`, `images`, `assets`, `sitemap.xml`, `robots.txt`, `_redirects`, `_headers`, `cv.pdf`} ⇒ ném lỗi nêu file + slug (FR-010); thêm test trong `test/portfolio.test.js`
- [X] T021 [US1] Sửa `lib/collections/taxonomies.js` `buildTaxonomies`: nhận danh sách taxonomy của site (từ `src/_data/sites.js`); blog không còn `technologies`, work chỉ `technologies` (từ project); sửa chỗ gọi trong `eleventy.config.js` (collections `taxonomies`, `terms`, `popularPosts` dùng danh sách theo site); cập nhật `test/taxonomies.test.js`
- [X] T022 [US1] Sửa `src/sites/blog/taxonomy-term.njk`: bỏ nhánh `project-card` (chỉ `post-card`); description mặc định "Posts filed under {name} ({taxonomy}) on ngoclb."; `src/sites/blog/taxonomy-list.njk` không còn technologies (tự theo collection)
- [X] T023 [US1] Sửa `src/sites/work/index.njk` (từ portfolio, đã có bộ lọc spec 005): chỉ đổi `permalink: /`, `title: Work`, H1 "Work", description "Selected projects by Ngoc Luong — web, WordPress and mobile apps. Filter by technology."; giữ nguyên bộ lọc gọn (top 8, "+N more" → `/technologies/`), `?tech=` + lịch sử (`portfolioFilter`), script inline chống nháy, thanh năm, card, hộp thoại (ui-contract §5); kiểm `/?tech=php` mở sẵn bộ lọc
- [X] T024 [P] [US1] Tạo `src/sites/work/technologies.njk` (`permalink: /technologies/`, danh sách technology kèm số project, CollectionPage) và `src/sites/work/technology.njk` (pagination `collections.terms` size 1, `permalink: "{{ term.url }}"`, card `partials/project-card.njk`, dùng `layouts/base.njk` không sidebar blog)
- [X] T025 [P] [US1] Sửa `src/_includes/layouts/project.njk`: link quay lại "← All work" → `/`; `src/assets/js/main.js` `projectDialog`: đóng hộp thoại ⇒ `history` về `/` (thay vì `/portfolio/`), cập nhật comment `/portfolio/` → work `/`; đổi URL mẫu `https://blog.ngoclb.com/portfolio/…` trong `test/main-js.test.js` (test `portfolioFilter`, `projectDialog`) sang `https://work.ngoclb.com/…` (path `/`, `/?tech=php`), giữ nguyên kỳ vọng hành vi
- [X] T026 [US1] Sửa `lib/filters/json-ld.js`: `kindOf` — `page.url === "/"` trên work ⇒ `collection` kèm `ItemList` project (thay điều kiện `/portfolio/`); trang project dùng breadcrumb `Work` (`/`) → title; `technologies` list/term ⇒ `CollectionPage`; cập nhật `test/seo.test.js`
- [X] T027 [US1] Sửa `src/_includes/partials/comments.njk`: `data-term="{{ commentTerm or page.url }}"`, `data-origins="{{ site.url }}"`; thêm `"https://work.ngoclb.com"` vào `origins` trong `giscus.json` (research R9); thêm test so `data-term` của 25 trang project trên work với `/project/<slug>/` của `legacy/url-inventory.json`
- [X] T028 [US1] Tạo `lib/sites/moves.js` theo data-model §Move rule: `buildMoves({ projects, technologies })` trả `{ from, to, kind }[]` — `/portfolio/`, `/project/`, `/projects/` → `https://work.ngoclb.com/`; `/project/<slug>/` → `https://work.ngoclb.com/<slug>/` (25); alias project (resolve tương đối từ `legacyPath`: `/project/tilray-ca-landing-page/` → `…/tilray-ca/`, `/project/tittles-for-parents-landing-page/` → `…/tittles-for-parents/`, `/project/wp-please-wait/` → `…/wp-pleasewait/`); `/technologies/` → `…/technologies/`; `/technologies/<term>/` mỗi term → `…/technologies/<term>/` (url-contract §4); bất biến: `from` duy nhất, `to` không là `from` khác
- [X] T029 [US1] Sửa `lib/redirects.js` + `lib/redirects-build.js`: thêm nhóm `moves` sau legacy, trước alias (sinh biến thể có/không `/` cuối, status 301); `SECTIONS` bỏ `/projects/`, `/project/`; `collectAliases` bỏ project (alias project đã ở moves) — alias trùng `from` với moves bị bỏ; `pageUrls` không còn `/portfolio/`; chỉ blog sinh moves (work/about: `_redirects` chỉ rule nội bộ — hiện rỗng); cập nhật `test/redirects.test.js` (có rule `/project/auto-rater/ https://work.ngoclb.com/auto-rater/ 301`, không chain, đích tuyệt đối; Cloudflare Pages giữ query khi đích không có query — cần cho `/portfolio/?tech=`)
- [X] T030 [US1] Sửa `scripts/verify.mjs` cho work/blog: (a) blog — mục inventory có path ∈ moves ⇒ mong rule 301 tới đúng đích tuyệt đối thay cho 200; đếm project trên blog = 0; link nội bộ (`href`) tới path ∈ moves ⇒ lỗi (FR-015); (b) work — đủ 25 trang `/<slug>/` (so với `content/projects`), `/technologies/` có, JSON-LD `CreativeWork` trên trang project; (c) sitemap work chỉ URL work
- [X] T031 [US1] Bổ sung khối work trong `src/shared/sitemap.xml.njk`: `/`, `/technologies/`, mỗi term technology, mỗi project (`lastmod` = date)
- [X] T032 [US1] Kiểm: `npm test`, `npm run build:work && npm run verify:work`, `npm run build:blog && npm run verify:blog` xanh; quickstart §2 (hộp thoại `/<slug>/` ↔ `/`, lọc) trên `npm run preview:work` (kiểm tay preview dồn sang T070)

**Checkpoint**: work dùng được độc lập; blog 301 mọi URL portfolio/project/technologies sang work.

---

## Phase 4: User Story 2 — Trang giới thiệu ở about.ngoclb.com (Priority: P1)

**Goal**: about một trang hồ sơ đầy đủ khối + CV PDF + JSON-LD ProfilePage; `/about/`, `/contact/` của blog 301 sang about.

**Independent Test**: `npm run build:about && npm run verify:about`; quickstart §4; blog `/about/` → 301 about.

- [X] T033 [US2] Tạo `src/_data/profile.js` theo data-model §Profile: `name` "Ngoc Luong", `brand` "ngoclb", `role` "Fullstack Developer", `tagline` "Developer. Mostly vibe-coding at home these days.", `avatar` (ảnh có sẵn trong `content/images/`, nếu không có thì `TODO(owner)`), `location` "Ho Chi Minh City, Vietnam", `email` "hi@ngoclb.com", `social` (GitHub, LinkedIn, Stack Overflow từ `site.social`), `now` (đoạn ngắn: hiện chủ yếu code ở nhà cùng Claude Code Max), `skills` (nhóm lại danh sách kỹ năng của CV cũ: Frontend, Backend, Mobile, Data, DevOps & tools — chỉ mục có trong nguồn), `experience` (2016–? Mobile Developer, CarMD.com Corp. — `end` để trống + `TODO(owner)`; 2014–2016 Web & Mobile Developer, LARION Computing; 2013–2014 Junior Developer, TMA Solutions; `projects` = slug project có thật trên work khi khớp, vd `auto-rater`), `education` (2008–2013 University of Da Lat, Bachelor in Software Engineering), `uses` (rỗng + `TODO(owner)`), `cvFile` "/cv.pdf". Không bịa sự kiện; không chữ "freelancer" (research R11, data-model)
- [X] T034 [P] [US2] Chuyển `content/pages/about.md` → `content/about/index.md` (`git mv`): viết lại phần giới thiệu bằng tiếng Anh theo role/tagline mới (bỏ "freelancer", bỏ link `luongbaongoc.com`, bỏ câu "browse all my completed projects" kiểu path cũ — dùng link `https://work.ngoclb.com/`), front matter `title: About`, `description`, `permalink: /`, `layout: layouts/profile.njk`, bỏ `aliases` (redirect `/contact/` ở moves); không tạo file `.11tydata.js` cho `content/about/` (front matter đủ)
- [X] T035 [US2] Tạo `src/_includes/layouts/profile.njk` (kế thừa `base.njk`, một cột `max-w-3xl`, mobile-first, dark mode) với các khối `data-section` theo ui-contract §6: `intro` (ảnh, H1 tên, role, tagline, nội dung `content/about/index.md`, nút "Download CV (PDF)" → `/cv.pdf`), `now`, `skills` (chip), `experience` (mốc dọc, link project → `workUrl` ↗), `uses`, `contact` (email + social + "Read the blog" / "See my work"); khối `now/skills/experience/uses` ẩn khi rỗng; `@media print` gọn trong `src/assets/css/main.css`; thêm passthrough ảnh chân dung (`profile.avatar`) cho about trong `eleventy.config.js` (ảnh vẫn qua image transform khi render)
- [X] T036 [US2] Sửa `lib/filters/json-ld.js`: node Person dùng chung `{"@type":"Person","@id":"https://about.ngoclb.com/#person", name, jobTitle: role, url: "https://about.ngoclb.com/", image, sameAs: social urls}` (thay `url: https://luongbaongoc.com`); trang about (`content/about/`) ⇒ `ProfilePage` với `mainEntity` = Person đầy đủ (`description` = tagline, `knowsAbout` từ skills, `alumniOf` từ education); cập nhật `test/seo.test.js`
- [X] T037 [US2] Tạo `lib/cv/build-cv.js`: `buildCv(profile, introText, { fontDir })` → Buffer PDF bằng `pdfkit`, font từ `assets/fonts/` (T003), bố cục A4: tên, role, tagline, liên hệ, giới thiệu, kinh nghiệm, kỹ năng, học vấn (bỏ mục rỗng); metadata `Title` "Ngoc Luong — CV"
- [X] T038 [US2] Tạo `src/sites/about/cv.pdf.11ty.js` (`permalink: /cv.pdf`, `eleventyExcludeFromCollections`, render gọi `buildCv` với `profile` + văn bản `content/about/index.md`); thêm vào `src/shared/_headers.njk` khối `/cv.pdf` `Content-Disposition: inline; filename="NgocLuong-CV.pdf"` khi `site.key == "about"`
- [X] T039 [P] [US2] Viết `test/cv.test.js`: `buildCv` trả Buffer bắt đầu `%PDF`, chứa tên và role (đọc text không nén — đặt `compress: false` khi test), bỏ khối rỗng không lỗi
- [X] T040 [US2] Sửa `src/_data/authorProfiles.js`: `ngoclb` lấy `name` từ profile, `url` "https://about.ngoclb.com/", `bio` = tagline + role (không đọc `content/pages/about.md` nữa); cập nhật test liên quan
- [X] T041 [US2] Mở rộng `lib/sites/moves.js` (T028): `/about/`, `/contact/` → `https://about.ngoclb.com/` (kind `page`, `page-alias`); `lib/redirects-build.js` bỏ about khỏi pages/alias blog; khối about trong `src/shared/sitemap.xml.njk` (chỉ `/`); cập nhật `test/redirects.test.js`
- [X] T042 [US2] Sửa `scripts/verify.mjs` cho about: JSON-LD có `ProfilePage` với `mainEntity` `Person`; đủ `data-section` `intro`, `contact` (+ các khối có dữ liệu); `/cv.pdf` tồn tại, bắt đầu `%PDF`, có link tới nó; sitemap chỉ `/`
- [X] T043 [US2] Kiểm: `npm test`, `npm run build:about && npm run verify:about`, `npm run build:blog && npm run verify:blog`; mở `/cv.pdf` xem nội dung khớp trang (quickstart §4)

**Checkpoint**: about dùng được độc lập; `/about/`, `/contact/` của blog 301 một bước sang about.

---

## Phase 5: User Story 3 — Build & deploy 3 site, domain cũ trỏ thẳng đích cuối (Priority: P1)

**Goal**: verify kiểm chéo giữa 3 site; `ngoclb.com` redirect một bước tới blog/work/about; `luongbaongoc.com` → about / `apps.ngoclb.com`; `check-live` theo site; tài liệu 4 Pages project.

**Independent Test**: `npm run build` xanh (gồm kiểm chéo); `cd legacy-domain && node build.mjs` + quickstart §5; `npm test`.

- [X] T044 [US3] Thêm kiểm chéo vào `scripts/verify.mjs` (research R8): mọi `href` tuyệt đối tới `https://{blog,work,about}.ngoclb.com/…` (và đích tuyệt đối trong `_redirects`) ⇒ nếu `_site/<site đích>/` tồn tại thì path phải là file/trang có thật ở đó và không là `from` của `_redirects` site đích; nếu chưa build site đích ⇒ in "cross-site: bỏ qua <site>" (không lỗi); in nhóm `cross-site` trong dòng tóm tắt
- [X] T045 [US3] Sửa `legacy-domain/build.mjs`: đọc `_site/blog/_redirects` (thiếu ⇒ `npm ci` + `npm run build:blog`); mọi rule 301 tĩnh ⇒ alias với `to` **tuyệt đối** (đích bắt đầu `/` ⇒ ghép `https://blog.ngoclb.com`; đích `https://…` giữ nguyên); ghi `functions/_rules.js` gồm `legacy`, `aliases`, `appRepos`
- [X] T046 [P] [US3] Tạo `legacy-domain/app-repos.js`: `export const appRepos = ["ionic-pos-app", "releases-catalog", "simple-layout-app-release-packages", "website-templates"];` (data-model ★, research R7)
- [X] T047 [US3] Sửa `legacy-domain/lib/resolve.js` theo url-contract §5, §6: `resolve(url, { legacy, aliases, appRepos }, host)` — host `luongbaongoc.com`/`www.luongbaongoc.com`: path `/<repo>` hoặc `/<repo>/…` với repo ∈ `appRepos` ⇒ 301 `https://apps.ngoclb.com` + path (thêm `/` khi chỉ `/<repo>`) + query; `/CV_NgocLB_202104.pdf` ⇒ 301 `https://about.ngoclb.com/cv.pdf`; còn lại ⇒ 301 `https://about.ngoclb.com/` + query; host khác: legacy (như cũ) → aliases (dùng `to` tuyệt đối, không ghép `BLOG_ORIGIN`) → fallback `https://blog.ngoclb.com` + path; sửa `legacy-domain/functions/[[path]].js` truyền host + `appRepos`
- [X] T048 [US3] Cập nhật `test/legacy-domain.test.js`: `ngoclb.com/project/auto-rater/` → `https://work.ngoclb.com/auto-rater/`; `/contact` → `https://about.ngoclb.com/`; `/technologies/wordpress/` → `https://work.ngoclb.com/technologies/wordpress/`; `/portfolio/?tech=php` → `https://work.ngoclb.com/?tech=php`; bài `/YYYY/MM/slug/` → blog cùng path; affiliate 302 không đổi; host `luongbaongoc.com`: `/` → about, `/CV_NgocLB_202104.pdf` → `about/cv.pdf`, `/ionic-pos-app/docs/?a=1` → `https://apps.ngoclb.com/ionic-pos-app/docs/?a=1`, `/ionic-pos-app` → `…/ionic-pos-app/`, `www.` giống; không đích nào là URL blog cũ đã chuyển (`/project/`, `/about/`, `/portfolio/`)
- [X] T049 [US3] Sửa `scripts/check-live.mjs` nhận `--site blog|work|about|legacy|luongbaongoc --origin <url>`: blog — inventory (mục ∈ moves mong 301 tới đích tuyệt đối, không theo redirect) + `/portfolio/?tech=php` → `https://work.ngoclb.com/?tech=php`; work — `/`, 25 `/<slug>/`, `/technologies/` 200; about — `/` 200, `/cv.pdf` 200 `application/pdf`; legacy — inventory: mỗi URL 301 một bước tới đích cuối (blog cùng path, hoặc đích moves); luongbaongoc — các ví dụ url-contract §6 + đích `apps.ngoclb.com/<repo>/` 200; giữ `--expect-host` cũ cho tương thích hoặc bỏ nếu `--site legacy` thay thế
- [X] T050 [P] [US3] Cập nhật `legacy-domain/README.md`: bảng hành vi theo url-contract §5–§6, 4 custom domain, `app-repos.js`, đọc `_site/blog/_redirects`, lệnh thử cục bộ mới
- [X] T051 [P] [US3] Cập nhật `README.md` gốc: 3 site + legacy, lệnh build/verify/dev/preview theo site, bảng Pages project + biến môi trường + Build watch paths (deploy-contract §2–§3), checklist việc ngoài repo (deploy-contract §4)
- [X] T052 [US3] Kiểm: `npm test`; `npm run build` (3 build + 3 verify, cross-site không bỏ qua site nào); `cd legacy-domain && node build.mjs`; quickstart §3, §5 với `wrangler pages dev`

**Checkpoint**: cả 3 site + legacy build/verify từ một repo; không redirect chuỗi.

---

## Phase 6: User Story 4 — Điều hướng chung + "Recent work" (Priority: P2)

**Goal**: header/footer chung, menu tuyệt đối đánh dấu site hiện tại; widget "Recent work" ở sidebar mọi trang listing blog.

**Independent Test**: mở từng site — menu đúng, `aria-current`; blog `/` và `/tags/<x>/` có "Recent work" 3 mục ↗, trang bài không có (quickstart §6).

- [X] T053 [US4] Thay `menu` trong `src/_data/site.js` bằng danh sách suy ra từ registry: `[{ name, url: origin + "/", key, current: key === SITE }]` theo thứ tự Blog, Work, About (data-model §Menu item)
- [X] T054 [US4] Sửa `src/_includes/partials/header.njk` (ui-contract §1): logo → `{{ site.url }}/`; menu desktop + mobile dùng `site.menu`, mục `current` có `aria-current="page"` khi `page.url == "/"`, ngược lại `aria-current="true"`, kiểu đậm + nền nhạt (light/dark đủ tương phản)
- [X] T055 [P] [US4] Tạo `src/_includes/partials/sidebar/recent-work.njk` theo ui-contract §3: `<section data-widget="recent-work">`, H2 "Recent work", 3 project đầu của `collections.projects` (link `project.data.workUrl`, thumbnail ảnh đầu 64×48 qua `imgSrc`/image transform, `alt=""`, lazy, có width/height; không ảnh ⇒ chỉ chữ), tên · năm, `↗` `aria-hidden` + `sr-only` "(opens work.ngoclb.com)", link "All work ↗" → `https://work.ngoclb.com/`; không `target`
- [X] T056 [US4] Sửa `src/_includes/layouts/listing.njk`: include `recent-work.njk` sau categories/series, trước popular (chỉ layout listing — trang bài không dùng); kiểm `test/sidebar.test.js` (thêm case widget có 3 `<li>` và link tuyệt đối work)
- [X] T057 [US4] Thêm kiểm vào `scripts/verify.mjs` (blog): trang listing (`/`, `/page/N/`, trang term) có `data-widget="recent-work"`; trang bài không có; mọi site: header có đủ 3 link `https://{blog,work,about}.ngoclb.com/` và đúng 1 mục `aria-current`

**Checkpoint**: chuyển giữa 3 site bằng menu một lần bấm.

---

## Phase 7: User Story 5 — Thương hiệu mới (Priority: P2)

**Goal**: role/tagline mới, title `… · ngoclb`, không "freelancer", không link `luongbaongoc.com`.

**Independent Test**: `grep -ril freelancer _site` và `grep -rl luongbaongoc.com _site` rỗng sau `npm run build`; title/OG trang chủ 3 site (quickstart §1, §6).

- [X] T058 [US5] Cập nhật `description` 3 site trong `src/_data/sites.js` (research R11): blog "Notes on web development, tooling and side projects by Ngoc Luong, Fullstack Developer."; work "Selected projects by Ngoc Luong — web, WordPress and mobile apps."; about "Ngoc Luong — Fullstack Developer. Developer. Mostly vibe-coding at home these days."; `src/_data/site.js` bỏ "Fullstack Developer and Freelancer"; `copyright` = `Copyright © 2008–{năm}, <strong>⌈ ngoclb ⌋</strong> by <a href="https://about.ngoclb.com/">Ngoc Luong</a>. All rights reserved.`; `src/sites/blog/index.njk` description dùng `site.description`
- [X] T059 [US5] Sửa `src/_includes/partials/seo.njk` (ui-contract §7): `<title>` trang chủ site (`page.url == "/"`) = `{{ site.name }} · ngoclb`; trang khác = `{{ title }} · ngoclb` (trang phân trang blog: "Page N · ngoclb"); `og:site_name` = `ngoclb · {{ site.name }}`; `src/sites/blog/index.njk` title trang 1 = `Blog`
- [X] T060 [P] [US5] Sửa `src/_includes/partials/footer.njk` (ui-contract §2): thêm dòng tagline từ `profile.tagline`; icon social lấy từ `profile.social` (+ email); RSS chỉ khi `site.feed`
- [X] T061 [P] [US5] Sửa `lib/filters/json-ld.js` trang chủ mỗi site: `WebSite` `name` = `ngoclb · {Name}`, `url` origin, `description` site, `author` → `{"@id": "https://about.ngoclb.com/#person"}` + node Person dùng chung; cập nhật `test/seo.test.js`
- [X] T062 [US5] Rà và xoá mọi "freelancer"/"Freelancer" và `luongbaongoc.com` còn lại trong `src/`, `lib/`, `content/` (trừ `legacy/url-inventory.json`, `legacy-domain/` và `specs/`) — `grep -rniE "freelanc|luongbaongoc" src lib content`
- [X] T063 [US5] Thêm nhóm `branding` vào `scripts/verify.mjs` (mọi site): 0 lần "freelancer" (không phân biệt hoa thường) trong HTML/XML/PDF text; 0 `href` tới `luongbaongoc.com`; mọi `<title>` kết thúc ` · ngoclb`; trang chủ title đúng `{Name} · ngoclb`; output (HTML + text CV) không chứa `TODO(owner)`

**Checkpoint**: SC-004 đạt trên cả 3 output.

---

## Phase 8: User Story 6 — Dark mode đồng bộ giữa subdomain (Priority: P3)

**Goal**: cookie `theme` phạm vi `ngoclb.com`, không nháy, di trú từ `localStorage`.

**Independent Test**: quickstart §6 (cookie ghi đúng, di trú, storage bị chặn không lỗi).

- [X] T064 [US6] Sửa `src/_includes/partials/theme-script.njk` (ui-contract §4): đọc cookie `theme` (`light|dark`); không có ⇒ đọc `localStorage.theme`, nếu có thì ghi cookie (`Path=/; Max-Age=31536000; SameSite=Lax` + `Secure` khi `location.protocol === "https:"` + `Domain=ngoclb.com` khi `location.hostname` kết thúc `ngoclb.com`) và xoá key; áp class `dark` theo cookie hoặc `prefers-color-scheme`; giữ phần `view`; mọi thao tác trong `try`
- [X] T065 [US6] Sửa `themeToggle` trong `src/assets/js/main.js`: `init` đọc mode từ cookie; `cycle` ghi cookie (cùng thuộc tính T064) hoặc xoá cookie khi `system` (`Max-Age=0` cùng `Domain`); helper `readThemeCookie`/`writeThemeCookie` dùng chung trong file; bị chặn ⇒ chỉ đổi trong phiên
- [X] T066 [US6] Thêm test trong `test/main-js.test.js` (hoặc `test/theme.test.js`): chạy script inline với `document`/`localStorage` giả — cookie `dark` ⇒ class `dark`; chỉ có `localStorage.theme=dark` ⇒ cookie được ghi với `Domain=ngoclb.com` (host `blog.ngoclb.com`) và key cũ bị xoá; host `http://localhost` ⇒ cookie không có `Domain`, không có `Secure`; `localStorage` ném lỗi ⇒ không throw

**Checkpoint**: theme giữ nguyên khi chuyển blog ↔ work ↔ about.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T067 [P] Cập nhật bảng "Dự án" trong `CLAUDE.md`: repo build 3 site (blog/work/about) bằng `SITE`, `legacy-domain/` phục vụ `ngoclb.com` + `luongbaongoc.com`
- [X] T068 Chạy toàn bộ — **điều kiện merge**, chạy lại ngay trước merge trên nhánh đã rebase mới nhất: `npm test` + `npm run build` (cross-site không bỏ qua site nào) + `cd legacy-domain && node build.mjs` xanh; ghi số liệu verify (số trang, số rule, budget) của 3 site vào ghi chú PR — số liệu 2026-12-12: 193 test; blog 114 trang + 174 rule + 2170 file/124 MiB, work 54 trang + 826 file/72 MiB, about 1 trang + 105 file/3,4 MiB; legacy 18 rule + 81 alias (chạy lại ngay trước merge)
- [X] T069 [P] Tạo `.github/workflows/build.yml`: trên `pull_request` vào `main` — Node 24, `npm ci`, `npm test`, `npm run build` (3 site + verify kiểm chéo), `cd legacy-domain && node build.mjs`; không cần secret (GA4/indexing tắt)
- [ ] T070 Kiểm thủ công quickstart §1–§6 trên `preview:blog|work|about`: mobile + desktop × light + dark cho trang chủ, trang project, trang about, trang listing có "Recent work"; Lighthouse mobile trang chủ 3 site (CWV xanh, SC-006) + axe không lỗi nghiêm trọng; ghi kết quả vào `specs/003-multi-site-split/quickstart.md` (mục kết quả kiểm)
- [X] T071 Chủ site duyệt nội dung about + CV (các `TODO(owner)` trong `src/_data/profile.js` và `content/about/index.md`); khối rỗng phải ẩn đúng nếu chưa điền — không merge khi còn sự kiện chưa được xác nhận
- [ ] T072 Việc ngoài repo trước merge (deploy-contract §2–§4, quickstart §7) — chủ site làm, Claude hướng dẫn: đổi build command/output project blog; tạo `ngoclb-work`, `ngoclb-about` + domain + biến môi trường + watch paths; CNAME `apps` → `lbngoc.github.io` (DNS only) + GitHub Pages custom domain `apps.ngoclb.com`, kiểm `https://apps.ngoclb.com/ionic-pos-app/` 200; chuyển zone `luongbaongoc.com` về Cloudflare, gắn `luongbaongoc.com` + `www` vào `ngoclb-legacy`; kiểm preview `*.pages.dev` của nhánh cho 3 project
- [ ] T073 Ra mắt: merge PR; sau khi 4 build xong chạy `check-live` cho blog, work, about, legacy, luongbaongoc (quickstart §7) — đạt trong 30 phút (SC-007a); bật `SITE_INDEXING=true` cho work/about, redeploy, nộp sitemap Search Console; xác nhận watch paths (SC-008): push 1 commit chỉ sửa `content/posts/*` ⇒ Cloudflare build blog (+ legacy), work và about hiện "Skipped"; ghi kết quả vào mục "Đóng spec" của `specs/003-multi-site-split/spec.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (P1)** → **Foundational (P2)** → các user story. T001 (constitution 1.1.0) làm và commit đầu tiên, trước mọi task code.
- **US1** sau Foundational. **US2** sau Foundational; T041 phụ thuộc T028 (moves.js của US1).
- **US3** sau US1 + US2 (kiểm chéo, legacy cần moves đầy đủ và cả 3 output).
- **US4** sau Foundational; T055 dùng `workUrl` (T018). **US5** sau Foundational; T061 dùng Person của T036. **US6** chỉ cần Foundational.
- **Polish** sau mọi story; T072 trước T073; T071 trước merge.

### User Story Dependencies

| Story | Phụ thuộc | Test độc lập |
|-------|-----------|--------------|
| US1 | Foundational | build/verify work + blog |
| US2 | Foundational, T028 | build/verify about + blog |
| US3 | US1, US2 | `npm run build` + legacy build |
| US4 | Foundational, T018 | menu + widget |
| US5 | Foundational, T036 | grep + title |
| US6 | Foundational | cookie test |

### Within Each User Story

Dữ liệu/computed → template/layout → JSON-LD/redirect → verify/test → kiểm checkpoint.

### Parallel Opportunities

- Setup: T003 song song T002/T004.
- Foundational: T006, T010, T012, T013, T014 song song sau T005/T007 (T014 sau T008 — di chuyển template).
- US1: T020, T024, T025 song song sau T018–T019.
- US2: T034, T039 song song; T037 song song với T035.
- US3: T046, T050, T051 song song.
- US4 + US5 + US6 có thể làm song song (khác file, trừ `scripts/verify.mjs` — T057 và T063 làm tuần tự).

## Parallel Example: User Story 1

```text
# Sau T018–T019:
Task: "T020 [US1] slug dành riêng trong lib/validate-front-matter.js"
Task: "T024 [US1] src/sites/work/technologies.njk + technology.njk"
Task: "T025 [US1] layouts/project.njk + projectDialog trong main.js"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

Setup → Foundational → US1: work build được, blog 301 sang work. Dừng, chạy quickstart §2–§3, xem preview.

### Incremental Delivery

US1 → US2 (about) → US3 (legacy + kiểm chéo + docs) → US4/US5 (giao diện + thương hiệu) → US6 → Polish → ra mắt một lần
(Clarify Q1). Không deploy production từng phần: toàn bộ vào `main` qua một PR.

### Parallel Team Strategy

Một người + Claude: implement theo thứ tự trên trong tab `impl-003`; chủ site làm song song T071 (nội dung) và T072 (Cloudflare,
GitHub Pages, DNS).

## Notes

- Không sửa `legacy/url-inventory.json` (bản chụp đóng băng); lớp "đã chuyển" nằm ở `lib/sites/moves.js`.
- Commit theo nhóm logic sau mỗi task/nhóm task; không commit `_site/`. `legacy-domain/functions/_rules.js` + `legacy-domain/public/` **được commit** từ T079.
- Mỗi checkpoint: `npm test` + build/verify site liên quan phải xanh trước khi sang phase sau.

---

## Phase 10: Convergence

- [X] T074 Include `partials/comments.njk` in `src/_includes/layouts/project.njk` (after project content, only renders when `site.commentsEnabled`) so every work page `/<slug>/` has the giscus section with `data-term="/project/<slug>/"` (from `commentTerm`) and `data-origins="https://work.ngoclb.com"`; add the test T027 called for (render/read the 25 `_site/work/<slug>/index.html` or the template with project data: `data-term` equals the `/project/<slug>/` entries of `legacy/url-inventory.json`); add a work check in `scripts/verify.mjs`: every project page has `id="comments"` with `data-term` = its `legacyPath` per FR-009, US1/AC5, SC-003 (partial)
- [X] T075 Remove the `<article>` exemption from the `branding` group in `scripts/verify.mjs` so "freelancer" is searched across all HTML/XML of every site (post bodies included) per FR-021, SC-004 (partial)

## Phase 11: Convergence

- [X] T076 Stop asserting current employment when it is unknown: add optional `current: true` to `experience` entries in `src/_data/profile.js` (data-model §Profile), render "Present" only when `current` is true in `src/_includes/layouts/profile.njk` and `lib/cv/build-cv.js` (`period`); an entry with no `end` and no `current` renders the start year only (e.g. "2016 –") and keeps its `TODO(owner)` comment; leave CarMD without `current` (old CV says "2016-202?"); update `test/cv.test.js` and the about verify/test expectations per FR-011, FR-011a, spec Assumptions "không bịa sự kiện" (contradicts)
- [X] T077 Remove the unsourced skill "Cordova" from `skills` in `src/_data/profile.js`, and mark the inferred CarMD `summary` ("Ionic / Angular apps for automotive diagnostic tools.") with a `// TODO(owner): xác nhận` comment in the data file (comment only — output must stay free of `TODO(owner)`) so T071 review covers it, per spec Assumptions, research R11 (contradicts)

## Phase 12: Ra mắt — sửa sau khi chạy thử trên Cloudflare (2026-12-14)

- [X] T078 `_redirects` của blog: rule tĩnh trước, rule động cuối (`lib/redirects.js`) — Cloudflare tính mọi rule sau rule động đầu tiên là động (giới hạn 100), làm 28 URL redirect (`/technologies/*`, alias section…) bị bỏ qua trên preview; chặn rule tĩnh khớp pattern rule động đứng trước; `verify` kiểm phần đuôi tính từ rule động đầu tiên < 100; test
- [X] T079 `legacy-domain` không build lại blog: `generate-rules.mjs` (`npm run legacy:rules` / `legacy:check`) sinh `functions/_rules.js` + `public/index.html` từ `_site/blog/_redirects` và **commit**; project `ngoclb-legacy` build command trống, watch path `legacy-domain/*`; `legacy:check` trong `npm run build` (CI) báo lệch; cập nhật deploy-contract §1–§3, README, `legacy-domain/README.md`, quickstart
