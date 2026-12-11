# Data model — 002

Mọi dữ liệu là file trong repo hoặc trạng thái phía trình duyệt; không có database.

## 1. View preference (trình duyệt)

| Trường | Kiểu | Ràng buộc |
|--------|------|-----------|
| `localStorage["view"]` | string | `"grid"` \| `"list"`; giá trị khác/không có ⇒ `grid` |
| `<html data-view>` | attribute | đặt bởi script inline trước khi vẽ; chỉ đặt khi `list` (vắng mặt = grid) |

Chuyển trạng thái: `grid ⇄ list` qua `viewToggle.toggle()`; ghi lỗi (`QuotaExceeded`, `SecurityError`) bị nuốt ⇒ chỉ đổi
attribute trong phiên.

## 2. Post front matter (bổ sung)

| Trường | Kiểu | Ràng buộc |
|--------|------|-----------|
| `featured` | boolean | tuỳ chọn; mặc định `false`; `true` ⇒ ghim đầu khối Popular. Validate trong `lib/validate-front-matter.js` (không phải boolean ⇒ lỗi build) |

Không đổi trường nào khác (contract `specs/001-hugo-to-eleventy/contracts/content-schema.md` vẫn hiệu lực).

## 3. Project front matter (dùng lại)

| Trường | Dùng cho |
|--------|----------|
| `title`, `date`, `technologies`, `preview` | card feed + chi tiết |
| `images[]` | gallery card (tối đa 4 ô, ô cuối "+N") + carousel |
| `summary` | tuỳ chọn mới; thiếu ⇒ `excerpt(templateContent, 40)`; hiển thị `line-clamp-3` |
| `type` | tuỳ chọn; chuỗi ngắn, vd. `"WordPress theme"`, `"Mobile app"`, `"Web app"` |
| `role` | tuỳ chọn; chuỗi; **chỉ chủ site điền** |
| `client` / `industry` | tuỳ chọn; chuỗi; **chỉ chủ site điền** |
| `status` | tuỳ chọn; `"live"` \| `"offline"` \| `"archived"`; giá trị khác ⇒ lỗi build; `offline`/`archived` ⇒ ẩn link live site |
| `highlights` | tuỳ chọn; mảng 2–5 chuỗi; không phải mảng chuỗi ⇒ lỗi build |

Hiển thị (R12/R13): summary → lead; "Project info" `<dl>` = Year · Type · Role · Client/Industry · Stack · Status (dòng trống
ẩn); highlights → `<ul>`. Nguồn bản nháp: chỉ mô tả + công nghệ + năm + kết quả kiểm tra link (R13).

## 4. Popular snapshot — `src/_data/popular.json`

Schema: [contracts/popular-snapshot.md](contracts/popular-snapshot.md). Quan hệ: `items[].path` → (alias map) → `post.url`.

Derived `popularPosts` (build): `Post[]`, ≤ 5, thứ tự = ghim (mới nhất trước) rồi `views` giảm dần; không trùng; chỉ bài
công khai.

## 5. Sidebar view-models (build-time, `lib/collections/sidebar.js`)

| Hàm | Vào | Ra | Quy tắc |
|-----|-----|----|---------|
| `sidebarCategories(taxonomies)` | taxonomies | `Term[]` | mọi category, `items.length` desc, rồi `name` |
| `seriesList(taxonomies)` | taxonomies | `{ term, count }[]` | series có ≥ 2 bài công khai |
| `topTags(taxonomies, {min:3,max:10})` | taxonomies | `Term[]` | tag có ≥ 3 mục, desc |
| `popularPosts(posts, snapshot, aliasMap, {max:5})` | | `Post[]` | §4 |
| `relatedPosts(posts, page, {max:3})` | | `Post[]` | điểm = 3×tag chung + 1×category chung; loại chính bài + cùng series; bù bài mới nhất tới đủ 3 |
| `seriesProgress(posts, page)` | | `{ name, index, total, prev, next } \| null` | null khi series < 2 bài |

## 6. Comments config — `site.comments`

| Trường | Ví dụ | Ràng buộc |
|--------|-------|-----------|
| `provider` | `"giscus"` | chỉ `giscus`; `null`/thiếu ⇒ tắt bình luận |
| `repo` | `"lbngoc/blog.ngoclb.com"` | repo **public**, Discussions bật (đã làm), app giscus cài |
| `repoId`, `categoryId` | `"R_kgDOWLeCnA"`, `"DIC_…"` | `categoryId` có sau khi tạo category `Comments`; thiếu ⇒ tắt, build không lỗi |
| `category` | `"Comments"` | category kiểu Announcement |
| `mapping` / `strict` | `"specific"` / `true` | term = `page.url` |
| `reactions`, `inputPosition`, `lang` | `true`, `"top"`, `"en"` | |
| `site.commentsEnabled` (getter) | `true` | `!!(provider && repoId && categoryId)`; false ⇒ không render khu bình luận |

## 7. Comment thread (GitHub Discussion)

| Thuộc tính | Giá trị |
|------------|---------|
| title | `page.url` (vd. `/2022/07/fish-shell-abbr/`) |
| body | link bài tuyệt đối + `<!-- sha1: {sha1(page.url)} -->` |
| category | `Comments` |

## 8. Imported comment

Schema body + idempotency: [contracts/disqus-import.md](contracts/disqus-import.md).

| Trường nguồn (Disqus XML) | Đích |
|---------------------------|------|
| `post@dsq:id` | marker `<!-- disqus-id: … -->` (khoá chống trùng) |
| `thread → link` | pathname → URL bài (qua `_site/_redirects`) |
| `author/name` | dòng đầu body (không email, không username) |
| `createdAt` | `YYYY-MM-DD` trong body; thứ tự đăng |
| `message` (HTML) | Markdown (turndown), `@` vô hiệu hoá |
| `parent@dsq:id` | `replyToId` = comment cấp 1 của tổ tiên; cấp ≥ 3 thêm dòng `> replying to **{parent}**` |
| `isDeleted`/`isSpam` = true | bỏ |
