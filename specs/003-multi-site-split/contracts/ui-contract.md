# Contract — giao diện dùng chung, "Recent work", about, theme

Giữ mọi ràng buộc constitution: mobile-first, dark mode cho mọi component, WCAG 2.1 AA, CWV xanh, chỉ Alpine.js.

## 1. Header (mọi site)

- Logo `⌈ ngoclb ⌋` → `{{ site.origin }}/` của site hiện tại.
- Menu (desktop + mobile, cùng dữ liệu): Blog, Work, About — `href` tuyệt đối `https://<site>.ngoclb.com/`. Mục của site hiện
  tại: `aria-current="page"` khi đang ở trang chủ site, ngược lại `aria-current="true"`; kiểu chữ đậm + nền nhạt (cùng token,
  đủ tương phản ở light/dark). Theme toggle giữ nguyên vị trí.

## 2. Footer (mọi site)

- Dòng tagline: "Developer. Mostly vibe-coding at home these days."
- Icon: Email, GitHub, LinkedIn, Stack Overflow (từ `profile.social`); RSS chỉ khi `site.feed`.
- Bản quyền: `Copyright © 2008–{năm}, ⌈ ngoclb ⌋ by <a href="https://about.ngoclb.com/">Ngoc Luong</a>.`

## 3. "Recent work" (blog — sidebar mọi trang listing, không ở trang bài)

```html
<section data-widget="recent-work" aria-labelledby="recent-work-title">
  <h2 id="recent-work-title">Recent work</h2>
  <ul>
    <li><a href="https://work.ngoclb.com/<slug>/"> [thumb 64×48 nếu có ảnh] Tên project · Năm
        <span aria-hidden="true">↗</span><span class="sr-only">(opens work.ngoclb.com)</span></a></li>   × 3
  </ul>
  <a href="https://work.ngoclb.com/">All work ↗</a>
</section>
```

- 3 project mới nhất theo `date`; ảnh đầu tiên qua image transform (lazy, có `width`/`height`, `alt=""` vì tên đã có chữ);
  không ảnh ⇒ chỉ chữ. Vị trí: sau categories/series, trước popular; mobile theo luồng sidebar hiện có (sau nội dung).
- Không mở tab mới (`target` không đặt).

## 4. Theme (mọi site)

- Cookie `theme=light|dark; Path=/; Max-Age=31536000; SameSite=Lax` + `Secure` khi trang là `https:` + `Domain=ngoclb.com` khi host thuộc
  `ngoclb.com`. Không cookie ⇒ theo `prefers-color-scheme`.
- Script inline trong `<head>` (trước CSS): đọc cookie → nếu không có, đọc `localStorage.theme` (cũ) ⇒ ghi cookie, xoá key →
  áp class `dark`. Mọi thao tác trong `try`.
- Toggle 3 trạng thái giữ nguyên (system → light → dark); system ⇒ xoá cookie (cùng Domain).
- giscus nhận theme qua `postMessage` như 002.

## 5. Work

- `/`: giữ nguyên giao diện và hành vi trang portfolio hiện tại (spec 002 + spec 005) — thanh năm, bộ lọc technology gọn (top 8,
  "+N more" → `/technologies/`), dòng trạng thái "Tech · N projects ✕", đồng bộ `?tech=<slug>` + Back/Forward, script inline
  chống nháy, card feed, hộp thoại. Chỉ đổi: `permalink: /`, H1 "Work", description. Hộp thoại pushState `/<slug>/`, đóng ⇒
  `/` (giữ `?tech=` nếu có).
- Link lọc cũ `blog.ngoclb.com/portfolio/?tech=php` → 301 `https://work.ngoclb.com/?tech=php` ⇒ mở sẵn bộ lọc PHP.
- `/<slug>/`: như trang project 002; link quay lại "← All work" → `/`; khu bình luận dùng `commentTerm`.
- `/technologies/…`: listing card project (`project-card.njk`), không sidebar blog.
- `404`: xem §8.

## 6. About (một trang, các khối theo thứ tự, mỗi khối `data-section`)

| `data-section` | Nội dung | Ẩn khi |
|----------------|----------|--------|
| `intro` | Ảnh, tên (H1), role, tagline, đoạn giới thiệu (`content/about/index.md`), nút "Download CV (PDF)" → `/cv.pdf` | không bao giờ |
| `now` | "What I'm doing now" — có chuyện code cùng Claude Code Max | rỗng |
| `skills` | nhóm kỹ năng (chip) | rỗng |
| `experience` | mốc dọc: năm, vai trò, nơi làm, tóm tắt, link project → work ↗ | rỗng |
| `uses` | công cụ / setup theo nhóm | rỗng |
| `contact` | email + social, link "Read the blog" / "See my work" | không bao giờ |

Bố cục một cột (`max-w-3xl`), mobile-first; in (`@media print`) gọn. Không bình luận, không sidebar.

## 7. Title & meta

`<title>`: `{title} · ngoclb`; trang chủ: `Blog · ngoclb`, `Work · ngoclb`, `About · ngoclb`. `og:site_name`:
`ngoclb · {Name}`. `<link rel="alternate" type="application/rss+xml">` chỉ trên blog.

## 8. Trang 404 theo site

| Site | Nội dung ngoài thông báo + link về `/` |
|------|----------------------------------------|
| blog | như hiện tại: bài mới + tag phổ biến |
| work | 5 project mới nhất (link `/<slug>/`) + link `/technologies/` |
| about | link "Read the blog" → blog, "See my work" → work (không danh sách) |
