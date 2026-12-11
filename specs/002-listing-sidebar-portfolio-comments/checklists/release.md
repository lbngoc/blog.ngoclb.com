# Release checklist — 002

## Baseline (main @ 9618b3d)

> Chưa đo: cần chạy Lighthouse mobile bằng tay (DevTools, throttling mặc định) trên bản build của `main` trước khi merge.

| Trang | Performance | Accessibility | LCP | CLS | TBT |
|-------|-------------|---------------|-----|-----|-----|
| `/` | | | | | |
| Bài dài (`/2017/12/css-timeline-examples-from-codepen/`) | | | | | |
| `/portfolio/` | | | | | |

## Sau thay đổi

Lighthouse 12 CLI, mobile (throttling mặc định), Chrome headless, trên **live** `blog.ngoclb.com` @ `ec80f17` (sau hotfix
PR #7), 2026-12-11. Best Practices 100, SEO 100 cả 3 trang.

| Trang | Performance | Accessibility | LCP | CLS | TBT |
|-------|-------------|---------------|-----|-----|-----|
| `/` | 98 | 100 | 1.9 s | 0.008 | 50 ms |
| Bài dài | 79–100 (3 lần: 83, 100, 79) | 100 | 1.4–3.9 s | 0 | 40 ms |
| `/portfolio/` | 97 | 100 | 1.9 s | 0.002 | 150 ms |

- Bài dài chưa ổn định: ở lần xấu ảnh LCP tải xong ~0.6 s nhưng "render delay" ~3.1 s (nghi do iframe CodePen chiếm
  luồng chính). Embed `codepen.io/jtholloran/embed/JuLjg` bị chặn (`ERR_BLOCKED_BY_RESPONSE`), có từ nội dung cũ.
- Lần đo trước hotfix (asset cũ trong cache): BP 75–96 do lỗi console; `/portfolio/` Perf 86, LCP 4.0 s (TTFB 1.1 s).
- Live check chức năng (Chrome headless): 0 lỗi JS trên `/`, bài dài, `/portfolio/`; toggle list/grid nhớ lựa chọn;
  dialog project mở và đổi URL; giscus nạp iframe. Chủ site đã tạo thử bình luận giscus trên live: OK.

### Sự cố cache asset (đã sửa, PR #7)

`/assets/*` cache `immutable` 1 năm nhưng tên file cố định ⇒ sau deploy PR #4, Cloudflare vẫn trả `main.js` của spec
001 (thiếu `viewToggle`, `commentsLoader`, `projectDialog`…): toggle, dialog portfolio, giscus không chạy. Sửa: build
gắn `?v=<hash nội dung>` vào mọi tham chiếu `/assets/` (`lib/fingerprint.js`), `verify` nhóm `cache` chặn khi thiếu.

## Việc ngoài repo (quickstart §0)

- [x] Repo `lbngoc/blog.ngoclb.com` public + bật Discussions (`repoId` `R_kgDOWLeCnA`)
- [x] Tạo category `Comments` (kiểu Announcement)
- [x] Cài GitHub App giscus cho repo; lấy `categoryId` và điền `site.comments.categoryId` trong `src/_data/site.js`
- [x] Commit `giscus.json` (gốc repo) lên nhánh mặc định
- [x] ~~Tài khoản bot + classic PAT `public_repo` (tạm đổi category `Comments` sang Open-ended khi import) → `GITHUB_TOKEN_BOT`~~ — không cần, xem kết quả export Disqus bên dưới
- [x] Export Disqus (XML, để ngoài repo) → `import:disqus --dry-run` — **không có gì để import** (2026-12-11, xem mục dưới)
- [x] Google Cloud: bật Analytics Data API, service account + khoá JSON; thêm SA vào GA4 quyền Viewer
- [x] Secrets `GA4_SA_KEY`, `GA4_PROPERTY_ID` trong repo; chạy tay workflow `popular-posts` lần đầu (`f766ce4`, github-actions[bot])
- [x] Cloudflare Pages có `GA4_ID` (spec 001) — live nạp `gtag` `G-R1CSXJS972`, chủ site xác nhận 2026-12-11

## Kết quả export Disqus (2026-12-11)

- File export: 326 thread, 5 bình luận trên 2 thread; 2 bình luận spam (script tự bỏ qua).
- `import:disqus --dry-run`: `to create 0`, `unmapped: 2`. Cả 2 bài có bình luận không có trong repo Hugo cũ (kể cả lịch
  sử git) nên không được migrate; URL trên `blog.ngoclb.com` trả 404 (còn bản Wayback 2021):
  - `/2017/09/10-best-free-portfolio-wordpress-themes` — 1 bình luận quảng cáo theme, không giữ.
  - `/2018/10/ibus-teni-bo-go-tieng-viet-moi-cho-linux-nam-2018` — 1 hỏi–đáp với tác giả (2018), không khôi phục bài.
- Kết luận: không import, không cần bot/PAT. File export không lưu vào repo (chứa email người bình luận).

## Kiểm tay còn lại

- [ ] Baseline Lighthouse (mục trên) — đo trên bản build của `main`
- [ ] Lighthouse sau thay đổi: Performance ≥ 90, không thấp hơn baseline, LCP < 2.5s, CLS < 0.1 (T056) — `/` và `/portfolio/` đạt; bài dài dao động (xem trên)
- [ ] axe DevTools: `/`, một bài, `/portfolio/` (dialog mở) — 0 lỗi critical; điều hướng bàn phím toggle, rail, share, dialog, carousel (T055)
- [ ] Quickstart §2 (16 kịch bản) ở 375px và 1440px, sáng và tối (T057)

## Phase 9 (T063–T077) — kết quả kiểm tự động, 2026-12-10

- [x] `npm test`: 122 pass, 0 fail. `npm run build` (verify): inventory, links, redirects, seo, content, budget, ui đều ✓
- [x] `_site/index.html` và `_site/page/2/index.html` có đúng 1 `<h1`
- [x] `_site/portfolio/index.html` có 7 `section[data-year]` theo thứ tự 2020 → 2014, có dòng "More recent work", không còn "Live preview"
- [x] Link "Live site" trên `/portfolio/`: 6 (pizza-bia, hb-electronics, và 4 project chưa đặt `status`); `bidcarros` (offline) không có link
- [ ] Quickstart §2b (#17–#29) ở 375×667, 1366×768, 1440×900, sáng và tối — **chưa chạy** (cần trình duyệt)
- [x] Soát diff `content/projects/` (bản nháp `# draft`): `status` do `npm run check:projects` gợi ý. 4 project để trống `status` vì kết quả không chắc chắn (`itviecs-blog` 403, `press2blogger` 403, `qtrans` chuyển sang chromewebstore.google.com, `wp-pleasewait` timeout); `honsen-group` lỗi chứng chỉ TLS nên đặt `offline`
- Lưu ý: `hb-electronics.md` có sẵn `type: project` (di sản Hugo, không nơi nào dùng) đã được thay bằng `type: "E-commerce website"`
