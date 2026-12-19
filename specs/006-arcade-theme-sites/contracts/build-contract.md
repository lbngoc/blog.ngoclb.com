# Build Contract: font, CSS, kiểm tra

## 1. Tài nguyên

| Nguồn | Output (mỗi site blog / work / about) | Ghi chú |
|-------|----------------------------------------|---------|
| `src/assets/fonts/jetbrains-mono-700.woff2` (từ 004) | `_site/<s>/assets/fonts/jbm-700.woff2` | passthrough trong `eleventy.config.js`, nhánh 3 site |
| `src/assets/fonts/OFL.txt` | `_site/<s>/assets/fonts/OFL.txt` | giấy phép đi kèm file font phân phối |
| `src/assets/css/arcade.css` (từ 004, **không sửa**) | gộp vào `_site/<s>/assets/main.css` | `main.css`: `@import "./arcade.css" layer(components)` |
| `src/assets/css/arcade-site.css` (mới, 006) | gộp vào `_site/<s>/assets/main.css` | chỉ `main.css` import; hub không |

Lệnh build **không đổi tên / thứ tự**: `build:<s>` = eleventy → tailwind → `fingerprint-assets.mjs`.

## 2. Fingerprint

- `scripts/fingerprint-assets.mjs <dir> [--prefix p]` → `fingerprintSite(dir, prefix)` (`lib/fingerprint.js`): (a) viết lại
  `url(<prefix>…)` trong mọi `*.css` thành `…?v=<hash nội dung file đích>`; (b) **sau đó**, với cache hash mới, gắn `?v=`
  cho `href|src` trong HTML (gồm preload font). Áp cho cả 3 site (`/assets/`) lẫn hub (`/hub-assets/`) — sửa lỗi thứ tự
  của 004 (bước CSS từng chạy sau HTML và chỉ cho hub).
- Hàm băm dùng chung `lib/fingerprint.js` (`hashContent`) ⇒ `?v=` của preload = của `url()` CSS.
- Dùng lại `fingerprintCss` của 004, không viết bản thứ hai.
- `test/fingerprint.test.js`: thêm ca CSS `url(/assets/fonts/x.woff2)` → có `?v=`; `url()` ngoài `/assets/` giữ nguyên;
  chạy lại lần 2 cập nhật `?v=` cũ (idempotent).

## 3. `npm run verify:<s>` — nhóm `arcade` (mới)

Fail (exit 1) khi bất kỳ điều kiện nào trong research R8 (1–7) sai. Dòng tổng kết thêm `arcade ✓|✗` và in:
`arcade: css <gzip> B (mốc <BASE> + <delta>) · font <size> B · decor <n> trang · đọc <m> trang sạch`.

## 4. Kiểm không hồi quy (dev, không nằm trong `npm run build`)

| Lệnh | Việc |
|------|------|
| `node scripts/seo-snapshot.mjs _site/<s> > /tmp/<s>.json` | theo research R8: mỗi trang title / description / canonical / OG / JSON-LD / chữ `<header>`·`<main>`·`<footer>` (bỏ `aria-hidden`) / `href` của `<a>`; + hash `sitemap.xml`, `index.xml`, `_redirects`, `_headers`, `robots.txt` |
| `diff` snapshot `main` ↔ nhánh | rỗng (SC-007) |

## 5. Không đổi

- `package.json` scripts `build`, `build:<s>`, `verify:<s>` — chỉ thêm nhóm trong `verify.mjs`, không thêm dependency.
- Output hub (`_site/hub`, `legacy-domain/public/**`): chỉ đổi chuỗi `?v=` của `hub.css` trong HTML (do sửa thứ tự
  fingerprint) — sinh lại bằng `npm run legacy:build`, commit cùng thay đổi fingerprint; `legacy:check` xanh (SC-009).
- `main.css` thêm `@source not "../../../specs/006-arcade-theme-sites"` (tài liệu spec không được sinh class).
