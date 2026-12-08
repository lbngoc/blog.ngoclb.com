# blog.ngoclb.com

Blog cá nhân của ngoclb — [Eleventy](https://www.11ty.dev/) 3 + Tailwind CSS 4 + Alpine.js, ảnh tối ưu bằng
`@11ty/eleventy-img`, deploy Cloudflare Pages. Thay thế blog Hugo cũ (`ngoclb.com`); mọi URL cũ vẫn trả 200 hoặc 301
đúng đích.

## Yêu cầu

- Node.js **≥ 24** (`.nvmrc`)
- `npm ci`

## Lệnh

| Lệnh | Việc |
|------|------|
| `npm start` | Dev server (`eleventy --serve` + Tailwind watch) tại http://localhost:8080 |
| `DRAFTS=true npm start` | Hiện cả bài `draft: true` |
| `npm run build` | Build `_site/` rồi chạy `verify` (chặn khi thiếu URL cũ, link gãy, redirect sai, SEO thiếu) |
| `npm run build:blog` | Chỉ build, không verify |
| `npm test` | Unit test (`node --test`) |
| `npm run verify` | Kiểm `_site/` đã build |
| `npm run inventory` / `npm run migrate` | Sinh lại `legacy/url-inventory.json` / nội dung `content/` từ repo Hugo cũ (`../src`, chỉ đọc) — chỉ dùng khi migrate lại |
| `npm run check:live -- --origin <url>` | Kiểm toàn bộ URL cũ trên một origin đang chạy (vd. `npx wrangler pages dev _site`) |

Build lần đầu tối ưu ~270 ảnh nên chậm (vài phút); `.cache/` giữ kết quả cho các lần sau.

## Viết bài mới

Không cần sửa code. Đặt file Markdown vào `content/posts/`:

```text
content/posts/ten-bai.md              # bài đơn
content/posts/ten-bai/index.md        # bài có ảnh/tài nguyên đi kèm (đặt chung thư mục)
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

URL bài = `/YYYY/MM/<slug>/`, `slug` mặc định từ tiêu đề. Front matter sai kiểu, thiếu `title`/`date`, ảnh không
tồn tại hay shortcode lạ đều làm build lỗi kèm tên file. Chi tiết trường, shortcode (`codepen`, `youtube`, `figure`,
`highlight`…) và Markdown hỗ trợ: [`specs/001-hugo-to-eleventy/contracts/content-schema.md`](specs/001-hugo-to-eleventy/contracts/content-schema.md).

## Cấu trúc

| Thư mục | Nội dung |
|---------|----------|
| `content/` | Bài, project, trang, term, ảnh, file tĩnh (đã migrate từ Hugo) |
| `src/_data/` | Cấu hình site (`site.js`: menu, social, domain…), rule redirect cũ |
| `src/_includes/`, `src/pages/`, `src/feeds/` | Layout, partial, trang danh sách, RSS/sitemap/robots/_headers |
| `lib/` | Logic thuần có test: URL tương thích Hugo, shortcode, taxonomy, redirect, filter |
| `legacy/url-inventory.json` | Danh mục URL của blog cũ (đóng băng) — chuẩn cho `verify` |
| `legacy-domain/` | Pages project thứ hai redirect `ngoclb.com` → `blog.ngoclb.com` (xem README trong đó) |
| `specs/001-hugo-to-eleventy/` | Spec, plan, contract, checklist release |

## Biến môi trường

| Biến | Tác dụng |
|------|----------|
| `SITE_INDEXING=true` | Cho phép lập chỉ mục: `robots.txt` có `Sitemap`, bỏ `noindex`/`X-Robots-Tag`. Mặc định **tắt** (site đang thử, chưa chuyển domain) |
| `GA4_ID=G-XXXXXXXX` | Bật Google Analytics 4 (sai định dạng ⇒ cảnh báo và bỏ qua) |
| `DRAFTS=true` | Xuất bản cả bài nháp |

## Deploy (Cloudflare Pages)

| Mục | Giá trị |
|-----|---------|
| Build command | `npm run build` |
| Output directory | `_site` |
| Env | `NODE_VERSION=24`, `GA4_ID`, (`SITE_INDEXING=true` chỉ khi chuyển domain) |

`_site/_redirects` và `_site/_headers` do build sinh. Các bước chuyển domain: `specs/001-hugo-to-eleventy/quickstart.md`
(§4–5) và `specs/001-hugo-to-eleventy/checklists/release.md`.
