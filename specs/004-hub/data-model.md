# Data Model: Trang hub tối giản tại ngoclb.com

**Spec**: [spec.md](spec.md) | **Research**: [research.md](research.md)

Không có cơ sở dữ liệu. "Dữ liệu" là module `_data` / `lib` lúc build, file output commit và một cookie phía client.

## 1. Registry: `HUB` (mới, `src/_data/sites.js`)

| Trường | Giá trị | Ghi chú |
|--------|---------|---------|
| `key` | `"hub"` | giá trị `SITE` |
| `origin` | `"https://ngoclb.com"` | canonical, `site.url` |
| `name` | `"ngoclb"` | `og:site_name`, `WebSite.name` |
| `description` | câu giới thiệu ngắn (≤ 160 ký tự, có role + tagline) | meta description |
| `feed` / `comments` | `false` / `false` | |
| `indexing` | `true` (cố định) | không đọc `SITE_INDEXING` (R6) |
| `outDir` | `"_site/hub"` | |
| `templates` | `"src/sites/hub/"` | |
| `content` | `[]` | không đọc thư mục content nào |
| `taxonomies` | `[]` | |
| `assetPrefix` | `"/hub-assets/"` | dùng cho `_routes.json`, fingerprint, verify |
| `deployDir` | `"legacy-domain/public"` | đích đồng bộ (R8) |

- `ALL_SITES = { ...SITES, hub: HUB }` — `resolveSite` / `currentSite` tra ở đây; `SITES` (3 site) **không đổi**.
- Ràng buộc: `HUB.origin` không được là host đích của bất kỳ redirect nào; `HUB` không xuất hiện trong `site.menu`.

## 2. Lối vào site (suy ra, không lưu riêng)

Sinh trong template hub từ `SITES` (thứ tự blog → work → about):

| Trường | Nguồn |
|--------|-------|
| `label` | `SITES[k].name` (Blog / Work / About) |
| `url` | `SITES[k].origin + "/"` |
| `blurb` | `SITES[k].blurb` (trường mới ≤ 60 ký tự trong registry; 3 site không đọc nên output không đổi) |

Kiểm: đủ 3, URL tuyệt đối, trùng khớp origin registry; đích tồn tại (kiểm chéo `_site/<k>/index.html` khi đã build).

## 3. Hồ sơ tác giả (đã có, `src/_data/profile.js`) — hub chỉ đọc

**Bổ sung R15**: trường mới `hub` (chỉ hub đọc; 3 site không dùng):

| Trường | Kiểu | Giá trị | Ràng buộc |
|--------|------|---------|-----------|
| `hub.command` | string | `vibe-coder --fullstack` | ≤ 32 ký tự ASCII (độ rộng gõ chữ tính theo ký tự); hiển thị sau `> ` |
| `hub.line` | string | `Mostly remote, coding from the farm these days.` | ≤ 80 ký tự; không "freelanc" |

`role`, `tagline` giữ nguyên (about, footer, CV, JSON-LD `jobTitle` của 3 site và title/JSON-LD hub).

`name`, `brand`, `role`, `tagline`, `email`, `social[] { key, label, url }` (GitHub, LinkedIn, Stack Overflow), `avatar`
(chỉ dùng làm `og:image` qua URL about). Link social trên hub = `social[]` + `mailto:` + `email` (4 link).

## 4. Danh sách path hub (`HUB_PATHS` + tập file sở hữu)

| Path request | Host | Xử lý | File |
|--------------|------|-------|------|
| `/`, `/index.html` | nhánh ngoclb (`HUB_HOSTS`, xem §5) | Function → ASSETS | `index.html` |
| `/robots.txt` | như trên | Function → ASSETS | `robots.txt` |
| `/sitemap.xml` | như trên | Function → ASSETS | `sitemap.xml` |
| `/hub-assets/*` | mọi host | tĩnh (`_routes.json` exclude) | `hub-assets/**` |
| `/hub-assets/<không có>` (path tĩnh duy nhất có thể không tồn tại) | mọi host | tĩnh 404 | `404.html` |
| mọi path khác | mọi host | Function → redirect như hiện nay | — |

- **Tập file hub sở hữu** trong `legacy-domain/public/`: `index.html`, `404.html`, `robots.txt`, `sitemap.xml`,
  `hub-assets/**`. File viết tay, không thuộc hub: `_routes.json`, `_headers`.
- **Ràng buộc**: không file hub nào (ngoài `/` — có trong inventory dạng `page`) trùng một path của
  `legacy/url-inventory.json` hay `from` của bảng rule (`functions/_rules.js`).

## 5. Quyết định định tuyến (mở rộng `resolve()` trong `legacy-domain/lib/resolve.js`)

```text
resolve(url, rules, host) →
  | { serve: "/" | "/robots.txt" | "/sitemap.xml" }        # mới: host không thuộc luongbaongoc, path ∈ HUB_PATHS
  | { status: 301 | 302, location: <URL tuyệt đối> }        # như hiện nay
```

Thứ tự: host luongbaongoc → nhánh cũ (không bao giờ `serve`) → `HUB_PATHS` → legacy → alias → blog cùng path.
"Host nhánh ngoclb" (`HUB_HOSTS`) = mọi host không thuộc `luongbaongoc.com`/`www` (gồm `ngoclb.com`, `www.ngoclb.com`, `localhost`, `*.pages.dev`); production chỉ có `ngoclb.com`/`www`,
các host còn lại là preview/dev (routing-contract §3).
`HUB_PATHS` so khớp path chính xác (`/index.html` → `serve: "/"`); query bị bỏ qua khi quyết định, giữ nguyên khi fetch.

## 6. Cookie theme (đã có, dùng chung)

| Thuộc tính | Giá trị |
|------------|---------|
| tên / giá trị | `theme` = `light` \| `dark` (thiếu = theo hệ điều hành) |
| phạm vi | `Domain=ngoclb.com` khi host thuộc `ngoclb.com`, ngược lại host hiện tại |
| khác | `Path=/; Max-Age=31536000; SameSite=Lax`; `Secure` khi HTTPS; xoá = `Max-Age=0` |

Trạng thái nút: `system → light → dark → system` (giống `main.js`). Hằng dùng chung đặt ở `lib/theme-cookie.js` để test so
3 nơi cài đặt (inline `theme-script.njk`, `main.js`, `hub.js`).

## 7. Output commit (`legacy-domain/`)

| File | Sinh bởi | Kiểm lệch |
|------|----------|-----------|
| `functions/_rules.js` | `legacy:rules` (từ `_site/blog/_redirects`) | có (như hiện nay) |
| `public/index.html`, `404.html`, `robots.txt`, `sitemap.xml`, `hub-assets/**` | `legacy:rules` (đồng bộ từ `_site/hub/`) | có (mới) |
| `public/_routes.json`, `public/_headers` | viết tay | test riêng |

Chuyển trạng thái: nguồn đổi → `npm run build:hub` + `npm run legacy:rules` → commit. Quên bước sinh lại ⇒ `legacy:check`
(CI) đỏ.

## 8. Bộ nhận diện (mới — R14a)

| Mục | Nguồn / file | Ràng buộc |
|-----|--------------|-----------|
| Logo | `src/_includes/partials/logo.njk` (SVG inline, viewBox `0 0 148 40`) | một nguồn cho header 3 site + hub; `role="img"` + `<title>ngoclb</title>`; chữ `currentColor`; `>` accent, con trỏ `.logo-cursor` primary (dark: primary-400) |
| Icon | `src/assets/brand/icon.svg` (32×32) | nguồn duy nhất của mọi favicon; không phụ thuộc theme |
| Favicon sinh | `content/static/favicon-16x16.png`, `favicon-32x32.png`, `favicon.ico` (16+32), `apple-touch-icon.png` (180), `android-chrome-192x192.png`, `android-chrome-512x512.png` | cùng path cũ (URL cũ vẫn 200); sinh bằng `npm run brand`, commit, `brand:check` so byte |
| `manifest.json` | `content/static/manifest.json` (sinh) | `name`/`short_name` = `"ngoclb"`, `icons` 192 + 512, `theme_color` `#1d63d1`, `background_color` `#ffffff`, `display` `standalone` |
| `favicon.svg` | passthrough `icon.svg` → `/favicon.svg` (3 site), `/hub-assets/icon.svg` (hub) | path mới, không trùng inventory |
| Nháy con trỏ | `src/assets/css/brand.css` | `animation: logo-blink 1s steps(1, end) 4` (≤ 5 s); `prefers-reduced-motion: reduce` ⇒ `none` |
