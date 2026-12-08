# Quickstart — kiểm chứng 001 end-to-end

Chi tiết lệnh/biến: [contracts/build-contract.md](contracts/build-contract.md). URL kỳ vọng:
[contracts/url-contract.md](contracts/url-contract.md).

## 0. Chuẩn bị

- Node ≥ 24; repo Hugo cũ ở `../src` (chỉ đọc, cần cho bước 1).
- `npm ci`

## 1. Migrate nội dung (một lần, chạy lại được)

```sh
npm run inventory   # → legacy/url-inventory.json (≈166 URL sitemap + alias + redirect + static)
npm run migrate     # → content/**
git -C ../src status --porcelain   # phải rỗng: nguồn không bị sửa (FR-029)
```

Kỳ vọng: báo cáo `posts: 36 (30 public, 6 draft) · projects: 25 · pages: 1 · images: ~260 · lang=vi: 2`, không có dòng
`URL mismatch`.

## 2. Build + cổng kiểm tra

```sh
npm test            # hugoUrlize, permalink theo ngày, parser shortcode, sinh _redirects
npm run build       # eleventy + tailwind + verify
```

Kỳ vọng `verify`: `inventory ✓ 0 missing · links ✓ 0 broken · content ✓ 0 raw shortcode, 30 posts, 25 projects ·
redirects ✓ static <2000, dynamic <100, 0 chain · budget ✓ files <20000`. Bất kỳ ✗ nào ⇒ exit 1.

Thử phá để chắc cổng hoạt động: đổi `slug` một bài → `verify` phải báo URL inventory thiếu.

## 3. Kiểm tay trên local (`npm start`, http://localhost:8080)

| Kịch bản | Cách kiểm | Kỳ vọng (spec) |
|----------|-----------|----------------|
| Bài nhiều CodePen | `/2017/12/css-timeline-examples-from-codepen/` | iframe chỉ tải khi cuộn tới; có link dự phòng (FR-008) |
| Bài VideoPress iframe, raw-html | `/2024/02/console-delight/` (iframe VideoPress, raw-html), `/2016/11/flexbox-cheat-sheet/` | hiển thị như bản cũ (US2-3) |
| TOC + tiến độ đọc | bài dài bất kỳ, viewport 375px và 1440px | TOC có số h2–h3, đánh dấu mục; thanh tiến độ (US2-1,4) |
| Dark mode | đổi OS theme, bấm nút, reload | đúng theme, không nháy (US2-5) |
| Tắt JS | DevTools → Disable JavaScript | đọc được bài, TOC `<details>`, điều hướng |
| Bài nháp | `DRAFTS=true npm start` → bài nháp `rich-content`, `math-typesetting`, `image-gallery`, `emoji-support` | youtube/vimeo/tweet/instagram/math/figure/highlight/css hiển thị (FR-007) |
| Portfolio | `/portfolio/` → `/project/itviecs-blog/` → `/technologies/ionic-framework/` | 25 project, link đủ (US3) |
| Alias | `/contact/`, `/flexbox-cheat-sheet-luke-duncan` (cần `npx wrangler pages dev _site`) | 301 đúng đích (US1-2) |

`npx wrangler pages dev _site` để giả lập `_redirects`/`_headers` của Cloudflare Pages.

## 4. Giai đoạn chạy thử (FR-030 bước 1)

1. Tạo Pages project nối repo, env theo build-contract, **không** đặt `SITE_INDEXING`; gắn custom domain
   `blog.ngoclb.com`.
2. `curl -sI https://blog.ngoclb.com/ | grep -i x-robots-tag` → `noindex`.
3. `npm run check:live -- --origin https://blog.ngoclb.com` → 0 lỗi (SC-001 phần 1).
4. Lighthouse mobile trên trang chủ + 3 bài (bài CodePen, bài nhiều ảnh, bài ngắn): Performance/A11y/BP/SEO ≥ 90,
   LCP < 2.5s, CLS < 0.1 (SC-004). So dung lượng ảnh một bài với bản cũ (SC-005, ≥ 40% giảm).
5. Rich Results Test 3 bài + Disqus hiện bình luận cũ ở bài có bình luận (SC-006, SC-008) — trước đó thêm
   `blog.ngoclb.com` vào Disqus Trusted Domains.
6. Đối chiếu tay 30 bài với bản live cũ (SC-002) — checklist trong tasks.

## 5. Chuyển domain (FR-030 bước 2 — một lần thay đổi)

1. Pages env production: `SITE_INDEXING=true` → retry deploy; kiểm không còn `X-Robots-Tag: noindex`, `robots.txt` có
   `Sitemap`.
2. Ngay sau đó: gỡ custom domain `ngoclb.com`/`www.ngoclb.com` khỏi hosting cũ, gắn vào Pages project `ngoclb-legacy`
   (đã deploy và thử trước trên URL `*.pages.dev` của nó: `curl -sI https://<legacy>.pages.dev/vultr-vps` → 302 đối tác,
   `curl -sI 'https://<legacy>.pages.dev/2022/07/fish-shell-abbr/?a=1'` → 301 `https://blog.ngoclb.com/2022/07/fish-shell-abbr/?a=1`).
3. `npm run check:live -- --origin https://ngoclb.com --expect-host blog.ngoclb.com` → mọi URL đúng **một bước**: 301 tới
   URL chuẩn trên `blog.ngoclb.com`, affiliate 302 thẳng tới đối tác (SC-001 phần 2).
4. Search Console: verify property `blog.ngoclb.com`, gửi `sitemap.xml`, chạy Change of Address từ `ngoclb.com`.
5. Theo dõi 8 tuần (SC-007): Search Console hiển thị/nhấp, lỗi 404 mới; GA4 có dữ liệu.

**Rollback**: gỡ custom domain khỏi `ngoclb-legacy` + gắn lại hosting cũ; đặt lại `SITE_INDEXING` trống và redeploy.
