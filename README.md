# blog.ngoclb.com

Một repo [Eleventy](https://www.11ty.dev/) 3 + Tailwind CSS 4 + Alpine.js sinh **3 site** chọn bằng biến `SITE`
lúc build, ảnh tối ưu bằng `@11ty/eleventy-img`, deploy Cloudflare Pages:

| `SITE` | Domain | Nội dung | Output |
|--------|--------|----------|--------|
| `blog` | `blog.ngoclb.com` | bài viết, taxonomy, RSS | `_site/blog` |
| `work` | `work.ngoclb.com` | portfolio (timeline, `/<slug>/`, `/technologies/`) | `_site/work` |
| `about` | `about.ngoclb.com` | trang hồ sơ + `/cv.pdf` | `_site/about` |

Thay thế blog Hugo cũ (`ngoclb.com`); mọi URL cũ vẫn trả 200 hoặc 301 **một bước** tới đích cuối (blog / work / about).
`legacy-domain/` lo `ngoclb.com` và `luongbaongoc.com`. `SITE` thiếu/sai ⇒ build dừng.

## 1. Chạy dev (viết bài, sửa giao diện)

Cần Node.js **≥ 24** (xem `.nvmrc`).

```sh
npm ci          # lần đầu
npm start       # = npm run dev:blog, http://localhost:8080 — tự reload khi sửa file
npm run dev:work    # hoặc dev:about (mỗi lệnh một site, output _site/<site>)
```

- Xem cả bài nháp: `DRAFTS=true npm start`
- Lần build đầu tối ưu khoảng 270 ảnh nên mất vài phút; các lần sau dùng cache `.cache/`, chỉ vài giây.
- Dev server **không** chạy `_redirects`/`_headers` — muốn thử redirect thì dùng preview ở bước 2.

## 2. Preview bản production dưới local

Build giống hệt Cloudflare Pages rồi chạy bằng `wrangler` (giả lập Pages: có `_redirects`, `_headers`, trang 404):

```sh
npm run build            # build 3 site rồi verify cả 3 (gồm kiểm chéo link/redirect giữa các site)
npm run preview:blog     # http://localhost:8788   (preview:work 8790, preview:about 8791)
```

Thử nhanh:

```sh
curl -sI http://localhost:8788/contact     # 301 → https://about.ngoclb.com/
curl -sI http://localhost:8788/vultr-vps   # 302 → link affiliate
curl -sI http://localhost:8788/            # có X-Robots-Tag: noindex (mặc định)
npm run check:live -- --site blog --origin http://localhost:8788   # URL cũ: 200 hoặc 301 tới đích cuối ⇒ "0 lỗi"
```

Preview như khi đã mở lập chỉ mục / bật GA4:

```sh
SITE_INDEXING=true GA4_ID=G-XXXXXXXXXX npm run build && npm run preview:blog
```

### Preview redirect của domain cũ `ngoclb.com`

Thư mục `legacy-domain/` là Pages project thứ tư, chỉ làm redirect (1 bước): `ngoclb.com/*` → blog/work/about, và
`luongbaongoc.com/*` → about / `apps.ngoclb.com`; link affiliate đi thẳng tới đối tác. Cần đã chạy `npm run build` ở trên:

```sh
npm run preview:legacy                                    # http://localhost:8789
curl -sI http://localhost:8789/2016/11/flexbox-cheat-sheet # 301 → https://blog.ngoclb.com/2016/11/flexbox-cheat-sheet/
curl -sI "http://localhost:8789/namesilo/domain?x=1"      # 302 → namesilo.com/…
```

Hai preview chạy song song được (cổng 8788 và 8789). Dừng bằng `Ctrl+C`.

## 3. Viết bài mới

Không cần sửa code. Đặt file Markdown vào `content/posts/`:

```text
content/posts/ten-bai.md              # bài đơn
content/posts/ten-bai/index.md        # bài có ảnh đi kèm (để ảnh chung thư mục)
content/images/YYYY/MM/*              # ảnh dùng chung → /images/YYYY/MM/*
```

Front matter tối thiểu:

```yaml
---
title: "Tiêu đề bài"
date: 2026-01-15T09:30:00+07:00   # YYYY/MM của URL lấy từ chuỗi này
tags: [css, flexbox]
categories: [Tutorials]
images: [2026/01/cover.jpg]        # ảnh đầu = ảnh đại diện + ảnh chia sẻ
description: "Tối đa 160 ký tự"
# draft: true                      # nháp: chỉ hiện khi DRAFTS=true
# lang: vi                         # mặc định en
---
```

- URL bài = `/YYYY/MM/<slug>/`, `slug` mặc định lấy từ tiêu đề.
- Tóm tắt trên trang chủ: `description` → `summary` → phần trước `<!--more-->` → 30 từ đầu.
- Shortcode giữ cú pháp Hugo: `{{< codepen id="abc" user="x" >}}`, `{{< youtube ID >}}`, `{{< figure src="…" >}}`…
  Danh sách đầy đủ: [`content-schema.md`](specs/001-hugo-to-eleventy/contracts/content-schema.md).
- Front matter sai, thiếu `title`/`date`, ảnh không tồn tại hay shortcode lạ ⇒ build lỗi kèm tên file.
- Trường tuỳ chọn mới: `featured: true` (bài) ghim đầu khối *Popular posts* của sidebar (không phải boolean ⇒ build lỗi);
  `summary` (project) là đoạn tóm tắt trên card portfolio (thiếu ⇒ 40 từ đầu của mô tả).

### Front matter của project (`content/projects/*.md`)

Ngoài `title`, `date`, `images`, `technologies`, `preview`, các trường tuỳ chọn sau (trường trống thì ẩn dòng tương ứng):

| Trường | Kiểu | Hiển thị |
|--------|------|----------|
| `summary` | chuỗi | Đoạn dẫn ở đầu cột thông tin và trên card (thiếu ⇒ 40 từ đầu của mô tả) |
| `type` | chuỗi | Dòng *Type*, vd. `WordPress theme`, `Mobile app` |
| `role` | chuỗi | Dòng *Role* (chỉ chủ site điền) |
| `client` | chuỗi | Dòng *Client* (chỉ chủ site điền) |
| `industry` | chuỗi | Dòng *Industry* (chỉ chủ site điền) |
| `status` | `live` \| `offline` \| `archived` | Dòng *Status*; `offline`/`archived` hoặc thiếu `preview` ⇒ ẩn link "Live site ↗" |
| `highlights` | danh sách chuỗi | Danh sách có dấu ✓ |

Giá trị sai kiểu (vd. `status: dead`, `highlights` không phải danh sách chuỗi) ⇒ build lỗi kèm tên file.

Dòng `# draft: generated from existing description — review` đứng ngay trên các trường mới là **bản nháp** do công cụ
soạn từ mô tả có sẵn, chưa được chủ site duyệt. Duyệt xong thì sửa nội dung cho đúng và xoá dòng này. `role`, `client`,
`industry` cố ý để trống. `npm run check:projects` kiểm link `preview` và gợi ý `status`; kết quả `403`/timeout/chuyển
sang host khác có thể là dương tính giả, nên xem tay.

Kiểm trước khi push: `npm test && npm run build`.

## 4. Deploy lên Cloudflare Pages

Một repo ⇒ **4 Pages project**. Mỗi lần push `main` các project tự build; mỗi PR có preview `*.pages.dev` (tự `noindex`).

| Project | Custom domain | Build command | Output | Root dir |
|---------|---------------|---------------|--------|----------|
| blog (project hiện tại) | `blog.ngoclb.com` | `npm run build:blog && npm run verify:blog` | `_site/blog` | `/` |
| `ngoclb-work` | `work.ngoclb.com` | `npm run build:work && npm run verify:work` | `_site/work` | `/` |
| `ngoclb-about` | `about.ngoclb.com` | `npm run build:about && npm run verify:about` | `_site/about` | `/` |
| `ngoclb-legacy` | `ngoclb.com`, `www.ngoclb.com`, `luongbaongoc.com`, `www.luongbaongoc.com` | (trống) | `public` | `legacy-domain` |

Biến môi trường (Production; Preview để trống `SITE_INDEXING`): `NODE_VERSION=24` cho cả 4; blog `GA4_ID`,
`SITE_INDEXING=true`; work/about `GA4_ID` (cùng property), `SITE_INDEXING=true` sau khi `check:live` đạt.
Chưa đặt `SITE_INDEXING` ⇒ site chạy thử, máy tìm kiếm không lập chỉ mục.

### Build watch paths (Settings → Builds)

Dùng **include**. Lõi chung blog/work/about: `package*.json`, `eleventy.config.js`, `lib/*`, `scripts/*`, `src/_data/*`, `src/_includes/*`, `src/assets/*`, `src/shared/*`, `content/static/*`.

| Project | Include = lõi + | Exclude |
|---------|-----------------|---------|
| blog | `src/sites/blog/*`, `content/posts/*`, `content/pages/*`, `content/terms/*`, `content/projects/*`, `content/images/*`, `legacy/*` | — |
| work | `src/sites/work/*`, `content/projects/*`, `content/images/*` | `src/_data/popular.json` |
| about | `src/sites/about/*`, `content/about/*`, `content/projects/*`, `content/images/profile.jpg`, `assets/fonts/*` | `src/_data/popular.json` |
| legacy | (không dùng lõi) `legacy-domain/*` | — |

Đổi bài viết chỉ build blog. Bảng rule của legacy đã commit: khi blog có alias/redirect mới, chạy
`npm run build:blog && npm run legacy:rules` rồi commit (`npm run build` / CI báo lệch nếu quên). Thêm thư mục gốc mới mà site dùng ⇒ thêm vào include
(chi tiết: [deploy-contract §3](specs/003-multi-site-split/contracts/deploy-contract.md)).

### Việc ngoài repo trước khi merge (ra mắt một lần)

1. Tạo project `ngoclb-work`, `ngoclb-about` (bảng trên) + custom domain + biến môi trường + watch paths; đổi build
   command/output của project blog.
2. `apps.ngoclb.com`: DNS CNAME `apps` → `lbngoc.github.io` (**DNS only**); repo `lbngoc.github.io` → Settings → Pages →
   Custom domain `apps.ngoclb.com`, bật Enforce HTTPS; kiểm `https://apps.ngoclb.com/ionic-pos-app/` trả 200. Làm **trước** bước 3.
3. Chuyển zone `luongbaongoc.com` về Cloudflare, gắn `luongbaongoc.com` + `www` vào `ngoclb-legacy`.
4. `giscus.json` đã thêm origin work (có hiệu lực khi merge). Search Console: thêm property work/about, nộp sitemap sau
   khi bật index.
5. Merge, rồi chạy `check:live` cho 5 host trong 30 phút:
   `npm run check:live -- --site blog|work|about --origin https://<host>`, `--site legacy --origin https://ngoclb.com`,
   `--site luongbaongoc --origin https://luongbaongoc.com`.

### Project domain cũ

Tạo từ **cùng repo** với Root directory `legacy-domain` (bảng trên). Thử trên `*.pages.dev` trước; chi tiết hành vi ở
`legacy-domain/README.md`.

### Chuyển hướng `ngoclb.com` khi domain cũ còn host trên Netlify

Trong lúc `ngoclb.com` vẫn chạy trên Netlify (repo Hugo `lbngoc/legacy.ngoclb.com`), chỉ cần thay file redirect của site cũ:

```sh
npm run build:blog                # cần _site/blog/_redirects mới nhất
npm run redirects:netlify         # → legacy-domain/netlify/_redirects (~230 rule)
cp legacy-domain/netlify/_redirects ../src/static/_redirects   # repo Hugo cũ
```

Commit + push repo Hugo ⇒ Netlify deploy ⇒ mọi URL `ngoclb.com/*` (và `www.`) đi **một bước**: bài/trang 301 sang
`https://blog.ngoclb.com/<cùng path>` (giữ query, tự thêm `/` cuối), alias 301 thẳng tới trang chuẩn, link affiliate 302
thẳng tới đối tác. Nên mở PR trước để thử trên deploy preview của Netlify:

```sh
npm run check:live -- --origin https://deploy-preview-<N>--<site>.netlify.app --expect-host blog.ngoclb.com
```

Sau khi merge: `npm run check:live -- --origin https://ngoclb.com --expect-host blog.ngoclb.com`, rồi làm bước 4–5
ở dưới (Search Console, Disqus). Sinh lại file mỗi khi blog có alias/redirect mới.

**Đừng để domain `ngoclb.com` hết hạn hoặc trả lỗi**: backlink cũ và Google cần redirect 301 còn chạy ít nhất 6–12 tháng
(tốt nhất là giữ lâu dài). Khi muốn tắt Netlify, chuyển redirect sang Cloudflare (DNS của `ngoclb.com` đã ở Cloudflare):
gắn domain vào project `legacy-domain` (mục dưới) — không tốn phí, cùng bộ rule.

### Chuyển domain (một lần, khi đã kiểm xong bản chạy thử)

1. Project blog: thêm env `SITE_INDEXING=true` → **Retry deployment**.
2. Gỡ `ngoclb.com` + `www.ngoclb.com` khỏi hosting cũ, gắn vào project `legacy-domain`.
3. `npm run check:live -- --origin https://ngoclb.com --expect-host blog.ngoclb.com` ⇒ 0 lỗi.
4. Google Search Console: thêm property `blog.ngoclb.com`, gửi `sitemap.xml`, chạy **Change of Address**.
5. Disqus: thêm `blog.ngoclb.com` vào Trusted Domains (bình luận cũ vẫn hiện, không cần migrate).

Rollback: gỡ domain khỏi project `legacy-domain`, gắn lại hosting cũ; xoá `SITE_INDEXING` và redeploy.
Checklist đầy đủ: [`checklists/release.md`](specs/001-hugo-to-eleventy/checklists/release.md).

## 5. Bình luận (giscus)

Bình luận dùng [giscus](https://giscus.app) trên **Discussions của chính repo site** `lbngoc/ngoclb.com` (repo
public, category `Comments` kiểu *Announcement*). Mỗi bài là một discussion có tiêu đề = đường dẫn bài (`mapping: specific`).

- Cấu hình ở `src/_data/site.js` → `comments`. Thiếu `repoId` hoặc `categoryId` ⇒ `site.commentsEnabled` = false: trang bài
  không có khu bình luận, build vẫn chạy.
- Lấy `categoryId`: tạo category `Comments` (Announcement) tại *Discussions → Categories*, cài GitHub App giscus cho repo,
  rồi lấy ID ở giscus.app (mục *Discussion category*) hoặc `gh api graphql` (`discussionCategories`). Đã ghi cứng vào `site.js`
  (`DIC_kwDOWLeCnM4DNL5L`, không phải secret).
- `giscus.json` (gốc repo) chỉ cho phép `https://blog.ngoclb.com` và `localhost`: bản preview `*.pages.dev` chỉ hiện liên kết
  GitHub. File này phải nằm trên nhánh mặc định của repo.
- Script giscus chỉ nạp khi cuộn tới gần khu bình luận; đổi sáng/tối được đồng bộ qua `postMessage`.

### Nhập bình luận Disqus cũ

1. Export Disqus (Admin → Community → Export) ra file XML, để **ngoài repo** (`*disqus*.xml` đã git-ignore).
2. Tạo tài khoản GitHub bot và một **classic PAT** của bot với scope `public_repo`, đặt vào `GITHUB_TOKEN_BOT`.
   Không dùng được fine-grained PAT, vì loại token này chỉ ghi được vào repo thuộc chính tài khoản bot. Category
   `Comments` dạng *Announcement* chỉ cho chủ repo tạo discussion, nên trong lúc import tạm đổi category sang
   *Open-ended discussion*, import xong thì đổi lại *Announcement*.
3. `npm run build:blog` (script phân giải URL cũ trên `_site/_redirects`).
4. Soát trước: `npm run import:disqus -- --export /duong/dan/export.xml --dry-run`. Báo cáo gồm số thread/bình luận và danh sách
   `UNMAPPED`; còn unmapped thì thoát mã 3 (dùng `--allow-unmapped` nếu chấp nhận bỏ).
5. Chạy thật: bỏ `--dry-run` (có `--limit N` để thử vài bình luận). Chạy lại an toàn: bình luận đã nhập mang marker
   `<!-- disqus-id: … -->` nên bị bỏ qua, báo cáo ghi `to create 0`.

Mã thoát: 0 xong · 1 lỗi API/IO (chạy lại sẽ tiếp tục) · 2 thiếu tham số/env/`_site` · 3 còn thread không ánh xạ được.

## 6. Popular posts (sidebar)

Khối *Popular posts* đọc `src/_data/popular.json`, một snapshot lượt xem 90 ngày lấy từ GA4. Build **không** gọi mạng.
Bài có `featured: true` luôn đứng đầu; path cũ (alias, rule redirect nội bộ) được gộp về bài hiện tại. Snapshot rỗng ⇒ chỉ còn
bài ghim, khối ẩn nếu không có gì.

- Làm mới hằng tuần bằng workflow `.github/workflows/popular-posts.yml` (thứ Hai 02:00 UTC, hoặc *Run workflow* thủ công); có
  thay đổi thì commit `chore(data): refresh popular posts`.
- Thiết lập một lần: bật *Google Analytics Data API* trong Google Cloud, tạo service account + khoá JSON, thêm email của nó vào
  GA4 (*Admin → Property access*) với quyền **Viewer**; đặt secret `GA4_SA_KEY` (nội dung JSON) và `GA4_PROPERTY_ID` (số) cho repo.
- Thử tại máy: `GA4_SA_KEY="$(cat ga-sa.json)" GA4_PROPERTY_ID=123456789 npm run popular -- --dry-run` (in top 20, không ghi
  file). `ga-sa*.json` đã git-ignore. Thiếu env ⇒ thoát mã 2; lỗi API ⇒ mã 1, giữ snapshot cũ.

## Tham khảo

### Lệnh

| Lệnh | Việc |
|------|------|
| `npm start` / `npm run dev:blog` | Dev server blog tại http://localhost:8080 (`dev:work`, `dev:about` tương tự) |
| `npm run build` | Build 3 site + verify cả 3 (kiểm chéo) |
| `npm run build:blog` / `build:work` / `build:about` | Chỉ build một site vào `_site/<site>`, không verify |
| `npm run verify:blog` / `verify:work` / `verify:about` | Kiểm `_site/<site>` đã build |
| `npm run preview:blog` / `preview:work` / `preview:about` | Chạy `_site/<site>` như Cloudflare Pages (cổng 8788 / 8790 / 8791) |
| `npm run preview:legacy` | Chạy redirect domain cũ tại http://localhost:8789 (dùng bảng rule đã commit) |
| `npm run legacy:rules` / `legacy:check` | Sinh lại / kiểm bảng rule `legacy-domain/` từ `_site/blog/_redirects` |
| `npm test` | Unit test |
| `npm run check:projects` | Kiểm link `preview` của project, gợi ý `status` (chỉ đọc, không ghi file) |
| `npm run popular -- --dry-run` | Thử lấy top trang từ GA4 (cần `GA4_SA_KEY`, `GA4_PROPERTY_ID`) |
| `npm run import:disqus -- --export <xml> --dry-run` | Soát việc nhập bình luận Disqus vào giscus |
| `npm run check:live -- --site <blog\|work\|about\|legacy\|luongbaongoc> --origin <url>` | Kiểm URL mẫu trên host đang chạy (không theo redirect) |
| `npm run redirects:netlify` | Sinh `_redirects` cho site Hugo cũ trên Netlify (chuyển `ngoclb.com` sang blog) |
| `npm run inventory` / `npm run migrate` | Sinh lại danh mục URL / nội dung từ repo Hugo cũ (`../src`, chỉ đọc) — chỉ khi migrate lại |

### Biến môi trường

| Biến | Tác dụng |
|------|----------|
| `SITE=blog\|work\|about` | Site đang build (bắt buộc; các lệnh `build:*`/`dev:*` tự đặt) |
| `SITE_INDEXING=true` | Cho lập chỉ mục: `robots.txt` có `Sitemap`, bỏ `noindex`. Mặc định **tắt** |
| `GA4_ID=G-XXXXXXXXXX` | Bật Google Analytics 4 (sai định dạng ⇒ cảnh báo, bỏ qua) |
| `DRAFTS=true` | Build cả bài nháp |
| `GA4_SA_KEY`, `GA4_PROPERTY_ID` | Chỉ cho `npm run popular` / workflow popular-posts |
| `GITHUB_TOKEN_BOT` | Chỉ cho `npm run import:disqus` (không dry-run) |

### Cấu trúc

| Thư mục | Nội dung |
|---------|----------|
| `content/` | Bài, project, trang, ảnh, file tĩnh |
| `src/_data/` | `sites.js` (registry 3 site), `site.js` (site hiện tại), `profile.js` (hồ sơ dùng chung), rule redirect cũ |
| `src/_includes/` | Layout, partial dùng chung |
| `src/shared/`, `src/sites/<site>/` | Template chung (404, sitemap, robots, `_headers`, `_redirects`) và template riêng từng site |
| `lib/` | Logic có test: URL kiểu Hugo, shortcode, taxonomy, redirect, `sites/moves.js` (URL đã chuyển sang work/about), `cv/` (PDF), filter |
| `legacy/url-inventory.json` | Danh mục URL của blog cũ (đóng băng) — chuẩn cho `verify` |
| `legacy-domain/` | Pages project redirect `ngoclb.com` + `luongbaongoc.com` |
| `assets/fonts/` | Font OFL (Be Vietnam Pro) chỉ dùng cho CV PDF |
| `scripts/` | Công cụ dòng lệnh (migrate, verify, `fetch-popular`, `import-disqus`…) |
| `specs/001-hugo-to-eleventy/`, `specs/002-…/` | Spec, plan, contract, checklist release |
