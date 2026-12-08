# Contract — URL, redirect, file công khai

Giao diện "công khai" của site là tập URL. Contract này là thứ `npm run verify` và `scripts/check-live.mjs` kiểm.

## 1. Trang (200, `text/html`)

| Pattern | Nội dung | Ghi chú |
|---------|----------|---------|
| `/` , `/page/{n}/` | Danh sách bài, 10/trang | `/page/1/` → 301 `/` |
| `/{YYYY}/{MM}/{slug}/` | Bài | YYYY/MM theo chuỗi `date` gốc |
| `/{YYYY}/{MM}/{slug}/{file}` | Tài nguyên bundle gốc | passthrough |
| `/project/{slug}/` | Project | |
| `/portfolio/` | Lưới project | |
| `/about/` | About | |
| `/{tax}/` | Danh sách term, `tax ∈ {categories, tags, series, technologies, authors}` | luôn sinh, kể cả rỗng (`/series/`) |
| `/{tax}/{term}/` | Mục gắn term | |
| `/404.html` | Trang 404 (Pages tự trả với mã 404) | |

Mọi trang: kết thúc `/`, chữ thường trừ khi slug cũ có ký tự khác (inventory là chuẩn).

## 2. File máy đọc

| Path | Loại | Ghi chú |
|------|------|---------|
| `/index.xml` | RSS 2.0 | 20 bài mới nhất, link tuyệt đối `https://blog.ngoclb.com` (giữ path feed cũ) |
| `/sitemap.xml` | Sitemap | chỉ trang 200 chuẩn, không nháp, không URL redirect |
| `/robots.txt` | | `SITE_INDEXING=true` ⇒ `Allow: /` + `Sitemap:`; ngược lại không có dòng `Sitemap` |
| `/ads.txt`, `/favicon.ico`, `/favicon-16x16.png`, `/favicon-32x32.png`, `/apple-touch-icon.png`, `/android-chrome-{192x192,512x512}.png`, `/manifest.json` | static | giữ path cũ |
| `/images/**` | ảnh gốc | giữ path cũ |
| `/img/**` | ảnh tối ưu | hash, `Cache-Control: public, max-age=31536000, immutable` |
| `/assets/**` | CSS/JS | hash hoặc query version, immutable |

## 3. Redirect trên `blog.ngoclb.com` (`_redirects`)

Thứ tự trong file (rule đầu khớp thắng):

1. **legacy** — 17 rule từ `static/_redirects` cũ, nguyên văn (đích ngoài, `:splat` giữ nguyên; status mặc định 302); 2 rule nội bộ `/sitemap_index.xml` và
   `/categories/devtools` ghi rõ `301`.
2. **alias** — `{alias}` và `{alias}/` → trang chuẩn, 301. Gồm alias bài, project, `/contact/` → `/about/`,
   `/about-us/` → `/authors/ngoclb/`, `/tags/developer-tools/` → `/tags/devtools/`.
3. **section** — `/post/`, `/posts/`, `/articles/`, `/blog/`, `/showcase/`, `/showcases/`, `/docs/` → `/`;
   `/projects/`, `/project/` → `/portfolio/`; 301.
4. **feed** — `/:section/index.xml`, `/:tax/:term/index.xml` → `/index.xml`, 301.

Bất biến (verify kiểm):

- R-1: đích nội bộ của mọi rule là trang 200 có thật (không chain, không loop).
- R-2: `from` không trùng nhau; không `from` nào trùng một trang 200 có thật — term trùng `from` của rule cũ (vd.
  `/categories/devtools/`) không được sinh trang (rule cũ thắng).
- R-3: static rule < 2.000, dynamic rule < 100.

## 4. Redirect domain cũ (Pages project `ngoclb-legacy`, thư mục `legacy-domain/`)

Gắn custom domain `ngoclb.com` và `www.ngoclb.com`; một Pages Function xử lý mọi request:

| Nguồn | Đích | Mã | Số bước |
|-------|------|----|---------|
| path khớp rule cũ có đích ngoài (vd. `/vultr-vps`, `/namesilo/*`, `/envato/*`) | URL đối tác (thay `:splat`, giữ query) | 302 | 1 |
| mọi path khác (kể cả `/`, alias, `/sitemap_index.xml`) | `https://blog.ngoclb.com/<path>?<query>` | 301 | 1 (+1 nếu bản thân path là alias trên blog) |

Bảng rule sinh từ `src/_data/legacyRedirects.js` (cùng nguồn với `_redirects` của blog). Path cũ là alias (vd.
`/contact/`) đi 2 bước: domain cũ → `blog.ngoclb.com/contact/` → `/about/` — để tránh, Function nạp thêm bảng alias
(`alias → URL chuẩn`) sinh từ `_site/_redirects` lúc build và redirect thẳng tới URL chuẩn ⇒ **mọi URL cũ 1 bước**.

## 5. Header (`_headers`)

- `/*`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: interest-cohort=()`; khi `SITE_INDEXING≠true` thêm `X-Robots-Tag: noindex`.
- `/img/*`, `/assets/*`: cache immutable 1 năm.

## 6. Thẻ trong `<head>` mỗi trang HTML

`<html lang>` = `lang` trang; `<title>`; `meta description`; `link rel=canonical` tuyệt đối `https://blog.ngoclb.com…`;
`meta robots` (chỉ khi indexing tắt: `noindex, nofollow`); `og:title|description|url|image|type|locale|site_name`;
`twitter:card=summary_large_image`; `link rel=alternate type=application/rss+xml href=/index.xml`; JSON-LD:

| Trang | `@type` |
|-------|---------|
| `/` | `WebSite` (+ `Person` tác giả) |
| bài | `BlogPosting` {headline, datePublished, dateModified, author, image, mainEntityOfPage, inLanguage} + `BreadcrumbList` |
| project | `CreativeWork` + `BreadcrumbList` |
| list/term | `CollectionPage` + `BreadcrumbList` |

GA4: chỉ khi `GA4_ID` hợp lệ — `<script async src="https://www.googletagmanager.com/gtag/js?id=…">` + config.
