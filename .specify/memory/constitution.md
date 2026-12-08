# blog.ngoclb.com Constitution

## Core Principles

### I. Không mất nội dung, không gãy link
Mọi bài / trang / ảnh của blog Hugo cũ (`../src/`) phải có mặt ở site mới. Mọi URL cũ `ngoclb.com/<path>` phải trả
301 tới `blog.ngoclb.com/<path>` tương ứng (giữ nguyên path, gồm permalink `/:year/:month/:slug/`). Mất bài hoặc link
404 là lỗi chặn release.

### II. Mobile-first & hiệu năng
Thiết kế từ màn hình nhỏ trước. Core Web Vitals xanh (LCP < 2.5s, CLS < 0.1, INP < 200ms) trên mobile. JS tối thiểu:
chỉ Alpine.js cho tương tác; không framework nặng (React, Vue, Svelte). Ảnh luôn qua `@11ty/eleventy-img` (AVIF/WebP +
fallback, `width`/`height`, lazy-load trừ ảnh LCP), xuất thẳng vào output build để Cloudflare Pages phục vụ.

### III. Một nguồn duy nhất (DRY)
Giao diện từ design token Tailwind + component/partial dùng chung; không copy biến thể song song. Dữ liệu site
(menu, social, thông tin tác giả) ở `_data/`, không hardcode trong template.

### IV. SEO-first
Mỗi trang có title/description/canonical (domain `blog.ngoclb.com`), Open Graph, structured data (`BlogPosting`,
`BreadcrumbList`, `WebSite`), sitemap, RSS/Atom feed. Canonical và redirect không được tạo chuỗi chuyển hướng.

### V. Đơn giản & dễ viết bài
Bài viết là Markdown + front matter tương thích nội dung cũ; thêm bài mới không cần sửa code. Ưu tiên giải pháp
sẵn của 11ty / plugin chính thức trước khi tự viết.

## Ràng buộc kỹ thuật

- Eleventy (bản ổn định mới nhất) + Nunjucks, TailwindCSS, Alpine.js, Node `>=24`.
- Deploy Cloudflare Pages; redirect / header bằng `_redirects` / `_headers` hoặc Pages Functions.
- Có dark mode cho mọi component; khả năng truy cập WCAG 2.1 AA.

## Quy trình

Spec theo spec-relay (CLAUDE.md §Speckit). Thay đổi giao diện kiểm trên mobile + desktop, light + dark trước khi PR.

## Governance

Constitution thắng mọi tài liệu khác; sửa đổi cần ghi lý do và tăng version.

**Version**: 1.0.0 | **Ratified**: 2026-12-08 | **Last Amended**: 2026-12-08
