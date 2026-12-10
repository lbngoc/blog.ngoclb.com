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
- [ ] Tạo category `Comments` (kiểu Announcement)
- [ ] Cài GitHub App giscus cho repo; lấy `categoryId` và điền `site.comments.categoryId` trong `src/_data/site.js`
- [ ] Commit `giscus.json` (gốc repo) lên nhánh mặc định
- [ ] Tài khoản bot + fine-grained PAT (Discussions: read & write) → `GITHUB_TOKEN_BOT`
- [ ] Export Disqus (XML, để ngoài repo) → `import:disqus --dry-run` (unmapped = 0) → chạy thật → chạy lại cho ra "to create 0"
- [ ] Google Cloud: bật Analytics Data API, service account + khoá JSON; thêm SA vào GA4 quyền Viewer
- [ ] Secrets `GA4_SA_KEY`, `GA4_PROPERTY_ID` trong repo; chạy tay workflow `popular-posts` lần đầu
- [ ] Cloudflare Pages có `GA4_ID` (spec 001)

## Kiểm tay còn lại

- [ ] Baseline Lighthouse (mục trên) — đo trên bản build của `main`
- [ ] Lighthouse sau thay đổi: Performance ≥ 90, không thấp hơn baseline, LCP < 2.5s, CLS < 0.1 (T056)
- [ ] axe DevTools: `/`, một bài, `/portfolio/` (dialog mở) — 0 lỗi critical; điều hướng bàn phím toggle, rail, share, dialog, carousel (T055)
- [ ] Quickstart §2 (16 kịch bản) ở 375px và 1440px, sáng và tối (T057)
