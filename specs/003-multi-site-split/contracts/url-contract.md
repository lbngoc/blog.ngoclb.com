# Contract — URL & redirect của 3 site (thay thế các mục tương ứng của `specs/001-hugo-to-eleventy/contracts/url-contract.md`)

Đây là thứ `verify --site <s>`, `test/` và `scripts/check-live.mjs` kiểm. Những gì không nhắc lại ở đây giữ nguyên contract 001.

## 1. blog.ngoclb.com

| Pattern | 200? | Ghi chú |
|---------|------|---------|
| `/`, `/page/{n}/` | 200 | chỉ bài viết, 12/trang; sidebar listing có "Recent work" |
| `/{YYYY}/{MM}/{slug}/` (+ file bundle) | 200 | như 001 |
| `/{tax}/`, `/{tax}/{term}/`, `tax ∈ {categories, tags, series, authors}` | 200 | chỉ card bài; sidebar có "Recent work" |
| `/index.xml` | 200 | RSS duy nhất trong 3 site |
| `/sitemap.xml`, `/robots.txt`, `/404.html`, static (`/ads.txt`, favicon…), `/images/**`, `/img/**` | 200 | sitemap không có project/portfolio/about/technologies |
| `/portfolio/`, `/project/`, `/projects/`, `/project/{slug}/`, `/technologies/`, `/technologies/{term}/`, `/about/`, `/contact/` | **không** | xem §4 |

## 2. work.ngoclb.com

| Pattern | Ghi chú |
|---------|---------|
| `/` | Timeline project (mới → cũ), lọc technology, hộp thoại; JSON-LD `WebSite` + `CollectionPage`/`ItemList` |
| `/{slug}/` (25) | Trang project, canonical chính nó; hộp thoại trên `/` đổi địa chỉ thành `/{slug}/`, đóng ⇒ `/` |
| `/technologies/` | Danh sách technology + số project (CollectionPage) |
| `/technologies/{term}/` | Project dùng technology đó |
| `/sitemap.xml`, `/robots.txt`, `/404.html`, favicon, `/images/**`, `/img/**` | Không có `/index.xml` |

Slug dành riêng (build lỗi nếu project dùng): `technologies`, `404`, `img`, `images`, `assets`, `sitemap.xml`, `robots.txt`,
`_redirects`, `_headers`, `cv.pdf`.

## 3. about.ngoclb.com

| Pattern | Ghi chú |
|---------|---------|
| `/` | Trang hồ sơ; JSON-LD `ProfilePage` + `Person` (`@id` `https://about.ngoclb.com/#person`) |
| `/cv.pdf` | `application/pdf`, sinh lúc build từ cùng dữ liệu |
| `/sitemap.xml` (chỉ `/`), `/robots.txt`, `/404.html`, favicon, ảnh chân dung | Path khác ⇒ 404 |

## 4. Redirect trên blog (`_site/blog/_redirects`) — 301, một bước, giữ query

Thứ tự nhóm: legacy (18, giữ nguyên) → **moves** → alias → section → feed. Mỗi rule `moves` có biến thể có và không `/` cuối.

| Từ | Tới |
|----|-----|
| `/portfolio/`, `/project/`, `/projects/` | `https://work.ngoclb.com/` (query giữ nguyên: `/portfolio/?tech=php` → `work/?tech=php`) |
| `/project/{slug}/` | `https://work.ngoclb.com/{slug}/` |
| `/project/tilray-ca-landing-page/` | `https://work.ngoclb.com/tilray-ca/` |
| `/project/tittles-for-parents-landing-page/` | `https://work.ngoclb.com/tittles-for-parents/` |
| `/project/wp-please-wait/` | `https://work.ngoclb.com/wp-pleasewait/` |
| `/technologies/` | `https://work.ngoclb.com/technologies/` |
| `/technologies/{term}/` (mọi term hiện có; inventory: 27) | `https://work.ngoclb.com/technologies/{term}/` |
| `/about/`, `/contact/` | `https://about.ngoclb.com/` |

Bất biến (verify): `from` duy nhất; `from` không trùng trang 200; đích tương đối tồn tại trong blog; đích tuyệt đối thuộc
work/about tồn tại trong `_site/<site>/` khi output đó có mặt; không đích nào là `from` của rule khác.

Work và about không có rule nội bộ (file `_redirects` có thể rỗng).

## 5. ngoclb.com / www.ngoclb.com (Pages project `ngoclb-legacy`) — luôn 1 bước

| Path | Kết quả |
|------|---------|
| rule affiliate (`/vultr-vps`, `/namesilo/*`, …) | 302 URL đối tác (như cũ) |
| rule nội bộ cũ (`/sitemap_index.xml`, `/categories/devtools`) | 301 `https://blog.ngoclb.com/…` |
| path có trong bảng alias (mọi rule 301 tĩnh của blog: alias bài, term, **moves**) | 301 đích tuyệt đối của rule (blog / work / about) |
| mọi path khác (vd bài `/{YYYY}/{MM}/{slug}/`) | 301 `https://blog.ngoclb.com/{path}?{query}` |

Ví dụ: `ngoclb.com/project/auto-rater/` → `https://work.ngoclb.com/auto-rater/`; `ngoclb.com/contact` →
`https://about.ngoclb.com/`; `ngoclb.com/technologies/wordpress/` → `https://work.ngoclb.com/technologies/wordpress/`.
`/` giữ hành vi hiện tại cho tới spec 004.

## 6. luongbaongoc.com / www.luongbaongoc.com (cùng project `ngoclb-legacy`) — chỉ redirect, 301, giữ query

| Path | Tới |
|------|-----|
| `/<repo>` hoặc `/<repo>/…`, `repo ∈ legacy-domain/app-repos.js` (hiện `ionic-pos-app`, `releases-catalog`, `simple-layout-app-release-packages`, `website-templates`) | `https://apps.ngoclb.com/<repo>/…` (nguyên path; `/<repo>` không `/` ⇒ thêm `/`) |
| `/CV_NgocLB_202104.pdf` | `https://about.ngoclb.com/cv.pdf` |
| mọi path khác (gồm `/`) | `https://about.ngoclb.com/` |

`apps.ngoclb.com` = custom domain GitHub Pages của tài khoản (ngoài repo này); `apps.ngoclb.com/<repo>/` phải 200 khi kiểm live.

## 7. Header theo site

`_headers` mỗi site giống hiện tại (nosniff, referrer, `X-Robots-Tag: noindex` khi `SITE_INDEXING` ≠ `true`, cache immutable
`/img/*`, `/assets/*`). About thêm `/cv.pdf` → `Content-Disposition: inline; filename="NgocLuong-CV.pdf"`.
