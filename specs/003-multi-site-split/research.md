# Research — 003 multi-site-split

Khảo sát nhánh `main` (63910dc) ngày 2026-12-11. Mỗi mục ghi: **Quyết định**, lý do, các phương án đã loại.

## Hiện trạng liên quan (tóm tắt khảo sát)

| Chỗ | Hiện trạng | Ảnh hưởng |
|-----|-----------|-----------|
| `eleventy.config.js` | input `.`, output `_site`, image transform ghi `_site/img/`; một bộ collection `posts`, `projects`, `taxonomies` (5 taxonomy, `technologies` lấy từ project) | Output, ignore và taxonomy phải theo site |
| `src/_data/site.js` | `url: https://blog.ngoclb.com`, `description: "Fullstack Developer and Freelancer"`, menu path tương đối, copyright trỏ `luongbaongoc.com` | Thành registry 3 site + hồ sơ dùng chung |
| `src/pages/*` | `index` (chỉ `collections.posts` — feed trang chủ **đã** không có card project), `portfolio`, `taxonomy-list`, `taxonomy-term` (card project chỉ xuất hiện ở term `technologies`), `404` | Tách theo site |
| `content/projects/*.md` (25) | permalink `/project/<slug>/` (`lib/url/permalink.js`); 3 project có alias tương đối (`tilray-ca-landing-page`, `wp-please-wait`, `tittles-for-parents-landing-page`); 1 slug có dấu chấm cuối (`dcorp-global-ltd.`) | Permalink theo site; alias đi thẳng work |
| Project | không có `tags`/`categories`/`series` | Bỏ `technologies` khỏi blog không mất term nào khác |
| `content/pages/about.md` | trang duy nhất trong `content/pages`, alias `contact`, nhắc "part-time freelancer", link `luongbaongoc.com` | Chuyển sang about |
| `lib/redirects.js` + `lib/redirects-build.js` | sinh `_redirects`: legacy (18) → alias → section (`/projects/`, `/project/` → `/portfolio/`) → feed; chặn chain, đích phải là trang có thật (đích tuyệt đối thì bỏ qua kiểm) | Thêm lớp "moved" sang site khác |
| `legacy-domain/` | `build.mjs` build blog nếu thiếu `_site/_redirects`, lấy mọi rule 301 nội bộ làm alias; `resolve.js` ghép `BLOG_ORIGIN` + đích | Đích phải là URL tuyệt đối đa site; thêm host `luongbaongoc.com` |
| `scripts/verify.mjs` | đọc `_site`, `SITE_URL` cố định blog, kiểm inventory (`legacy/url-inventory.json`: 25 project, 28 path `/technologies/…`, `/about/`, `/portfolio/` đều `expect: 200`), link, redirect, SEO, content, UI | Chạy theo site; inventory cần lớp "đã chuyển" |
| `partials/comments.njk` + `giscus.json` | `data-term="{{ page.url }}"`, mapping `specific` + strict (sha1 của term); origin cho phép chỉ `blog.ngoclb.com` | Giữ term cũ cho project; thêm origin work |
| Theme | `theme-script.njk` đọc `localStorage.theme` trước khi vẽ; `main.js` `themeToggle` ghi `localStorage` | Chuyển sang cookie phạm vi `ngoclb.com` |
| `lib/filters/json-ld.js` | `Person.url = https://luongbaongoc.com`; breadcrumb project trỏ `/portfolio/` | Person thống nhất về about |
| Portfolio sau spec 005 (rebase 3280ef1) | `src/pages/portfolio.njk`: bộ lọc gọn (top 8 + "+N more" → `/technologies/`), đồng bộ `?tech=` + lịch sử (`portfolioFilter` trong `main.js`, chỉ dựa `location.pathname`), script inline chống nháy; `scripts/verify.mjs` cảnh báo summary trùng (`lib/summary-overlap.js`, đọc `content/projects`) | Chuyển nguyên sang `/` của work; `blog/portfolio/?tech=x` 301 giữ query ⇒ `work/?tech=x` lọc sẵn; cảnh báo summary chỉ chạy ở verify work |
| `luongbaongoc.com` (live, 2026-12-11) | Trang Jekyll 2021, 1 trang CV (About, Employment, Technical skills, Projects, Education, Links), CV `CV_NgocLB_202104.pdf`; còn path con `/ionic-pos-app`, `/simple-layout-app-release-packages`, `/portfolio` | Nguồn soạn about; xem R12 về path con |

## R1. Chọn site lúc build

**Quyết định** (sửa sau /speckit-analyze D2 — constitution III: dữ liệu site ở `_data/`): `src/_data/sites.js` là registry duy nhất (`blog`, `work`, `about`): `origin`, `name` (Blog/Work/About), `description`,
`feed` (chỉ blog `true`), `comments` (blog, work). `resolveSite(process.env.SITE)` ném lỗi khi thiếu/sai (FR-001).
File export default là registry (Eleventy nạp thành biến global `sites`) và export thêm `resolveSite`, `currentSite`;
`eleventy.config.js`, `scripts/*`, `lib/*` import trực tiếp như `site.js` hiện nay. `src/_data/site.js` trả về site hiện tại + `sites` (cả registry, để link chéo) + hồ sơ tác giả; các field cũ (`url`, `title`,
`menu`, `social`, `comments`…) giữ tên để template cũ không phải sửa hàng loạt.

- Một config Eleventy duy nhất, rẽ nhánh bằng `SITE`: thư mục template theo site (`src/sites/<site>/`) + `ignores` cho thư mục
  site khác và content không thuộc site.
- Loại: (a) 3 file config Eleventy riêng — lặp plugin/filter (vi phạm III); (b) front matter `sites: [...]` trên từng
  template — dễ quên, khó nhìn; (c) 3 repo/monorepo package — quá nặng cho blog cá nhân.

## R2. Output và lệnh

**Quyết định**: output `_site/<site>/` (vẫn nằm trong `_site/` đã git-ignore). Lệnh:

| Lệnh | Việc |
|------|------|
| `build:blog` / `build:work` / `build:about` | `SITE=<s>` eleventy → tailwind → fingerprint (cùng chuỗi hiện tại, tham số hoá thư mục) |
| `verify:blog` / `verify:work` / `verify:about` | `verify.mjs --site <s>` |
| `build` | build cả 3 rồi verify cả 3 (đầy đủ kiểm chéo, xem R8) |
| `dev:blog` (= `start`) / `dev:work` / `dev:about` | serve + watch CSS cho 1 site |
| `preview:<s>` | `wrangler pages dev _site/<s>` |

Image transform (`outputDir`), `lib/images/og.js`, `fingerprint-assets.mjs`, `bundle-assets.js` nhận thư mục output từ
registry thay cho chuỗi `_site` cố định. Tailwind dùng chung `src/assets/css/main.css` (cùng token); mỗi site một file CSS
(quét cả repo nên CSS các site gần như giống nhau — chấp nhận, vài KB).

- Loại: output chung `_site` cho cả 3 — build site này xoá/đè site kia (FR-002).

## R3. Bố cục thư mục template

**Quyết định**:

```text
src/sites/blog/   index.njk (feed), taxonomy-list.njk, taxonomy-term.njk, feeds/index.xml.njk
src/sites/work/   index.njk (timeline + lọc), technologies.njk (list), technology.njk (term)
src/sites/about/  index.njk (render content/about/index.md + khối dữ liệu hồ sơ), cv.pdf.11ty.js
src/shared/       404.njk, robots.txt.njk, sitemap.xml.njk, _redirects.njk, _headers.njk   (mọi site)
```

Content: `content/posts`, `content/terms`, `content/pages` (blog); `content/projects` (work; blog đọc làm dữ liệu "Recent
work" với `permalink: false`); `content/pages/about.md` → `content/about/index.md` (about). `src/pages/portfolio.njk` →
`src/sites/work/index.njk`.

## R4. Project trên work, và trên blog

**Quyết định**: `projects.11tydata.js` tính permalink theo site: work ⇒ `/<slug>/`; site khác ⇒ `false`. Thêm computed
`workUrl` = `sites.work.origin + "/<slug>/"` và `legacyPath` = `/project/<slug>/` (dùng cho alias, redirect, giscus).
`projectsCollection` không lọc bỏ item `permalink: false` nữa mà để template tự dùng `workUrl` (blog: "Recent work"; work:
`url`). Ảnh project (`content/images/…`) copy sang cả blog và work (blog cần thumbnail "Recent work" và giữ nguyên ảnh
cũ trong inventory `image:200`); about chỉ copy ảnh chân dung + favicon.

Build work báo lỗi khi slug project ∈ {`technologies`, `404`, `img`, `assets`, `images`, `sitemap.xml`, `robots.txt`,
`_redirects`, `_headers`, `cv.pdf`} (FR-010) — kiểm trong `validate-front-matter.js`.

## R5. Taxonomy theo site

**Quyết định**: `buildTaxonomies` nhận danh sách taxonomy theo site: blog = `categories, tags, series, authors`; work =
`technologies`; about = none. URL term trên work giữ `/technologies/<slug>/` (Clarify Q2). Trang term blog chỉ còn card bài
(bỏ nhánh `project-card` trong `taxonomy-term.njk`); mô tả mặc định "Posts filed under…". Work: `technologies.njk`
(CollectionPage, list kèm số project) + `technology.njk` (card project, `project-card.njk`).

## R6. Redirect sang site khác (FR-016, FR-017)

**Quyết định**: thêm `lib/sites/moves.js` — một nguồn tính mọi URL cũ đã chuyển khỏi blog, từ content (không cần build):

| Nguồn (blog) | Đích |
|--------------|------|
| `/portfolio/`, `/project/`, `/projects/` | `https://work.ngoclb.com/` |
| `/project/<slug>/` (25) | `https://work.ngoclb.com/<slug>/` |
| alias project (`/project/<alias>/`, 3) | `https://work.ngoclb.com/<slug>/` |
| `/technologies/` | `https://work.ngoclb.com/technologies/` |
| `/technologies/<term>/` (mọi term hiện có) | `https://work.ngoclb.com/technologies/<term>/` |
| `/about/`, `/contact/` | `https://about.ngoclb.com/` |

Mỗi rule sinh 2 biến thể (có/không `/` cuối) như alias hiện nay; toàn bộ là rule **tĩnh** (≈ 2 × 64 ≈ 130 rule, dưới hạn
2000). `buildRedirects` thêm nhóm `moves` (đặt trước alias/section để thắng); `SECTIONS` bỏ `/projects/`, `/project/`.
Alias của project được tính từ `legacyPath` (vì trên blog project không có `url`).

- Loại: rule động `/project/:slug/ https://work.ngoclb.com/:slug/` — gọn nhưng slug không tồn tại cũng 301 sang 404 của work,
  và verify không kiểm được đích; `/technologies/*` splat — tương tự.

**Domain cũ** (`legacy-domain`): `build.mjs` đọc `_site/blog/_redirects` (build blog nếu thiếu), lấy mọi rule 301 tĩnh, chuẩn
hoá đích thành **URL tuyệt đối** (đích tương đối ⇒ ghép `https://blog.ngoclb.com`; đích `https://work|about…` giữ nguyên).
`resolve.js` dùng thẳng đích tuyệt đối (bỏ ghép `BLOG_ORIGIN` cho alias). Kết quả: `ngoclb.com/project/x/` → `work…/x/` một
bước; bài viết vẫn → blog như cũ (FR-017).

## R7. `luongbaongoc.com` và `apps.ngoclb.com` (FR-017a, FR-017b)

Khảo sát GitHub (2026-12-11): user site `lbngoc.github.io` có CNAME `luongbaongoc.com`; 4 project site kế thừa domain:
`/ionic-pos-app/`, `/releases-catalog/`, `/simple-layout-app-release-packages/`, `/website-templates/`. `verso-translate`
chưa bật Pages.

**Quyết định**:

- Gắn `luongbaongoc.com` + `www.luongbaongoc.com` làm custom domain của Pages project `ngoclb-legacy`; `resolve()` rẽ nhánh
  theo host. Với host `luongbaongoc.com`/`www.`: path bắt đầu `/<repo>` (repo ∈ `legacy-domain/app-repos.js`) ⇒ 301
  `https://apps.ngoclb.com` + nguyên path + query; `/CV_NgocLB_202104.pdf` ⇒ 301 `https://about.ngoclb.com/cv.pdf`; còn lại ⇒ 301
  `https://about.ngoclb.com/`.
- `app-repos.js` = mảng tên repo (dữ liệu, có test); thêm repo không sửa logic. Nằm ở `legacy-domain/` chứ không ở
  `src/_data/` vì chỉ project `ngoclb-legacy` dùng, không phải dữ liệu của site 11ty nào (constitution III áp cho site).
- Đổi custom domain user site GitHub Pages sang `apps.ngoclb.com` (CNAME `apps` → `lbngoc.github.io`, DNS only — không proxy
  để GitHub cấp chứng chỉ). GitHub tự chuyển project site theo; `lbngoc.github.io/*` cũng tự redirect sang domain mới. Đây là
  bước ngoài repo (deploy-contract §4), làm **ngay trước** khi gắn `luongbaongoc.com` vào `ngoclb-legacy`.
- Trang gốc `apps.ngoclb.com/` lúc đầu vẫn là nội dung cũ của user site (CV 2021) — chấp nhận tạm, landing app là spec sau.
  Gợi ý tối thiểu (ngoài repo này, tuỳ chủ site): đổi `index` user site thành trang trỏ sang about.

- Loại: Redirect Rule / Bulk Redirect của dashboard — nằm ngoài repo, không test được; giữ GitHub Pages ở `luongbaongoc.com` —
  trái mục tiêu bỏ domain; redirect mọi path về about — làm mất docs `ionic-pos-app` (sản phẩm đang bán).
- Điều kiện: zone `luongbaongoc.com` chuyển về Cloudflare trước ngày merge.

## R8. Verify theo site + kiểm chéo

**Quyết định**: `verify.mjs --site <s>` (đọc `_site/<s>`, origin từ registry). Nhóm kiểm:

- Chung mọi site: link nội bộ, redirect (R-1..R-3 hiện có), SEO (canonical/`og:url` đúng origin site, đúng 1 canonical,
  description, og:title), sitemap chỉ URL của site, cache `?v=`, class-token, widget rỗng, **branding** (0 "freelancer",
  0 link `luongbaongoc.com`, title kết thúc ` · ngoclb`), feed chỉ có ở site `feed: true`.
- **Link chéo**: href tuyệt đối tới `https://{blog,work,about}.ngoclb.com/…` ⇒ nếu `_site/<site đích>/` tồn tại thì đích phải
  là file có thật ở đó (không phải nguồn redirect); nếu chưa build site đích ⇒ ghi "bỏ qua kiểm chéo" (không lỗi). `npm run
  build` build đủ 3 site nên luôn kiểm chéo đầy đủ; Pages project build 1 site chỉ kiểm phần của mình.
- Blog: inventory như cũ, nhưng mục có path ∈ `moves` ⇒ mong **301 tới đích tuyệt đối** trong `_redirects` (thay cho `200`);
  file `legacy/url-inventory.json` giữ nguyên (bản chụp đóng băng). Đếm project trên blog = 0; link nội bộ trong bài tới
  path đã chuyển ⇒ lỗi (FR-015; khảo sát: hiện không có bài nào).
- Work: đủ 25 trang `/<slug>/`, trang `/technologies/…`, JSON-LD `CreativeWork` trên project, `CollectionPage` + `ItemList`
  ở `/`.
- About: JSON-LD `ProfilePage` có `mainEntity` `Person`; có `/cv.pdf` (header `%PDF`) và link tới nó; các khối bắt buộc
  (data-section: intro, now, skills, experience, uses, contact).
- Legacy: `test/legacy-domain.test.js` + script kiểm bảng rule (không chain, đích tuyệt đối thuộc 3 origin hoặc đối tác).

## R9. Bình luận giscus trên work (FR-009)

**Quyết định**: `comments.njk` dùng `data-term="{{ commentTerm or page.url }}"`; project đặt `commentTerm = legacyPath`
(`/project/<slug>/`) ⇒ giscus tra đúng discussion cũ (strict sha1 của term không đổi). `data-origins` = origin site hiện tại.
`giscus.json` thêm `https://work.ngoclb.com` vào `origins` (file đọc từ nhánh mặc định của repo — có hiệu lực khi merge, khớp
kế hoạch ra mắt một lần). About không có bình luận.

## R10. Theme dùng chung qua cookie (FR-023)

**Quyết định**: cookie `theme=light|dark` (không có cookie ⇒ system), `Path=/; Max-Age=31536000; SameSite=Lax`, thêm `Secure` khi `location.protocol === "https:"` (preview `http://localhost` của
Safari không ghi cookie `Secure`), thêm
`Domain=ngoclb.com` khi `location.hostname` kết thúc bằng `ngoclb.com` (dev/preview: cookie theo host). Script inline đọc
cookie trước khi vẽ; nếu chưa có cookie mà `localStorage.theme` có (người đọc cũ của blog) ⇒ ghi cookie từ giá trị đó rồi xoá
key cũ (di trú một lần). `themeToggle` ghi/xoá cookie; mọi truy cập storage/cookie trong `try` (bị chặn ⇒ chỉ đổi trong
phiên). `view` (list/grid) vẫn `localStorage` theo site (chỉ blog dùng).

- Loại: `localStorage` + `postMessage` qua iframe ẩn — phức tạp, thêm request, vẫn nháy.

## R11. Thương hiệu, title, dữ liệu có cấu trúc (FR-021, FR-022, FR-012)

**Quyết định**:

- Hồ sơ dùng chung `src/_data/profile.js`: `name` "Ngoc Luong", `brand` "ngoclb", `role` "Fullstack Developer", `tagline`
  "Developer. Mostly vibe-coding at home these days.", `avatar`, `location`, `email`, `social` (GitHub, LinkedIn, Stack
  Overflow, …), `now`, `skills` (nhóm), `experience` (mốc), `uses`, `education`. `authorProfiles.js` lấy `ngoclb` từ đây
  (bio = tagline + role, url = about).
- Title: `<title>` = `{{ title }} · ngoclb`; trang chủ site = `{{ site.name }} · ngoclb` (Blog/Work/About). `og:site_name` =
  `ngoclb · <Name>`.
- Description mặc định từng site: blog "Notes on web development, tooling and side projects by Ngoc Luong, Fullstack
  Developer."; work "Selected projects by Ngoc Luong — web, WordPress and mobile apps."; about "Ngoc Luong — Fullstack
  Developer. Developer. Mostly vibe-coding at home these days." (bản nháp, chủ site duyệt).
- Person dùng chung một node `@id: https://about.ngoclb.com/#person` (`url` about, `jobTitle`, `image`, `sameAs` = social).
  Trang chủ mỗi site: `WebSite` (name `ngoclb · <Name>`, `url` origin, `author` → Person). About: `ProfilePage` với
  `mainEntity` = Person đầy đủ (`knowsAbout` từ skills, `alumniOf` từ education). Project: breadcrumb `Work` → `/`.
- Footer: tagline + social + copyright "… by <a href=about>Ngoc Luong</a>"; RSS icon chỉ khi site có feed.

## R12. CV PDF (FR-011a)

**Quyết định**: sinh `/cv.pdf` lúc build about bằng `pdfkit` (JS thuần, không cần trình duyệt — chạy được trên build image
Cloudflare Pages) từ đúng `src/_data/profile.js` + phần giới thiệu ⇒ nội dung luôn khớp trang. Font nhúng TTF giấy phép OFL có
dấu tiếng Việt (vd. Be Vietnam Pro hoặc Noto Sans; commit trong `assets/fonts/`, chỉ dùng cho PDF — site vẫn dùng system font
theo token hiện có). Một template `cv.pdf.11ty.js` (hoặc hook `eleventy.after`) ghi file; verify kiểm `%PDF` và có link.

- Loại: Puppeteer/Playwright in trang about ra PDF — đẹp hơn nhưng cần Chromium trong build (nặng, dễ hỏng trên Pages); PDF
  tĩnh commit tay — dễ lệch nội dung (FR-011a).
- URL cũ `luongbaongoc.com/CV_NgocLB_202104.pdf` ⇒ 301 `about.ngoclb.com/cv.pdf` (R7).

## R13. Deploy & Build watch paths (FR-005, FR-005a, SC-008)

**Quyết định**: chi tiết ở [contracts/deploy-contract.md](contracts/deploy-contract.md). Tóm tắt: project hiện tại của blog
tái dùng (đổi build command `npm run build:blog && npm run verify:blog`, output `_site/blog`); tạo mới `ngoclb-work`,
`ngoclb-about`; `ngoclb-legacy` thêm 2 domain `luongbaongoc.com`; GitHub Pages đổi sang `apps.ngoclb.com`. Watch paths loại trừ thư mục không liên quan:
`content/posts/**` không thuộc watch của work/about ⇒ đổi bài không build lại 2 site đó.

## R14. Ra mắt một lần (FR-005a)

**Quyết định**: checklist trước merge (tạo 2 project + domain + DNS + biến môi trường, chuyển DNS `luongbaongoc.com`, kiểm
preview `*.pages.dev` của cả 3 nhánh), merge, rồi `check:live` cho 4 host trong 30 phút (SC-007a). Xem
[quickstart.md](quickstart.md) §5.

## R15. Constitution 1.1.0 (FR-024)

**Quyết định** (sửa trong PR này, cùng commit với code):

- I: "Mọi URL cũ `ngoclb.com/<path>` và `blog.ngoclb.com/<path>` đã chuyển phải trả 301 **một bước** tới đích cuối trên
  `blog.ngoclb.com`, `work.ngoclb.com` hoặc `about.ngoclb.com`" (bài viết vẫn giữ path).
- IV: canonical theo domain của từng site (blog/work/about); structured data theo loại trang (`BlogPosting`,
  `BreadcrumbList`, `WebSite`, `CreativeWork`, `CollectionPage`, `ProfilePage`/`Person`); sitemap mỗi site; RSS chỉ ở blog.
- Ràng buộc kỹ thuật: "một repo, nhiều site chọn bằng `SITE` lúc build". Version 1.0.0 → 1.1.0, Last Amended 2026-12-11.
