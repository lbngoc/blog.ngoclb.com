# Implementation Plan: Migrate blog Hugo sang blog.ngoclb.com (11ty)

**Branch**: `feat/001-hugo-to-eleventy` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-hugo-to-eleventy/spec.md`

## Summary

Chuyển 30 bài công khai (+6 nháp), 25 project, trang about, 5 taxonomy và ~270 ảnh từ blog Hugo `../src/` sang site
Eleventy mới trong repo này, chạy ở `blog.ngoclb.com` với **path giữ nguyên từng URL**. Cách làm:

1. **Đóng băng danh mục URL cũ** (`legacy/url-inventory.json`) từ sitemap/alias/`_redirects` cũ. Đây là chuẩn kiểm tra.
2. **Script migrate một lần** chép nội dung vào `content/`, ghi cứng `slug` cũ vào front matter, đổi TOML sang YAML.
   Script không sửa `../src`.
3. **Plugin markdown-it đọc thẳng cú pháp shortcode Hugo**, nên bài cũ không phải sửa và không xung đột `{{ }}` trong
   code mẫu.
4. **Giao diện mới**: Tailwind v4 + Alpine. Mobile-first, dark mode, TOC, thanh tiến độ đọc.
5. **Ảnh**: eleventy-img image transform (AVIF/WebP). Ảnh gốc vẫn giữ ở path cũ.
6. **Bộ `verify` chạy trong build** để chặn deploy khi thiếu URL, gãy link hoặc lộ shortcode thô.
7. **Ra mắt hai bước**: chạy thử có `noindex` (cờ `SITE_INDEXING`), rồi bật indexing cùng lúc gắn `ngoclb.com` vào
   Pages project nhỏ `ngoclb-legacy` (một Pages Function: mọi URL cũ 301 một bước sang `blog.ngoclb.com`, affiliate đi
   thẳng tới đối tác).

Chi tiết quyết định: [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript (ESM), Node.js 24 LTS

**Primary Dependencies**: @11ty/eleventy 3.1, @11ty/eleventy-img 7, @11ty/eleventy-plugin-rss 3,
@11ty/eleventy-plugin-syntaxhighlight 5, markdown-it-anchor 10, tailwindcss + @tailwindcss/cli 4.3,
@tailwindcss/typography, alpinejs 3, katex 0.19. Riêng script migrate dùng thêm smol-toml.

**Storage**: File Markdown + YAML front matter trong repo (`content/`); dữ liệu site ở `src/_data/`

**Testing**: `node --test` cho unit test; `npm run verify` cho kiểm tra tích hợp trên `_site`; `check:live` sau deploy;
Lighthouse và Rich Results Test kiểm tay.

**Target Platform**: Site tĩnh trên Cloudflare Pages (Git integration). Hỗ trợ trình duyệt evergreen; dùng được khi tắt
JS.

**Project Type**: Static site (SSG) + script migrate một lần

**Performance Goals**: LCP < 2.5s, CLS < 0.1, INP < 200ms trên mobile 4G; Lighthouse ≥ 90 cả 4 hạng mục; JS cho người
đọc ≤ 25KB gzip (Alpine và component, chưa tính Disqus/GA tải trễ)

**Constraints**:

- Mỗi deploy < 20.000 file, mỗi file < 25 MiB; `_redirects` < 2.000 rule tĩnh và < 100 rule động.
- `../src` chỉ được đọc.
- 0 URL cũ bị 404.
- Build trên Cloudflare dưới 10 phút.

**Scale/Scope**: 36 bài (30 công khai), 25 project, khoảng 120 trang taxonomy, khoảng 270 ảnh gốc (khoảng 21MB), 166
URL trong sitemap cũ

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Cách plan đáp ứng | Trạng thái |
|------------|-------------------|------------|
| I. Không mất nội dung, không gãy link | Có inventory đóng băng; migrate fail khi URL lệch; `verify` chặn build; `check:live` trước và sau khi chuyển domain; ảnh gốc giữ path cũ; alias và `_redirects` cũ được chuyển đủ | ✅ |
| II. Mobile-first & hiệu năng | Chỉ dùng Alpine; Prism và KaTeX chạy lúc build; iframe lazy native; eleventy-img dùng AVIF/WebP, có width/height, lazy trừ ảnh LCP; Lighthouse ≥ 90 | ✅ |
| III. DRY | `_data/site.js` là nguồn duy nhất cho menu/social/tác giả/Disqus; design token trong `@theme` của Tailwind; partial dùng chung (card, seo, prose) | ✅ |
| IV. SEO-first | Một partial SEO: canonical `blog.ngoclb.com`, OG, JSON-LD BlogPosting/BreadcrumbList/WebSite; sitemap; RSS giữ path `/index.xml`; redirect một bước, `verify` kiểm không có chuỗi redirect | ✅ |
| V. Đơn giản, dễ viết bài | Markdown + front matter tương thích bản cũ; giữ cú pháp shortcode Hugo; thêm bài không phải sửa code; ưu tiên plugin chính thức | ✅ |
| Ràng buộc kỹ thuật (11ty + Nunjucks, Tailwind, Alpine, Node ≥ 24, Pages, dark mode, WCAG AA) | Theo đúng; Markdown không qua Nunjucks là lựa chọn của R4 (Nunjucks vẫn dùng cho layout) | ✅ |
| Quy trình (kiểm mobile/desktop × sáng/tối trước PR) | Có trong quickstart §3 và checklist tasks | ✅ |

**Sau Phase 1**: kiểm lại và không có vi phạm. Phần Complexity Tracking để trống.

## Project Structure

### Documentation (this feature)

```text
specs/001-hugo-to-eleventy/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── url-contract.md
│   ├── content-schema.md
│   └── build-contract.md
├── checklists/requirements.md
└── tasks.md              # /speckit-tasks
```

### Source Code (repository root)

```text
eleventy.config.js            # đăng ký plugin, collection, filter, passthrough, cờ env
package.json                  # scripts theo build-contract; engines.node >=24
content/                      # NỘI DUNG (sinh bởi migrate, sau đó tác giả sửa trực tiếp)
├── posts/                    # *.md và <bundle>/index.md + ảnh; posts.11tydata.js (layout, permalink computed)
├── projects/                 # projects.11tydata.js
├── pages/about.md
├── terms/<taxonomy>/*.md     # alias/mô tả term
├── images/YYYY/MM/*
└── static/                   # ads.txt, favicon set, manifest.json, images/ (từ static/ cũ + static của theme)
src/
├── _data/                    # site.js, authors.js, legacyRedirects.js
├── _includes/
│   ├── layouts/              # base.njk, post.njk, project.njk, list.njk
│   └── partials/             # seo.njk, header.njk, footer.njk, post-card.njk, project-card.njk, toc.njk,
│                             # theme-toggle.njk, reading-progress.njk, disqus.njk, analytics.njk, pagination.njk
├── pages/                    # index.njk (+pagination), portfolio.njk, taxonomy-list.njk, taxonomy-term.njk, 404.njk
├── feeds/                    # index.xml.njk (RSS), sitemap.xml.njk, robots.txt.njk
├── _redirects.njk  _headers.njk
└── assets/
    ├── css/main.css          # Tailwind v4: @import, @theme tokens, @custom-variant dark, prose, prism light/dark
    └── js/main.js            # Alpine + component: theme, toc spy, progress, embed facade, disqus loader
lib/
├── url/hugo-urlize.js        # slug tương thích Hugo
├── url/permalink.js          # year/month từ chuỗi date gốc
├── markdown/index.js         # cấu hình markdown-it: anchor, footnote, link rewrite ngoclb.com
├── markdown/hugo-shortcodes.js   # parser {{< >}} / {{% %}} / cặp / escape
├── shortcodes/*.js           # codepen, iframe, raw-html, figure, youtube, vimeo_simple, twitter_simple,
│                             # instagram_simple, highlight, math, css — registry
├── collections/*.js          # posts, projects, taxonomies (terms), series
├── filters/*.js              # date, readingTime, toc, excerpt, absoluteUrl, jsonLd
└── images/featured.js        # resolver images[0]
scripts/
├── build-inventory.mjs       # ../src → legacy/url-inventory.json
├── migrate-hugo.mjs          # ../src → content/
├── verify.mjs                # 5 kiểm tra trên _site
└── check-live.mjs            # kiểm URL trên origin thật
legacy/url-inventory.json     # đóng băng, commit
test/                         # node:test — urlize, permalink, shortcodes, redirects, featured image, legacy-domain
legacy-domain/                # Pages project thứ hai cho ngoclb.com (R8)
├── build.mjs                 # sinh functions/_rules.js từ src/_data/legacyRedirects.js + _site/_redirects
├── functions/[[path]].js     # 302 affiliate thẳng tới đối tác, còn lại 301 một bước sang blog.ngoclb.com
├── lib/resolve.js            # logic thuần (unit test)
└── public/                   # output tối thiểu
```

**Structure Decision**: Một project SSG duy nhất.

- `content/` chỉ chứa nội dung.
- `src/` chứa template, dữ liệu và asset.
- `lib/` chứa logic thuần JS để unit test được không cần build.
- `scripts/` chứa công cụ một lần và các bước kiểm.
- Eleventy đọc cả `content/` và `src/` (input là `.` với `ignores`; hoặc input `content` và `dir.includes` trỏ sang
  `../src/_includes`). Cách nào chốt ở task setup, ưu tiên cấu hình đơn giản nhất mà vẫn giữ tách bạch.

## Giai đoạn triển khai (khớp Phase 1–8 của tasks.md)

Theo thứ tự ưu tiên trong spec (độ ưu tiên P1/P2/P3 của user story khác với nhãn giai đoạn A–G). Mỗi giai đoạn giao được
độc lập.

| Giai đoạn | Nội dung | Đóng câu chuyện |
|-------|----------|-----------------|
| A. Setup | package.json, eleventy config, Tailwind, khung layout trống, `npm test` chạy | — |
| B. Nền tảng URL | inventory, `hugoUrlize`/permalink và test, migrate, collections, layout bài tối thiểu, `_redirects`, `verify` (inventory, links, redirects) | US1 |
| C. Trải nghiệm đọc | shortcode registry và 11 shortcode, Prism, image transform, TOC, tiến độ đọc, dark mode, Disqus, prose styling | US2 |
| D. Khám phá | trang chủ có phân trang, taxonomy, portfolio, project, series, trước/sau, 404 | US3 |
| E. SEO | partial seo, JSON-LD, sitemap, RSS, robots/indexing flag, `_headers`, GA4 | US4 |
| F. Tác giả & vận hành | content schema validation, `DRAFTS`, README viết bài, `check:live`, Pages setup, runbook chuyển domain | US5, FR-030 |
| G. Kiểm thu | `verify` đủ 5 nhóm, Lighthouse, a11y, đối chiếu 30 bài, mobile/desktop × sáng/tối | SC-001…010 |

## Rủi ro

| Rủi ro | Giảm thiểu |
|--------|-----------|
| `hugoUrlize` lệch Hugo ở ca hiếm (dấu chấm, `...`, Unicode) | Bài cũ khoá slug từ inventory; test chạy với toàn bộ slug trong inventory |
| Build ảnh chậm trên Cloudflare vì không cache `.cache` | Đo ở deploy đầu; nếu > 5 phút thì chuyển sang GitHub Actions + `wrangler pages deploy` có cache (R13 alternative) |
| Disqus từ chối domain mới | Bước thêm Trusted Domain nằm trong runbook chạy thử, kiểm trước khi chuyển domain (SC-008) |
| Inventory từ build cũ lệch site live | Trước khi chuyển domain, lấy `https://ngoclb.com/sitemap.xml` live diff với inventory |
| Pages tự thêm 308 cho path thiếu `/` tạo 2 bước | Alias sinh cả biến thể có và không có `/`; `check:live` đếm số bước |

## Complexity Tracking

Không có vi phạm constitution.
