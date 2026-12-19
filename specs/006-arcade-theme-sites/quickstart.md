# Quickstart: kiểm spec 006

## 0. Điều kiện

- Spec 004 (gồm Phase 11) đã merge (đã xác nhận); nhánh 006 trên `origin/main`; các điểm vào ở research R1 có đủ.
- Node ≥ 24, `npm ci`. Chrome (headless) cho ảnh chụp; ImageMagick `compare` (tuỳ chọn).

## 1. Mốc trước spec (chạy một lần, trước khi sửa code)

```sh
git worktree add ../blog-wt-base-006 origin/main   # hoặc đo ngay trên nhánh trước commit code đầu tiên && cd ../blog-wt-base-006 && npm ci
npm run build:blog && npm run build:work && npm run build:about
for s in blog work about; do node ../blog-wt-feat-006-arcade-theme-sites/scripts/seo-snapshot.mjs _site/$s > /tmp/base-$s.json; gzip -9c _site/$s/assets/main.css | wc -c; done
```

Ghi 3 số gzip vào `BASE` trong `lib/verify-arcade.js`. Chụp ảnh mốc theo §4 (vùng đọc). (`seo-snapshot.mjs` là file
mới của 006 — chạy bằng đường dẫn từ worktree 006.) Xoá worktree tạm khi xong (`git worktree remove`).

## 2. Build + kiểm tự động

```sh
npm test && npm run build          # gồm verify:blog|work|about (nhóm arcade) + verify:hub + legacy:check
for s in blog work about; do node scripts/seo-snapshot.mjs _site/$s > /tmp/new-$s.json; diff /tmp/base-$s.json /tmp/new-$s.json && echo "$s SEO ✓"; done
```

Kỳ vọng: test xanh; dòng `arcade ✓` cho 3 site với số đo CSS ≤ mốc + 4096 B, font ≤ 16 384 B; 3 diff rỗng (SC-005, SC-007).

## 3. Xem trực tiếp (mobile 360 + 1280 px, light + dark)

`npm run dev:blog` (rồi `dev:work`, `dev:about`) — hoặc `npm run preview:<s>` sau build.

| Trang | Kiểm |
|-------|------|
| blog `/`, `/page/2/`, `/tags/`, `/tags/javascript/` | lưới nền; dòng `> cd /…` gõ 1 lần, con trỏ dừng sau ≤ 4 nhịp; card viền dày + bóng primary; hover / Tab nổi; bấm lún; chip tag; phân trang trang hiện tại "đã nhấn"; view-toggle đổi lưới ↔ list, nút đang chọn "đã nhấn" |
| work `/`, `/technologies/`, `/technologies/php/` | bóng / nhãn màu accent (dark: cam sáng); bộ lọc chip `aria-current` "đã nhấn" + ✓; `?tech=` + Back như spec 005; "View N screenshots" là nút arcade |
| about `/` | header / footer / nút theme màu trung tính; **không** lưới, không dòng lệnh |
| blog 1 bài dài (code + bảng + TOC + bình luận) | không lưới, không dòng lệnh; thân bài như trước; sidebar widget viền mảnh + `> popular`; nút chia sẻ arcade tĩnh |
| work 1 trang project | vùng nội dung như trước; chip công nghệ arcade |
| 404 | vỏ mới, không lưới |
| Hub | `npm run legacy:check` xanh; `git diff origin/main -- legacy-domain/public` chỉ khác chuỗi `?v=`; mở `npm run preview:legacy` light + dark — như trước (SC-009) |
| blog `/series/…`, `/authors/…` | như trang tag: lưới + dòng lệnh |
| blog bài có series | rail: TOC như cũ; khối series viền mảnh `> series`; share + back-to-top là nút arcade |
| about | nút "Download CV" nền trung tính kiểu arcade |

## 4. Vùng đọc không đổi (SC-002)

Chụp trước (mốc §1) và sau, 360 + 1280 px × light + dark, phần tử `article` (bài), nội dung project, nội dung about:

```sh
chrome --headless --window-size=360,4000 --screenshot=/tmp/post-360.png "http://localhost:8788/<bài>/?theme=light"
compare -metric AE /tmp/base-post-360.png /tmp/post-360.png /tmp/diff.png   # chỉ khác ở header/sidebar, không trong thân bài
```

(Dùng 3 bài mẫu: bài có code + bảng, bài nhiều ảnh, bài có TOC + bình luận.)

## 5. Khả năng truy cập & chế độ

| Kiểm | Cách | Kỳ vọng |
|------|------|---------|
| axe / Lighthouse a11y | DevTools trên `/`, 1 danh sách, 1 bài mỗi site | 0 critical / serious (SC-003); Lighthouse mobile không thấp hơn mốc |
| Bàn phím | Tab qua header, card, chip, phân trang, view-toggle, nút theme | focus thấy rõ, không bị bóng che; không thêm điểm Tab so với trước |
| Trình đọc màn hình (VoiceOver) | trang tag | h1 đọc 1 lần; không đọc `>`, `▶`, lệnh `cd`; `aria-current` / `aria-pressed` báo đúng |
| Giảm chuyển động | DevTools → Rendering → `prefers-reduced-motion: reduce` | 0 animation; dòng lệnh hiện đủ (SC-006) |
| Forced colors | Rendering → `forced-colors: active` | không bóng, không lưới; viền + focus thấy được |
| 320 px | DevTools 320 × 640, mở menu mobile | 0 cuộn ngang (SC-008) |
| CLS | Lighthouse mobile, cache trống, Slow 4G | CLS ≤ 0.1; font chưa kịp ⇒ font hệ thống, không nhảy (SC-004) |
| In | Ctrl+P trang bài | không bóng / lưới / dòng lệnh |
