# Implementation Plan: Tách blog thành 3 site (blog / work / about) cùng một codebase, đổi thương hiệu

**Branch**: `feat/003-multi-site-split` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-multi-site-split/spec.md`

## Summary

Một repo Eleventy sinh 3 site chọn bằng `SITE=blog|work|about`, dùng chung layout, partial và token Tailwind. Chi tiết
quyết định ở [research.md](research.md).

1. **Registry site + build theo site** (R1–R3):
   - `src/_data/sites.js` là nguồn duy nhất (origin, tên, feed, comments, taxonomy, thư mục). `SITE` thiếu/sai ⇒ build dừng.
   - Template theo site ở `src/sites/<s>/`, phần chung ở `src/shared/`; output `_site/<s>/`; lệnh `build:<s>`,
     `verify:<s>`, `dev:<s>`, `build` (cả 3).
2. **Work** (R4, R5, R9): project permalink `/<slug>/` chỉ trên work (site khác `permalink: false` + computed `workUrl`,
   `legacyPath`); taxonomy `technologies` chỉ ở work (`/technologies/…`); trang portfolio (giao diện 002 + bộ lọc 005:
   `?tech=`, "+N more", lịch sử) chuyển nguyên sang `/`; giscus giữ
   term `/project/<slug>/`, thêm origin work.
3. **Blog**: chỉ bài viết + 4 taxonomy; RSS; sidebar listing thêm widget "Recent work" (3 project, link ↗ work).
4. **About** (R11, R12): trang hồ sơ từ `src/_data/profile.js` + `content/about/index.md` (intro, now, skills, experience,
   uses, contact); JSON-LD `ProfilePage`/`Person`; `/cv.pdf` sinh lúc build bằng `pdfkit` từ cùng dữ liệu.
5. **Redirect** (R6, R7): `lib/sites/moves.js` tính mọi URL đã chuyển → `_redirects` blog (rule tĩnh tới URL tuyệt đối);
   `legacy-domain` dùng đích tuyệt đối (một bước tới blog/work/about) và rẽ nhánh host `luongbaongoc.com`: repo app
   (`legacy-domain/app-repos.js`) → `apps.ngoclb.com/<repo>/…`, CV cũ → `about/cv.pdf`, còn lại → about. GitHub Pages đổi
   custom domain sang `apps.ngoclb.com` (bước ngoài repo, trước khi gắn `luongbaongoc.com`).
6. **Verify theo site + kiểm chéo** (R8); `check-live` theo site.
7. **Thương hiệu** (R11): role, tagline, title `… · ngoclb`, bỏ "freelancer" và link `luongbaongoc.com`; Person dùng chung
   `@id` about.
8. **Theme cookie** `.ngoclb.com` (R10), di trú từ `localStorage`.
9. **Constitution 1.1.0** (R15, làm đầu tiên — T001); deploy 4 Pages project, watch paths, ra mắt một lần (R13, R14).

## Technical Context

**Language/Version**: JavaScript (ESM), Node ≥ 24

**Primary Dependencies**: Eleventy 3.1, `@11ty/eleventy-img`, `@11ty/eleventy-plugin-rss`, Tailwind CSS 4, Alpine.js 3
(client). Thêm mới: `pdfkit` (devDependency, chỉ lúc build about) + 1 font TTF OFL có tiếng Việt.

**Storage**: file trong repo (Markdown + front matter, module `_data`), output tĩnh; cookie `theme` phía client

**Testing**: `node --test` (`test/**/*.test.js`), `scripts/verify.mjs --site <s>`, `scripts/check-live.mjs`, Lighthouse/axe
thủ công

**Target Platform**: Cloudflare Pages (3 project tĩnh + `ngoclb-legacy` có Pages Function), trình duyệt hiện đại

**Project Type**: static site generator nhiều site (web)

**Performance Goals**: CWV xanh trên mobile cho cả 3 site (LCP < 2.5s, CLS < 0.1, INP < 200ms); không thêm JS client mới
ngoài vài dòng cookie

**Constraints**: redirect một bước; < 2000 rule tĩnh / < 100 động mỗi site; < 20.000 file, < 25 MiB/file mỗi site; build
chạy được trên image Pages (không Chromium)

**Scale/Scope**: 30 bài, 25 project, 1 trang hồ sơ; ≈ 130 rule redirect mới; 4 host redirect

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Đánh giá | Ghi chú |
|------------|----------|---------|
| I. Không mất nội dung, không gãy link | ⚠️ → ✅ sau sửa | Câu chữ 1.0.0 buộc mọi `ngoclb.com/<path>` → `blog.ngoclb.com/<path>` giữ path; spec chuyển portfolio/project/about sang domain khác. Không mất nội dung: 25 project, about, ảnh đều còn; mọi URL cũ 301 một bước tới đích mới. Sửa nguyên tắc I (R15) trong cùng PR — xem Complexity Tracking |
| II. Mobile-first & hiệu năng | ✅ | Không framework mới; JS client chỉ thêm đọc/ghi cookie; `pdfkit` chạy lúc build |
| III. Một nguồn (DRY) | ✅ | Registry site, profile, moves là nguồn duy nhất; layout/partial/token dùng chung; không copy template theo site |
| IV. SEO-first | ⚠️ → ✅ sau sửa | Canonical "domain `blog.ngoclb.com`" đổi thành domain của từng site; RSS chỉ ở blog; thêm `ProfilePage`, `CreativeWork`. Sửa IV (R15) |
| V. Đơn giản & dễ viết bài | ✅ | Viết bài / thêm project không đổi; giải pháp sẵn của 11ty (ignores, computed permalink, pagination) |
| Ràng buộc kỹ thuật | ✅ | Eleventy + Nunjucks + Tailwind + Alpine, Cloudflare Pages, `_redirects`/Pages Functions, dark mode, WCAG AA |
| Quy trình | ✅ | spec-relay worktree; kiểm mobile/desktop × light/dark cho 3 site trước PR |

**Sau Phase 1**: thiết kế không thêm vi phạm mới. Hai điểm ⚠️ được xử lý bằng sửa đổi constitution 1.1.0 có lý do
(Governance: "sửa đổi cần ghi lý do và tăng version") — gate đạt.

## Project Structure

### Documentation (this feature)

```text
specs/003-multi-site-split/
├── spec.md
├── plan.md              # file này
├── research.md          # R1–R15
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── url-contract.md      # URL + redirect 3 site, ngoclb.com, luongbaongoc.com
│   ├── deploy-contract.md   # lệnh, 4 Pages project, watch paths, việc ngoài repo
│   └── ui-contract.md       # header/footer, Recent work, about, theme, title
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
eleventy.config.js            # đọc SITE (resolveSite), ignores/output/taxonomy theo site
lib/
├── sites/moves.js            # MỚI: URL đã chuyển khỏi blog → đích tuyệt đối
├── cv/build-cv.js            # MỚI: profile → PDF (pdfkit)
├── redirects.js              # + nhóm moves; đích tuyệt đối cho phép
├── redirects-build.js        # SECTIONS bỏ /project(s)/; alias project từ legacyPath
├── collections/{projects,taxonomies,portfolio}.js   # theo site
├── filters/json-ld.js        # Person @id about, ProfilePage, WebSite theo site, breadcrumb Work
├── images/og.js, bundle-assets.js, fingerprint.js   # thư mục output theo site
├── url/permalink.js          # projectPermalink theo site
└── validate-front-matter.js  # slug dành riêng của work
src/
├── _data/{sites.js(MỚI: registry + resolveSite),site.js,profile.js(MỚI),authorProfiles.js,eleventyComputed.js}
├── _includes/
│   ├── layouts/{base,listing,project,page,with-sidebar,post,profile(MỚI)}.njk
│   └── partials/{header,footer,seo,theme-script,comments,sidebar/recent-work(MỚI)}.njk
├── shared/{404,robots.txt,sitemap.xml,_redirects,_headers}.njk     # từ src/pages + src/feeds + src/*.njk
├── sites/blog/{index,taxonomy-list,taxonomy-term,index.xml}.njk
├── sites/work/{index,technologies,technology}.njk                   # index = portfolio.njk cũ
├── sites/about/{index.njk,cv.pdf.11ty.js}
└── assets/{css/main.css,js/main.js}                                 # main.js: themeToggle cookie, projectDialog về "/"
content/
├── posts/, terms/, pages/ (blog), projects/ (work), about/index.md (MỚI, từ pages/about.md)
assets/fonts/                 # MỚI: TTF OFL cho CV
scripts/{verify.mjs,check-live.mjs,fingerprint-assets.mjs}           # --site
legacy-domain/{build.mjs,lib/resolve.js,app-repos.js(MỚI),README.md} # đích tuyệt đối, host luongbaongoc.com
test/                         # cập nhật portfolio, redirects, legacy-domain, seo, site, sidebar; thêm sites, moves, cv, theme
giscus.json                   # + origin work
.specify/memory/constitution.md   # 1.1.0
package.json                  # scripts build/verify/dev/preview theo site; + pdfkit
README.md                     # cấu hình 4 Pages project
```

**Structure Decision**: giữ single project hiện tại; thêm tầng "site" bằng registry + thư mục `src/sites/<s>/` và
`src/shared/`, không tách package. Content giữ nguyên chỗ (trừ about), chỉ permalink và site chứa nó đổi.

## Phases (gợi ý cho /speckit-tasks)

1. **Nền** (chặn mọi story): constitution 1.1.0 trước mọi code (T001); `src/_data/sites.js`, `SITE` trong config, output `_site/<s>`, scripts npm, di chuyển template sang
   `src/shared` + `src/sites/blog` — build blog cho kết quả tương đương trước tách (trừ phần chuyển đi).
2. **US1** (P1): work site, moves + redirect blog → work, verify `--site` cho work/blog, giscus term.
3. **US2** (P1): profile + about + JSON-LD + CV PDF, moves about.
4. **US3** (P1, sau US1 + US2): kiểm chéo 3 site, legacy đích tuyệt đối, host `luongbaongoc.com`, check-live, tài liệu deploy.
5. **US4, US5** (P2): header/footer/menu, Recent work, branding, title.
6. **US6** (P3): theme cookie.
7. **Hoàn tất**: CLAUDE.md, CI build PR, kiểm toàn bộ + Lighthouse/axe, duyệt nội dung about, việc ngoài repo, ra mắt (quickstart §7).

## Rủi ro

| Rủi ro | Giảm thiểu |
|--------|-----------|
| CI không build cả 3 site ⇒ kiểm chéo chỉ chạy ở máy | Thêm GitHub Action `npm test && npm run build` cho PR (T069); `npm run build` sạch là điều kiện merge |
| Docs `ionic-pos-app` (sản phẩm CodeCanyon) gãy nếu `luongbaongoc.com` redirect trước khi `apps.ngoclb.com` chạy | Thứ tự trong checklist: GitHub Pages → `apps.ngoclb.com` và kiểm 200 trước, rồi mới gắn `luongbaongoc.com` |
| `apps.ngoclb.com/` tạm hiển thị CV 2021 của user site | Chấp nhận tạm; landing app là spec sau (gợi ý đổi index user site trỏ sang about) |
| Zone `luongbaongoc.com` chưa ở Cloudflare đúng ngày merge | Checklist trước merge; FR-017a có thể kiểm live sau, không chặn 3 site |
| Ra mắt một lần: vài phút 301 tới host chưa sẵn | Chấp nhận (Clarify Q1); tạo project + domain trước merge, merge giờ thấp điểm |
| giscus mất thread nếu term đổi | `commentTerm = legacyPath`, test so `data-term` với inventory |
| Cookie theme không hoạt động trên `*.pages.dev`/localhost | Không đặt `Domain` ngoài `ngoclb.com` |
| Watch paths bỏ sót ⇒ site không build lại khi phần chung đổi | Ban đầu chọn exclude; 2026-12-14 chủ site đổi sang include cho ngắn (deploy-contract §3) — thêm thư mục gốc mới phải cập nhật include; bỏ sót thì Retry deployment |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Nguyên tắc I (1.0.0): mọi `ngoclb.com/<path>` → `blog.ngoclb.com/<path>` giữ path | Portfolio/about chuyển sang `work.`/`about.` theo quyết định sản phẩm; giữ path trên blog sẽ tạo chuỗi 2 bước | Giữ portfolio/about trên blog — trái quyết định 1C/2A đã chốt |
| Nguyên tắc IV (1.0.0): canonical domain `blog.ngoclb.com`, RSS bắt buộc | Mỗi site có canonical riêng; work/about không có bài để làm feed | Canonical chéo về blog — sai về SEO, trang work/about sẽ không được index |
