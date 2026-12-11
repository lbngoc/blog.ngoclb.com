# Quickstart — kiểm tra 002

## 0. Chuẩn bị một lần (chủ site, ngoài repo)

| Việc | Ghi chú |
|------|---------|
| ~~Chuyển `lbngoc/blog.ngoclb.com` sang public + bật Discussions~~ | **đã làm 2026-12-09** (`repoId` `R_kgDOWLeCnA`) |
| Tạo category `Comments`, format **Announcement**: https://github.com/lbngoc/blog.ngoclb.com/discussions/categories/new | API không tạo được category |
| Cài GitHub App giscus (https://github.com/apps/giscus) cho `lbngoc/blog.ngoclb.com`; lấy `categoryId` (giscus.app hoặc `gh api graphql`) ⇒ điền `site.comments` | |
| `giscus.json` ở gốc repo (task trong US4): chỉ cho phép `https://blog.ngoclb.com` + localhost | R9 |
| Tạo tài khoản GitHub bot (vd. `ngoclb-bot`) + classic PAT scope `public_repo` (fine-grained không ghi được vào repo người khác); tạm đổi category `Comments` sang Open-ended khi import | chỉ dùng khi import |
| Export Disqus: Admin → Moderation/Community → Export ⇒ file XML qua email; để ngoài repo | |
| Google Cloud: bật *Google Analytics Data API*, tạo service account, tạo khoá JSON; GA4 Admin → Property access → thêm email SA quyền **Viewer** | |
| GitHub repo site → Settings → Secrets: `GA4_SA_KEY` (nội dung JSON), `GA4_PROPERTY_ID` | |
| Xác nhận Cloudflare Pages có `GA4_ID` (spec 001) để GA đang thu dữ liệu | |

## 1. Build & test

```sh
npm ci
npm test                 # unit: sidebar.js (popular/related/topTags/series), fetch-popular normalize, import-disqus parse/body
npm run build            # build:blog + verify (inventory có /page/2/, /page/3/; 0 link gãy; không còn "disqus")
npm run preview          # http://localhost:8788
```

## 2. Kịch bản kiểm tay (mobile 375px + desktop 1440px, sáng + tối)

| # | Bước | Mong đợi |
|---|------|----------|
| 1 | `/` → bấm icon list | đổi tại chỗ; `aria-pressed` đổi; không nhảy cuộn |
| 2 | sang `/page/2/`, `/tags/javascript/`, reload, mở lại trình duyệt | vẫn list, không nháy grid (DevTools Performance: CLS < 0.1) |
| 3 | Safari private / chặn storage | toggle vẫn chạy trong trang |
| 4 | `/` ở 768px và 1280px | 12 card, hàng cuối đầy (2 và 3 cột); `/page/3/` 6 bài |
| 5 | `/` desktop | sidebar: Categories (số bài), Popular (nếu snapshot/ghim có), Top tags + "All tags"; không có Series (chưa có series công khai) |
| 6 | `/` mobile | danh sách bài trước; sau đó Categories (thu gọn được); không tràn ngang 320px |
| 7 | Bài có heading, desktop | rail sticky: TOC đánh dấu mục đang đọc, icon share; cuối bài: share icon + 3 bài liên quan, rồi Comments |
| 8 | Bài không heading | rail không có TOC, không khoảng trống |
| 9 | Share | mỗi icon có tooltip + nhãn SR; Copy ⇒ "Copied" ~2s; mobile có "Share…" mở sheet hệ thống |
| 10 | `/portfolio/` | 25 card feed 1 cột, mới nhất trước; gallery "+N"; lọc technology chạy |
| 11 | Bấm card | dialog mở, URL `/project/<slug>/`, carousel ←/→/vuốt, chỉ số `i/n`; Esc/nút/nền/Back ⇒ đóng, URL `/portfolio/`, focus về card, vị trí cuộn giữ |
| 12 | Copy URL khi dialog mở → tab mới | trang riêng project (200) |
| 13 | Tắt JS, bấm card | tới trang riêng |
| 14 | Bài, cuộn từ đầu (DevTools Network lọc `giscus`) | 0 request tới giscus cho tới khi gần cuối bài |
| 15 | Tới cuối bài | giscus đúng theme; đổi theme ⇒ giscus đổi theo; chặn `giscus.app` ⇒ thông báo + link GitHub; trên preview `*.pages.dev` ⇒ giscus từ chối, chỉ có link GitHub |
| 16 | Đăng bình luận thử (tài khoản GitHub) | thấy ngay; discussion title = path bài, trong category `Comments` |

## 2b. Portfolio sau góp ý 2026-12-10 (R11–R13)

| # | Bước | Mong đợi |
|---|------|----------|
| 17 | `/portfolio/` | card không còn nút xanh ở chân; "Live site ↗" nhỏ cạnh năm, màu chữ phụ, cùng bo góc chip; hover nền nhạt |
| 18 | Mở chi tiết ở 1440×900 và 1366×768 | 2 cột: ảnh trái (không cắt, vừa khung), phải có tên, năm, chips, summary, Project info, highlights, nội dung — tên + summary + ảnh thấy ngay, không cuộn |
| 19 | Mở chi tiết ở 375×667 | ảnh trên (≤ ~45% màn hình), tên + summary thấy ngay dưới ảnh |
| 20 | Project có ảnh chụp cả trang (tỉ lệ ≈ 5) | ảnh vừa chiều cao khung, có "Open full image ↗" |
| 21 | Project nhiều ảnh (mbookclub, 7 ảnh) | thumbnail strip, bấm thumbnail lật đúng ảnh, `aria-current` đúng |
| 22 | Project không có `preview` hoặc `status: offline` | không có link live site ở card lẫn chi tiết |
| 23 | Trang riêng `/project/<slug>/` | cùng bố cục 2 cột; cột info dính khi cuộn; không cuộn lồng |
| 24 | `git diff content/projects` | trường mới có dòng `# draft: … review`; `role`/`client`/`industry` trống; không có câu/số liệu không có trong mô tả gốc |

| 25 | `/` và `/page/2/` | không còn khối avatar/tên/tagline; "Latest posts" là `h1` hiển thị; card đầu là LCP |
| 26 | `/portfolio/` desktop | timeline nhóm năm 2020 → 2014, tiêu đề năm dính khi cuộn, đường kẻ dọc; thanh năm bên trái đánh dấu năm đang xem; bấm năm cuộn tới đúng nhóm |
| 27 | `/portfolio/` mobile | thanh năm cuộn ngang dưới bộ lọc; không tràn ngang 320px |
| 28 | Lọc một công nghệ (vd. Ionic Framework) | năm không có project ẩn cả nhóm lẫn mục trên thanh năm; số đếm năm đúng |
| 29 | Cuối timeline | dòng "More recent work" với link LinkedIn + GitHub, luôn hiện kể cả khi đang lọc |

```sh
node scripts/check-project-links.mjs     # bảng slug | preview | HTTP | final host | gợi ý status (chỉ đọc)
```

## 3. Popular posts

```sh
GA4_SA_KEY="$(cat sa.json)" GA4_PROPERTY_ID=123456789 node scripts/fetch-popular.mjs --dry-run
```

Mong đợi: bảng top 20 path; không ghi file. Chạy thật ⇒ `src/_data/popular.json` đổi; build lại ⇒ khối Popular có ≤ 5 bài,
path lạ/alias được gộp đúng bài. Actions → *Popular posts* → Run workflow ⇒ commit `chore(data): refresh popular posts`
(hoặc "unchanged").

## 4. Import Disqus

```sh
npm run build:blog
node scripts/import-disqus.mjs --export ~/Downloads/ngoclb-disqus.xml --dry-run     # soát báo cáo, unmapped = 0
GITHUB_TOKEN_BOT=… node scripts/import-disqus.mjs --export ~/Downloads/ngoclb-disqus.xml
GITHUB_TOKEN_BOT=… node scripts/import-disqus.mjs --export ~/Downloads/ngoclb-disqus.xml   # chạy lại: "already imported N, to create 0"
```

Mong đợi: số bình luận tạo = tổng hợp lệ trong export (SC-008); mở 1 bài cũ thấy bình luận cũ có tên + ngày gốc, trả lời
lồng đúng.

## 5. Hiệu năng & a11y

Lighthouse mobile trên `/`, 1 bài dài, `/portfolio/`: Performance ≥ 90 (không thấp hơn trước), Accessibility ≥ 90;
LCP < 2.5s, CLS < 0.1, INP < 200ms. axe DevTools trên dialog project: 0 lỗi critical.
