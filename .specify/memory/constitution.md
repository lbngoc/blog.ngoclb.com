# blog.ngoclb.com Constitution

## Core Principles

### I. Không mất nội dung, không gãy link
Mọi bài / trang / ảnh của blog Hugo cũ (`../src/`) phải có mặt ở site mới. Mọi URL cũ `ngoclb.com/<path>` và
`blog.ngoclb.com/<path>` đã chuyển phải trả 301 **một bước** tới đích cuối trên `blog.ngoclb.com`, `work.ngoclb.com` hoặc
`about.ngoclb.com` (bài viết vẫn giữ nguyên path, gồm permalink `/:year/:month/:slug/`; portfolio/project/technologies
sang work, about/contact sang about). Ngoại lệ duy nhất, chỉ trên host `ngoclb.com` / `www.ngoclb.com`:
gốc `/` (cùng `/index.html`) là trang hub và `/robots.txt`, `/sitemap.xml` là bản riêng của hub (200, không redirect);
mọi path khác của các domain cũ (kể cả `luongbaongoc.com/`) giữ quy tắc trên. Không tạo chuỗi chuyển hướng. Mất bài hoặc link 404 là lỗi
chặn release.

### II. Mobile-first & hiệu năng
Thiết kế từ màn hình nhỏ trước. Core Web Vitals xanh (LCP < 2.5s, CLS < 0.1, INP < 200ms) trên mobile. JS tối thiểu:
blog / work / about chỉ dùng Alpine.js cho tương tác; không framework nặng (React, Vue, Svelte). Hub `ngoclb.com` giữ
nhỏ gọn nhất có thể: vanilla JS, không Alpine, không dependency runtime bên ngoài (thư viện, CDN, font ngoài); script chỉ
để trang trí / progressive enhancement — tắt JS vẫn đủ nội dung và link — và tôn trọng `prefers-reduced-motion`. Ảnh luôn qua `@11ty/eleventy-img` (AVIF/WebP +
fallback, `width`/`height`, lazy-load trừ ảnh LCP), xuất thẳng vào output build để Cloudflare Pages phục vụ.

### III. Một nguồn duy nhất (DRY)
Giao diện từ design token Tailwind + component/partial dùng chung; không copy biến thể song song. Dữ liệu site
(menu, social, thông tin tác giả) ở `_data/`, không hardcode trong template.

### IV. SEO-first
Mỗi trang có title/description/canonical theo domain của chính site (`blog.`, `work.`, `about.ngoclb.com`; hub là `ngoclb.com`), Open Graph,
structured data theo loại trang (`BlogPosting`, `BreadcrumbList`, `WebSite`, `CreativeWork`, `CollectionPage`,
`ProfilePage`/`Person`), sitemap mỗi site; RSS/Atom feed chỉ ở blog. Canonical và redirect không được tạo chuỗi chuyển
hướng.

### V. Đơn giản & dễ viết bài
Bài viết là Markdown + front matter tương thích nội dung cũ; thêm bài mới không cần sửa code. Ưu tiên giải pháp
sẵn của 11ty / plugin chính thức trước khi tự viết.

## Ràng buộc kỹ thuật

- Eleventy (bản ổn định mới nhất) + Nunjucks, TailwindCSS, Alpine.js (trừ hub — xem II), Node `>=24`.
- Một repo, nhiều site (blog / work / about / hub) chọn bằng biến `SITE` lúc build; output `_site/<site>/`; hub được
  đưa vào project domain cũ `legacy-domain/`.
- Deploy Cloudflare Pages; redirect / header bằng `_redirects` / `_headers` hoặc Pages Functions.
- Có dark mode cho mọi component; khả năng truy cập WCAG 2.1 AA.

## Quy trình

Spec theo spec-relay (CLAUDE.md §Speckit). Thay đổi giao diện kiểm trên mobile + desktop, light + dark trước khi PR.

## Governance

Constitution thắng mọi tài liệu khác; sửa đổi cần ghi lý do và tăng version.

**Lý do sửa 1.1.0** (spec 003): blog tách thành 3 site cùng codebase (blog / work / about). Nguyên tắc I đổi từ "mọi URL
→ blog giữ path" sang "một bước tới đích cuối trên 3 site"; nguyên tắc IV đổi canonical/structured data/RSS theo từng
site; ràng buộc kỹ thuật thêm mô hình một repo nhiều site.

**Lý do sửa 1.2.0** (spec 004): `ngoclb.com/` thành trang hub thay vì redirect về blog (ngoại lệ có chủ đích của
nguyên tắc I, chỉ gồm `/`, `/index.html`, `/robots.txt`, `/sitemap.xml` trên host `ngoclb.com`/`www`); hub được dùng vanilla JS không dependency để giữ nhỏ gọn (nguyên tắc II);
canonical hub là `ngoclb.com` (nguyên tắc IV); thêm hub vào mô hình nhiều site.

**Version**: 1.2.0 | **Ratified**: 2026-12-08 | **Last Amended**: 2026-12-14
