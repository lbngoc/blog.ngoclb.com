# blog.ngoclb.com

Blog cá nhân của ngoclb — [Eleventy](https://www.11ty.dev/) 3 + Tailwind CSS 4 + Alpine.js, ảnh tối ưu bằng
`@11ty/eleventy-img`, deploy Cloudflare Pages. Thay thế blog Hugo cũ (`ngoclb.com`); mọi URL cũ vẫn trả 200 hoặc 301
đúng đích.

## 1. Chạy dev (viết bài, sửa giao diện)

Cần Node.js **≥ 24** (xem `.nvmrc`).

```sh
npm ci          # lần đầu
npm start       # http://localhost:8080 — tự reload khi sửa file
```

- Xem cả bài nháp: `DRAFTS=true npm start`
- Lần build đầu tối ưu khoảng 270 ảnh nên mất vài phút; các lần sau dùng cache `.cache/`, chỉ vài giây.
- Dev server **không** chạy `_redirects`/`_headers` — muốn thử redirect thì dùng preview ở bước 2.

## 2. Preview bản production dưới local

Build giống hệt Cloudflare Pages rồi chạy bằng `wrangler` (giả lập Pages: có `_redirects`, `_headers`, trang 404):

```sh
npm run build       # build _site/ + verify (fail nếu thiếu URL cũ, link gãy, SEO thiếu…)
npm run preview     # http://localhost:8788
```

Thử nhanh:

```sh
curl -sI http://localhost:8788/contact     # 301 → /about/
curl -sI http://localhost:8788/vultr-vps   # 302 → link affiliate
curl -sI http://localhost:8788/            # có X-Robots-Tag: noindex (mặc định)
npm run check:live -- --origin http://localhost:8788   # kiểm toàn bộ 422 URL cũ ⇒ "0 lỗi"
```

Preview như khi đã mở lập chỉ mục / bật GA4:

```sh
SITE_INDEXING=true GA4_ID=G-XXXXXXXXXX npm run build && npm run preview
```

### Preview redirect của domain cũ `ngoclb.com`

Thư mục `legacy-domain/` là Pages project thứ hai, chỉ làm redirect `ngoclb.com/*` → `blog.ngoclb.com/*` (1 bước) và
link affiliate đi thẳng tới đối tác. Cần đã chạy `npm run build` ở trên:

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

Kiểm trước khi push: `npm test && npm run build`.

## 4. Deploy lên Cloudflare Pages

Mỗi lần push nhánh `main` Pages tự build và deploy; mỗi PR có một bản preview `*.pages.dev` (tự `noindex`).

### Lần đầu — project blog

Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git** → chọn repo, rồi:

| Mục | Giá trị |
|-----|---------|
| Production branch | `main` |
| Build command | `npm run build` |
| Build output directory | `_site` |
| Environment variables | `NODE_VERSION=24`, `GA4_ID=G-…` (tuỳ chọn) |
| Custom domain | `blog.ngoclb.com` |

Chưa đặt `SITE_INDEXING` ⇒ site chạy thử, máy tìm kiếm không lập chỉ mục.

### Lần đầu — project domain cũ

Tạo thêm một Pages project từ **cùng repo**:

| Mục | Giá trị |
|-----|---------|
| Root directory | `legacy-domain` |
| Build command | `node build.mjs` |
| Build output directory | `public` |
| Environment variables | `NODE_VERSION=24` |

Thử trên URL `*.pages.dev` của nó trước; **chưa** gắn domain `ngoclb.com`.

### Chuyển hướng `ngoclb.com` khi domain cũ còn host trên Netlify

Trong lúc `ngoclb.com` vẫn chạy trên Netlify (repo Hugo `lbngoc/ngoclb.com`), chỉ cần thay file redirect của site cũ:

```sh
npm run build:blog                # cần _site/_redirects mới nhất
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

## Tham khảo

### Lệnh

| Lệnh | Việc |
|------|------|
| `npm start` | Dev server tại http://localhost:8080 |
| `npm run build` | Build `_site/` + `verify` |
| `npm run build:blog` | Chỉ build, không verify |
| `npm run preview` | Chạy `_site/` như Cloudflare Pages tại http://localhost:8788 |
| `npm run preview:legacy` | Chạy redirect domain cũ tại http://localhost:8789 |
| `npm test` | Unit test |
| `npm run verify` | Kiểm `_site/` đã build |
| `npm run check:live -- --origin <url>` | Kiểm toàn bộ URL cũ trên một site đang chạy |
| `npm run redirects:netlify` | Sinh `_redirects` cho site Hugo cũ trên Netlify (chuyển `ngoclb.com` sang blog) |
| `npm run inventory` / `npm run migrate` | Sinh lại danh mục URL / nội dung từ repo Hugo cũ (`../src`, chỉ đọc) — chỉ khi migrate lại |

### Biến môi trường

| Biến | Tác dụng |
|------|----------|
| `SITE_INDEXING=true` | Cho lập chỉ mục: `robots.txt` có `Sitemap`, bỏ `noindex`. Mặc định **tắt** |
| `GA4_ID=G-XXXXXXXXXX` | Bật Google Analytics 4 (sai định dạng ⇒ cảnh báo, bỏ qua) |
| `DRAFTS=true` | Build cả bài nháp |

### Cấu trúc

| Thư mục | Nội dung |
|---------|----------|
| `content/` | Bài, project, trang, ảnh, file tĩnh |
| `src/_data/` | Cấu hình site (`site.js`: menu, social, domain…), rule redirect cũ |
| `src/_includes/`, `src/pages/`, `src/feeds/` | Layout, partial, trang danh sách, RSS/sitemap/robots/_headers |
| `lib/` | Logic có test: URL kiểu Hugo, shortcode, taxonomy, redirect, filter |
| `legacy/url-inventory.json` | Danh mục URL của blog cũ (đóng băng) — chuẩn cho `verify` |
| `legacy-domain/` | Pages project redirect `ngoclb.com` → `blog.ngoclb.com` |
| `specs/001-hugo-to-eleventy/` | Spec, plan, contract, checklist release |
