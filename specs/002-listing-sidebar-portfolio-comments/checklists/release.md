# Release checklist — 002

## Baseline (main @ 9618b3d)

> Chưa đo: cần chạy Lighthouse mobile bằng tay (DevTools, throttling mặc định) trên bản build của `main` trước khi merge.

| Trang | Performance | Accessibility | LCP | CLS | TBT |
|-------|-------------|---------------|-----|-----|-----|
| `/` | | | | | |
| Bài dài (`/2017/12/css-timeline-examples-from-codepen/`) | | | | | |
| `/portfolio/` | | | | | |

## Sau thay đổi

| Trang | Performance | Accessibility | LCP | CLS | TBT |
|-------|-------------|---------------|-----|-----|-----|
| `/` | | | | | |
| Bài dài | | | | | |
| `/portfolio/` | | | | | |

## Việc ngoài repo (quickstart §0)

- [x] Repo `lbngoc/blog.ngoclb.com` public + bật Discussions (`repoId` `R_kgDOWLeCnA`)
- [x] Tạo category `Comments` (kiểu Announcement)
- [x] Cài GitHub App giscus cho repo; lấy `categoryId` và điền `site.comments.categoryId` trong `src/_data/site.js`
- [x] Commit `giscus.json` (gốc repo) lên nhánh mặc định
- [x] ~~Tài khoản bot + classic PAT `public_repo` (tạm đổi category `Comments` sang Open-ended khi import) → `GITHUB_TOKEN_BOT`~~ — không cần, xem kết quả export Disqus bên dưới
- [x] Export Disqus (XML, để ngoài repo) → `import:disqus --dry-run` — **không có gì để import** (2026-12-11, xem mục dưới)
- [x] Google Cloud: bật Analytics Data API, service account + khoá JSON; thêm SA vào GA4 quyền Viewer
- [x] Secrets `GA4_SA_KEY`, `GA4_PROPERTY_ID` trong repo; chạy tay workflow `popular-posts` lần đầu (`f766ce4`, github-actions[bot])
- [ ] Cloudflare Pages có `GA4_ID` (spec 001)

## Kết quả export Disqus (2026-12-11)

- File export: 326 thread, 5 bình luận trên 2 thread; 2 bình luận spam (script tự bỏ qua).
- `import:disqus --dry-run`: `to create 0`, `unmapped: 2`. Cả 2 bài có bình luận không có trong repo Hugo cũ (kể cả lịch
  sử git) nên không được migrate; URL trên `blog.ngoclb.com` trả 404 (còn bản Wayback 2021):
  - `/2017/09/10-best-free-portfolio-wordpress-themes` — 1 bình luận quảng cáo theme, không giữ.
  - `/2018/10/ibus-teni-bo-go-tieng-viet-moi-cho-linux-nam-2018` — 1 hỏi–đáp với tác giả (2018), không khôi phục bài.
- Kết luận: không import, không cần bot/PAT. File export không lưu vào repo (chứa email người bình luận).

## Kiểm tay còn lại

- [ ] Baseline Lighthouse (mục trên) — đo trên bản build của `main`
- [ ] Lighthouse sau thay đổi: Performance ≥ 90, không thấp hơn baseline, LCP < 2.5s, CLS < 0.1 (T056)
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
