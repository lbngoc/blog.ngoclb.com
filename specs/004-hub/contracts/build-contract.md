# Contract — Lệnh build, verify, deploy của hub

Bổ sung `specs/003-multi-site-split/contracts/deploy-contract.md`. Lệnh chạy ở gốc repo.

## 1. Lệnh npm

| Lệnh | Làm gì | Ghi chú |
|------|--------|---------|
| `npm run build:hub` | `rm -rf _site/hub && SITE=hub eleventy && tailwindcss -i src/assets/css/hub.css -o _site/hub/hub-assets/hub.css --minify && node scripts/fingerprint-assets.mjs _site/hub --prefix /hub-assets/` | không phụ thuộc output site khác |
| `npm run verify:hub` | `node scripts/verify.mjs --site hub` | nhóm kiểm riêng của hub (research R12) |
| `npm run dev:hub` | eleventy `--serve` + tailwind `--watch` cho `SITE=hub` | xem nhanh giao diện (không có Function) |
| `npm run legacy:rules` | sinh `functions/_rules.js` + đồng bộ `_site/hub/` → `legacy-domain/public/` | cần `_site/blog/_redirects` và `_site/hub/index.html` |
| `npm run legacy:check` | như trên ở chế độ so sánh; lệch ⇒ exit 1 | trong `npm run build` ⇒ CI |
| `npm run legacy:build` | `npm run build:blog && npm run build:hub && npm run legacy:rules` | một lệnh từ repo sạch tới `legacy-domain/` sẵn sàng preview |
| `npm run preview:legacy` | `wrangler pages dev public` trong `legacy-domain/` (port 8789) | hub + Function như production; SC-008: `legacy:build` + `preview:legacy` = 2 lệnh |
| `npm run brand` | `node scripts/brand.mjs` — sinh favicon PNG/ICO + `manifest.json` vào `content/static/` từ `src/assets/brand/icon.svg` | chạy khi đổi icon, commit kết quả |
| `npm run brand:check` | `node scripts/brand.mjs --check` — lệch byte ⇒ exit 1 | trong `npm run build` |
| `npm run build` | `brand:check` → build blog, work, about, **hub** → verify cả 4 → `legacy:check` | CI `build.yml` không đổi |
| `npm run check:live -- --site legacy --origin <url>` | kiểm 424 URL inventory, `/` mong 200 hub, `/robots.txt`, `/sitemap.xml` 200 | local hoặc production |

Quy trình đổi hub: sửa nguồn → `npm run legacy:build` (hoặc `build:hub && legacy:rules` khi `_site/blog` đã có) → commit cả nguồn lẫn `legacy-domain/public/**`.
Đổi dữ liệu dùng chung (profile, registry) cũng phải chạy lại (CI báo nếu quên).

## 2. Verify hub — điều kiện fail

1. Thiếu 1 trong 3 lối vào hoặc URL khác `SITES[k].origin + "/"`; thiếu 1 trong 4 link social / sai URL so với profile.
2. Canonical hoặc `og:url` ≠ `https://ngoclb.com/`; thiếu title/description/`og:image`.
3. JSON-LD không parse được, thiếu `WebSite` hoặc `Person`, `sameAs` thiếu social/subdomain.
4. Có `noindex` (meta) hoặc robots.txt có `Disallow: /`, thiếu dòng `Sitemap:`; sitemap khác đúng 1 URL `https://ngoclb.com/`.
5. Có chữ "freelanc" (không phân biệt hoa thường) trong bất kỳ file output nào.
6. Tham chiếu tài nguyên tới host ngoài (`<script src>`, `<link href>` stylesheet/icon/preload, CSS `url()`, `@import`),
   hoặc có chuỗi `alpine`.
7. Nội dung chính (h1, dòng lệnh `profile.hub.command`, dòng `profile.hub.line`, 3 lối vào, 4 social) không nằm trong HTML tĩnh.
8. Tham chiếu `/hub-assets/…` không có file; file trong output nằm ngoài tập sở hữu (data-model §4).
9. Một path output (trừ `/`) trùng URL trong `legacy/url-inventory.json` hoặc `from` của `functions/_rules.js`.
10. Vượt ngân sách gzip (ui-contract §6) — tổng gồm font tự host; font tham chiếu trong `hub.css` phải có file.
11. Đích lối vào không tồn tại khi site đó đã build (`_site/<k>/index.html`) — dùng lại kiểm chéo hiện có.

## 3. Deploy

- Project `ngoclb-legacy`: cấu hình **không đổi** (không build command, output `public`, root `legacy-domain`, watch paths
  include `legacy-domain/*`). Merge PR có thay đổi trong `legacy-domain/` ⇒ Cloudflare upload `public/` + `functions/`.
- Không thao tác domain (cả 4 domain đã gắn, project đã có production — tránh sự cố 522 của 003).
- Sau merge: `check:live` cho `legacy` (`https://ngoclb.com`, `https://www.ngoclb.com`) và `luongbaongoc`
  (`https://luongbaongoc.com`, `https://www.luongbaongoc.com`) trong ≤ 30 phút (SC-008).
- Search Console: property domain `ngoclb.com` (nếu đã có) — nộp `https://ngoclb.com/sitemap.xml` (bước thủ công).
- Rollback: revert PR (hub mất, `/` quay về redirect như trước — `resolve()` cũ), không cần thao tác Cloudflare.

## 4. Verify thương hiệu (3 site + hub)

- Header mọi trang 3 site chứa `class="logo"` SVG có `<title>ngoclb</title>`; không còn chuỗi `⌈ ngoclb ⌋` trong header.
- Head mọi trang 3 site có `rel="icon"` tới `/favicon.svg` và `/favicon.ico`, `rel="manifest"`; các file đó tồn tại trong output.
- `manifest.json` parse được, `name` = `"ngoclb"`; không chuỗi `Chunky Poster` trong output 4 site.
- CSS output có `@keyframes logo-blink`, `animation` có số lần lặp hữu hạn ≤ 5 và khối `prefers-reduced-motion` đặt `none`.
- Ngân sách SC-011: gzip(SVG logo inline trong header) + gzip(phần `brand.css` trong CSS output) ≤ 3 KB; in số đo.
- Head có đúng 2 `meta name="theme-color"` với `media` light/dark.
