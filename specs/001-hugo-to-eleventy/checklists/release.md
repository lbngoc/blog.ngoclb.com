# Release checklist — 001 Hugo → Eleventy

Ngày đo: 2026-12-08 · Node v24 · máy dev macOS (Apple Silicon). Phần **tự động** do `impl-001` chạy và ghi lại; phần
**vận hành** (Cloudflare, Disqus, Search Console…) nằm ngoài repo, chủ site thực hiện.

## 1. Kết quả tự động

| Hạng mục | Kết quả |
|----------|---------|
| `npm test` | 61/61 pass |
| `npm run build` (xanh) | inventory ✓ 422 mục · links ✓ 8.578 link/170 trang · redirects ✓ 55 rule · seo ✓ 169 trang · content ✓ · budget ✓ |
| Quy mô `_site` | 2.622 file (< 20.000), 170,6 MiB; 30 bài + 25 project công khai |
| `check:live` trên `wrangler pages dev _site` | 422 URL, 0 lỗi |
| `check:live --expect-host blog.ngoclb.com --no-follow` trên `legacy-domain` (wrangler local) | 422 URL, 0 lỗi — mọi URL cũ đúng 1 bước |
| Lighthouse mobile (wrangler local) | xem §2 |
| axe-core (WCAG 2.1 A/AA + best-practice), 390px, sáng + tối, 7 trang (/, 2 bài, /portfolio/, tag, about, 404) | 0 vi phạm |
| Tràn ngang (SC-010) — 170 trang × 320px/1440px × sáng/tối | 0 trang tràn |
| So khối nội dung với bản Hugo cũ (`scripts/compare-legacy.mjs`: code/iframe/bảng/heading/ảnh/số từ) | 53/53 trang có bản cũ khớp; 2 bài mới hơn sitemap cũ |
| Build sạch (`rm -rf _site .cache`; `npm test && npm run build`) | **285 s** (~4,8 phút, 1.320 s CPU) — xem rủi ro bên dưới |
| Build có cache (`.cache/` còn) | ~5 s |

**Rủi ro build ảnh (plan §Rủi ro)**: lần build đầu tối ưu ~770 biến thể avif/webp/gốc, ~4,8 phút trên máy dev. Cloudflare
Pages cho tối đa 20 phút nên vẫn trong giới hạn, nhưng `.cache/` không được giữ giữa các lần build ⇒ mỗi deploy build
lại từ đầu. Nếu chậm: bỏ avif hoặc bớt width trong `eleventy.config.js` (`eleventyImageTransformPlugin`).

## 2. Lighthouse mobile (SC-004, SC-005)

| Trang | Perf | A11y | Best Pr. | SEO* | LCP | CLS | TBT |
|-------|-----:|-----:|---------:|-----:|----:|----:|----:|
| `/` | 100 | 100 | 100 | 100 | 1,3 s | 0 | 0 ms |
| `/2017/12/css-timeline-examples-from-codepen/` (62 embed CodePen) | 100 | 99** | 100 | 100 | 1,2 s | 0 | 10 ms |
| `/2022/06/404-page-templates-with-svg-animations/` (37 ảnh) | 99 | 99** | 100 | 100 | 1,2 s | 0 | 110 ms |
| `/2018/12/the-best-front-end-hacking-cheatsheets/` (bài ngắn) | 98 | 98** | 100 | 100 | 1,6 s | 0 | 80 ms |

\* SEO đo trên bản build `SITE_INDEXING=true`; với cờ tắt (mặc định, có `noindex`) Lighthouse báo 69 vì chính `noindex` — đúng thiết kế (FR-022).
\*\* Số Lighthouse đo **trước** khi sửa `heading-order` (bài cũ nhảy h1→h3, trừ 1–2 điểm); sau đó đã hạ cấp heading trong `lib/markdown/heading-order.js` và axe-core báo 0 vi phạm (chưa chạy lại Lighthouse).
Bài CodePen ban đầu 81 điểm (TBT 750 ms do 62 iframe) → sửa bằng `content-visibility: auto` cho `.embed-codepen`/`.embed-iframe`, đo lại 100 điểm. Hai trang còn lại và trang chủ đo trước thay đổi CSS này.

**Giảm byte ảnh so với bản cũ (SC-005, ≥ 40%)** — ảnh mobile (avif 800w) so với ảnh bản Hugo cũ:

| Bài | Cũ | Mới | Giảm |
|-----|---:|----:|-----:|
| `/2022/06/404-page-templates-with-svg-animations/` | 1.374 KB | 271 KB | 80% |
| `/2022/06/best-hugo-themes/` | 6.847 KB | 967 KB | 86% |
| `/2022/11/web-sockets-web-workers-and-service-workers/` | 121 KB | 23 KB | 81% |
| `/2022/07/20-ffmpeg-commands-for-beginners/` | 1.711 KB | 87 KB | 95% |
| `/2024/02/console-delight/` | 343 KB | 37 KB | 89% |

## 3. Đối chiếu nội dung từng bài (SC-002)

`[x]` = cấu trúc (khối code, iframe, bảng, heading, ảnh, số từ) khớp bản live cũ theo `compare-legacy.mjs`.

- [ ] Duyệt mắt cạnh nhau 5 bài đại diện (CodePen, console-delight, flexbox-cheat-sheet, ffmpeg, bài tiếng Việt) trên bản live cũ và bản mới — chủ site

### Bài (30)

- [x] `/2011/10/huong-dan-viet-chuong-trinh-ve-dong-ho-kim-2d-bang-java/` — cấu trúc khớp bản cũ
- [x] `/2016/06/sticky-footer-solved-by-flexbox/` — cấu trúc khớp bản cũ
- [x] `/2016/08/javascript-best-practices-tips-tricks-level-code/` — cấu trúc khớp bản cũ
- [x] `/2016/09/cac-cong-cu-ve-so-do-thay-the-cho-ms-visio/` — cấu trúc khớp bản cũ
- [x] `/2016/11/flexbox-cheat-sheet/` — cấu trúc khớp bản cũ
- [x] `/2017/12/css-timeline-examples-from-codepen/` — cấu trúc khớp bản cũ
- [x] `/2018/12/the-best-front-end-hacking-cheatsheets/` — cấu trúc khớp bản cũ
- [x] `/2019/02/top-javascript-animation-libraries-in-jan-2019/` — cấu trúc khớp bản cũ
- [x] `/2020/10/tracking-redirects-with-curl/` — cấu trúc khớp bản cũ
- [x] `/2021/03/setup-the-dropdown-terminal-in-maxos-with-iterm2/` — cấu trúc khớp bản cũ
- [x] `/2021/06/moving-from-wordpress-to-hugo/` — cấu trúc khớp bản cũ
- [x] `/2022/06/404-page-templates-with-svg-animations/` — cấu trúc khớp bản cũ
- [x] `/2022/06/best-hugo-themes/` — cấu trúc khớp bản cũ
- [x] `/2022/06/revslider-replace-domain-url/` — cấu trúc khớp bản cũ
- [x] `/2022/07/20-ffmpeg-commands-for-beginners/` — cấu trúc khớp bản cũ
- [x] `/2022/08/three-techniques-to-alter-the-query-in-wordpress/` — cấu trúc khớp bản cũ
- [x] `/2022/11/android-build-failed-installed-build-tools-revision-33.0.1-is-corrupted.../` — cấu trúc khớp bản cũ
- [x] `/2022/11/the-private-keyword-and-private-fields-in-typescript/` — cấu trúc khớp bản cũ
- [x] `/2022/11/web-sockets-web-workers-and-service-workers/` — cấu trúc khớp bản cũ
- [x] `/2022/12/node-m1-fatal-error-wasm-code-commit-allocation-failed-process-out-of-memory/` — cấu trúc khớp bản cũ
- [x] `/2022/12/typescript-property-offsettop-does-not-exist-on-type-element/` — cấu trúc khớp bản cũ
- [x] `/2023/03/typescript-the-left-hand-side-of-an-arithmetic-operation-must-be-type-any-number-bigint-or-an-enum-type/` — cấu trúc khớp bản cũ
- [x] `/2024/02/console-delight/` — cấu trúc khớp bản cũ
- [x] `/2024/07/mastering-npm-scripts/` — cấu trúc khớp bản cũ
- [x] `/2024/08/android-hide-the-system-volume-ui-when-adjusting-the-volume/` — cấu trúc khớp bản cũ
- [x] `/2024/11/integrate-fish-with-vscode/` — cấu trúc khớp bản cũ
- [x] `/2024/11/switch-from-zsh-to-fish/` — cấu trúc khớp bản cũ
- [x] `/2025/02/command-failed-node-pre-gyp-install-fallback-to-build/` — cấu trúc khớp bản cũ
- [x] `/2025/03/fish-shell-abbr/` — bài mới hơn sitemap cũ, không có bản cũ để so
- [x] `/2025/10/how-i-solved-my-file-limit-issue-on-cloudflare-pages/` — bài mới hơn sitemap cũ, không có bản cũ để so

### Project (25)

- [x] `/project/auto-rater/` — cấu trúc khớp bản cũ
- [x] `/project/bidcarros/` — cấu trúc khớp bản cũ
- [x] `/project/cheddrsuite-wordpress-theme/` — cấu trúc khớp bản cũ
- [x] `/project/dcorp-global-ltd./` — cấu trúc khớp bản cũ
- [x] `/project/dynasty-investments/` — cấu trúc khớp bản cũ
- [x] `/project/hb-electronics/` — cấu trúc khớp bản cũ
- [x] `/project/honsen-group/` — cấu trúc khớp bản cũ
- [x] `/project/huahinmatkat/` — cấu trúc khớp bản cũ
- [x] `/project/hulo/` — cấu trúc khớp bản cũ
- [x] `/project/itviecs-blog/` — cấu trúc khớp bản cũ
- [x] `/project/junior-explorers/` — cấu trúc khớp bản cũ
- [x] `/project/ko-do/` — cấu trúc khớp bản cũ
- [x] `/project/loyalty-web-cabinet/` — cấu trúc khớp bản cũ
- [x] `/project/mbookclub/` — cấu trúc khớp bản cũ
- [x] `/project/mobile-web-tenant-app/` — cấu trúc khớp bản cũ
- [x] `/project/my-pham-noi-tieng/` — cấu trúc khớp bản cũ
- [x] `/project/pizza-bia/` — cấu trúc khớp bản cũ
- [x] `/project/press2blogger/` — cấu trúc khớp bản cũ
- [x] `/project/qtrans/` — cấu trúc khớp bản cũ
- [x] `/project/storywoolf/` — cấu trúc khớp bản cũ
- [x] `/project/tilray-ca/` — cấu trúc khớp bản cũ
- [x] `/project/tittles-for-parents/` — cấu trúc khớp bản cũ
- [x] `/project/tre-xanh-spa/` — cấu trúc khớp bản cũ
- [x] `/project/virbac-management-tool/` — cấu trúc khớp bản cũ
- [x] `/project/wp-pleasewait/` — cấu trúc khớp bản cũ

## 4. Kiểm end-to-end viết bài mới (US5, SC-009)

- [x] Bài đơn `zz-sample.md` (date `2026-12-31T23:30:00+07:00`, tiêu đề tiếng Việt, shortcode youtube) → `/2026/12/zz-sample-bài-mẫu-để-kiểm/`, có ở trang chủ, tag, category, sitemap, RSS
- [x] Bài bundle `zz-sample-bundle/index.md` + ảnh 11 MB → `/2026/12/zz-sample-bundle/`, ảnh tối ưu avif/webp, file gốc copy cùng thư mục
- [x] `draft: true` không xuất bản (không có trang, không vào sitemap/RSS)
- [x] Đã xoá bài mẫu sau khi kiểm

## 5. Vận hành (ngoài repo — chủ site)

Theo `quickstart.md` §4–5.

- [ ] Tạo Pages project `ngoclb-blog`: build `npm run build`, output `_site`, env `NODE_VERSION=24`, `GA4_ID`
- [ ] Gắn custom domain `blog.ngoclb.com` (giữ `SITE_INDEXING` **chưa đặt** ⇒ noindex)
- [ ] Disqus: thêm `blog.ngoclb.com` vào Trusted Domains; mở 1 bài cũ ⇒ bình luận cũ hiện (SC-006)
- [ ] Diff `https://ngoclb.com/sitemap.xml` (live) với `legacy/url-inventory.json`: mọi URL sitemap có trong inventory (inventory lấy từ `public/sitemap.xml` cục bộ, có thể cũ hơn live)
- [ ] `npm run check:live -- --origin https://blog.ngoclb.com` ⇒ 0 lỗi
- [ ] Rich Results Test 3 bài (JSON-LD BlogPosting)
- [ ] Mở 1 PR thử ⇒ có preview `*.pages.dev` và header `X-Robots-Tag: noindex` (FR-022)
- [ ] Tạo Pages project `ngoclb-legacy` (root `legacy-domain`, build `node build.mjs`, output `public`, env `NODE_VERSION=24`); thử trên `*.pages.dev` của nó
- [ ] **Chuyển domain**: đặt `SITE_INDEXING=true` cho blog → gắn `ngoclb.com` + `www.ngoclb.com` vào `ngoclb-legacy` → `npm run check:live -- --origin https://ngoclb.com --expect-host blog.ngoclb.com` ⇒ 0 lỗi → Search Console Change of Address
- [ ] Rollback sẵn sàng: bỏ domain khỏi `ngoclb-legacy`, trỏ lại Hugo/Netlify cũ; đặt lại `SITE_INDEXING` trống nếu cần

## 6. Điểm lệch so với spec/tasks (đã xử lý)

- Số liệu spec "37 bài / 31 công khai / sitemap 31 bài" lệch thực tế: nguồn có 36 mục (30 công khai + 6 nháp); sitemap cũ chỉ có 28 bài (2 bài mới hơn sitemap được thêm vào inventory từ `content/`). Đã sửa số trong spec/plan/tasks.
- `legacyRedirects.js`: nguồn có 18 dòng (spec ghi 17); 2 chỗ chỉnh nhẹ — đích `http://` → `https://` (Cloudflare Pages từ chối rule đích http) và `/tags/devtools` → `/tags/devtools/` (tránh bước 308).
- Inventory: `css/custom.css`, `css/up_btn.css`, `js/custom.js`, `js/up_btn.js` không đem sang (thay bằng giao diện mới); `css/css-heading-counter.css` giữ cho bài ffmpeg. Hai term tàn dư sitemap cũ (`/categories/tutorials/`, `/tags/index/`) → 301.
- Eleventy tắt khối code thụt 4 dấu cách; nội dung cũ dùng nhiều (vd. mastering-npm-scripts) ⇒ `lib/markdown/index.js` giữ bật.
- Bài file-limit có ảnh `https://chatgpt.com/Pasted…png` (host nhầm của Obsidian) ⇒ `migrate-hugo.mjs` trỏ về file trong thư mục bài; ảnh `junior-explorers-2.png` sai tên (`junior_explorers-2.png`) ⇒ sửa tham chiếu.
- `npm test`: `node --test test/` không chạy trên Node 24 ⇒ dùng glob `"test/**/*.test.js"`.
- Dữ liệu global `authors` trùng front matter `authors` của bài ⇒ đổi tên `authorProfiles`.
