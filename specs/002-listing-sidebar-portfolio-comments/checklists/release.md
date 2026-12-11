# Release checklist — 002

## Baseline (main @ 9618b3d)

Đo 2026-12-11, **local** (không đo lại được bản live cũ): build `9618b3d`, `main` @ `e79a321` và nhánh
`perf/codepen-facade`, mỗi bản `wrangler pages dev`, Lighthouse 12 CLI mobile, Chrome headless, median 3 lần.
TTFB local ≈ 0 nên số cao hơn live; dùng để so tương đối giữa các bản.

| Trang | Bản | Performance | Accessibility | LCP | CLS | TBT | Request / KB |
|-------|-----|-------------|---------------|-----|-----|-----|--------------|
| `/` | baseline | 100 | 100 | 1.50 s | 0 | 0 ms | 10 / 139 |
| `/` | main | 100 | 100 | 1.44 s | 0.008 | 2 ms | 10 / 155 |
| `/` | facade | 100 | 100 | 1.45 s | 0.008 | 0 ms | 10 / 156 |
| Bài dài (`/2017/12/css-timeline-examples-from-codepen/`) | baseline | 100 | 100 | 1.31 s | 0 | 86 ms | 14 / 50 |
| Bài dài | main | 100 | 100 | 1.31 s | 0 | 6 ms | 23 / 181 |
| Bài dài | facade | 100 | 100 | 1.27 s | 0 | 0 ms | 6 / 59 |
| `/2022/06/404-page-templates-with-svg-animations/` (36 pen) | baseline | 98 | 100 | 1.54 s | 0 | 73 ms | 8 / 65 |
| (36 pen) | main | 100 | 100 | 1.51 s | 0 | 0 ms | 15 / 168 |
| (36 pen) | facade | 100 | 100 | 1.50 s | 0 | 0 ms | 8 / 79 |
| `/portfolio/` | baseline | 100 | 100 | 1.49 s | 0.002 | 0 ms | 10 / 170 |
| `/portfolio/` | main | 100 | 100 | 1.48 s | 0.002 | 10 ms | 11 / 202 |
| `/portfolio/` | facade | 100 | 100 | 1.49 s | 0.002 | 7 ms | 11 / 202 |

Không trang nào thấp hơn baseline. Facade CodePen cắt request/byte của bài có pen về gần baseline (iframe CodePen chỉ
nạp khi bấm "Run Pen").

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

### Sau facade CodePen (PR #10), live @ `63910dc`, 5 lần mỗi bài

| Trang | Performance | LCP | CLS | TBT |
|-------|-------------|-----|-----|-----|
| Bài dài (26 pen) | 96–100 | 1.3–2.1 s | 0 | 50–150 ms |
| `/2022/06/404-page-templates-with-svg-animations/` (36 pen) | 94–100 | 1.4–1.9 s | 0 | 20–230 ms |

Accessibility/Best Practices 100 cả 10 lần. Trước facade bài dài dao động Perf 79–100, LCP tới 3.9 s; phần chênh còn lại
theo TTFB Cloudflare (150–780 ms).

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

Chạy 2026-12-11 trên live (`e79a321`) bằng script Chrome headless (puppeteer + axe-core 4), ảnh chụp 375/1366/1440, sáng
và tối, xem bằng mắt.

- [x] Baseline Lighthouse (mục trên) — đo local trên build `9618b3d` (T003)
- [x] Lighthouse sau thay đổi: Performance ≥ 90, không thấp hơn baseline, LCP < 2.5s, CLS < 0.1 (T056) — local đạt
  cả 4 trang; live: `/` 98, `/portfolio/` 97, bài dài 96–100 sau facade (xem "Sau facade CodePen")
- [x] axe: `/` (1440, 375), bài (1440, 375), `/portfolio/` (dialog mở) — **0 critical** (T055). 1 serious:
  `scrollable-region-focusable` ở track carousel ⇒ sửa (`tabindex="0"` trên track). Bàn phím: toggle, TOC, share, dialog
  (←/→, Esc, focus về card) chạy
- [x] Quickstart §2 (T057): #1–#15 đạt (#16 chủ site đã bình luận thử). Lỗi tìm được: #3 storage bị chặn ⇒ `themeToggle`
  ném `SecurityError` (toggle list/grid vẫn chạy) ⇒ sửa (bọc `try`). Ghi chú: #11 sau Esc cuộn lệch ~40 px do focus về
  card (chấp nhận); #9 "Share…" chỉ hiện khi trình duyệt có `navigator.share`
- [x] Quickstart §2b (T077): #17–#23, #25–#29 đạt (#24 không còn áp dụng: bản nháp đã duyệt). Nhận xét UX (không chặn):
  `/portfolio/` mobile — 27 chip công nghệ chiếm gần hết màn hình đầu; `itviecs-blog` summary trùng câu mở đầu nội dung
- [ ] CodePen: đa số embed bị `ERR_BLOCKED_BY_RESPONSE` **trong Chrome headless** (CodePen chặn trình duyệt tự động),
  nên chưa xác định được pen nào thật sự đã xoá — mở bài bằng trình duyệt thường, bấm "Run Pen" để kiểm

## Phase 9 (T063–T077) — kết quả kiểm tự động, 2026-12-10

- [x] `npm test`: 122 pass, 0 fail. `npm run build` (verify): inventory, links, redirects, seo, content, budget, ui đều ✓
- [x] `_site/index.html` và `_site/page/2/index.html` có đúng 1 `<h1`
- [x] `_site/portfolio/index.html` có 7 `section[data-year]` theo thứ tự 2020 → 2014, có dòng "More recent work", không còn "Live preview"
- [x] Link "Live site" trên `/portfolio/`: 6 (pizza-bia, hb-electronics, và 4 project chưa đặt `status`); `bidcarros` (offline) không có link
- [x] Quickstart §2b (#17–#29) ở 375×667, 1366×768, 1440×900, sáng và tối — chạy 2026-12-11, xem "Kiểm tay còn lại"
- [x] Soát diff `content/projects/` (bản nháp `# draft`): `status` do `npm run check:projects` gợi ý. 4 project để trống `status` vì kết quả không chắc chắn (`itviecs-blog` 403, `press2blogger` 403, `qtrans` chuyển sang chromewebstore.google.com, `wp-pleasewait` timeout); `honsen-group` lỗi chứng chỉ TLS nên đặt `offline`
- Lưu ý: `hb-electronics.md` có sẵn `type: project` (di sản Hugo, không nơi nào dùng) đã được thay bằng `type: "E-commerce website"`
