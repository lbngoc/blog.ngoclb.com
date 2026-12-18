# Implementation Plan: Trang hub tối giản tại ngoclb.com

**Branch**: `feat/004-hub` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-hub/spec.md`

## Summary

`ngoclb.com/` (và `www.`) thành trang hub tĩnh tối giản: tên, role, tagline, 3 lối vào Blog / Work / About, 4 link social,
hình khối CSS + canvas trôi chậm có parallax, nút đổi theme. Hub là site thứ 4 của cùng codebase (`SITE=hub`), build sẵn
rồi commit vào `legacy-domain/public/`; Function của `ngoclb-legacy` chọn theo host để trả file hub cho `ngoclb.com`/`www`
và giữ nguyên mọi redirect còn lại (kể cả `luongbaongoc.com/`). Chi tiết quyết định ở [research.md](research.md).

1. **Registry** (R1): `HUB` riêng + `ALL_SITES` trong `src/_data/sites.js`; `SITES` 3 site không đổi ⇒ menu, verify, check-live
   của 3 site không bị ảnh hưởng.
2. **Build hub** (R2, R5): `SITE=hub` → `_site/hub/`; layout `layouts/hub.njk` riêng (dùng lại `theme-script.njk`);
   `src/sites/hub/{index.njk,404.njk,hub.js,icon.svg}`; dùng lại `src/shared/robots.txt.njk` + `sitemap.xml.njk` (thêm
   nhánh hub); token Tailwind tách ra `tokens.css` dùng chung; `hub.css` chỉ quét template hub; fingerprint theo tiền tố
   `/hub-assets/`.
3. **Định tuyến theo host** (R3, R6, R7): `resolve()` trả `{ serve }` cho 4 path hub trên host ngoclb; Function gọi
   `env.ASSETS.fetch` và gắn header (noindex chỉ trên `*.pages.dev`); `_routes.json` loại `/hub-assets/*` khỏi Function;
   `404.html` chặn SPA fallback.
4. **Commit + kiểm lệch** (R8): `legacy:rules` đồng bộ `_site/hub/` vào `legacy-domain/public/` (bỏ meta-refresh cũ);
   `legacy:check` so byte; `npm run build` gồm hub.
5. **JS vanilla** (R9, R10): `hub.js` ≤ 5 KB gzip — theme toggle (cookie chung) + canvas hình khối, parallax chuột / độ
   nghiêng (không xin quyền), dừng khi ẩn / ngoài màn hình / reduced-motion, lỗi thì im lặng.
6. **SEO** (R11): canonical `https://ngoclb.com/`, OG ảnh chân dung (URL about), JSON-LD `WebSite` + `Person` dùng chung
   `@id`; index ngay (không công tắc env).
7. **Kiểm** (R12): unit test (resolve/Function/registry/đồng bộ/routes/theme cookie), `verify --site hub`, `check-live`
   coi `/` là ngoại lệ hub; kiểm thủ công Lighthouse/axe/reduced-motion/no-JS.
8. **Constitution 1.2.0** (R13): đã sửa trong nhánh, commit đầu tiên.
9. **Logo + favicon** (R14, R14a — đã chọn **B · Prompt**, áp cho **cả 4 site**): logo SVG inline một nguồn
   (`partials/logo.njk`) thay `⌈ ngoclb ⌋` ở header 3 site + trên hub; con trỏ nháy CSS 4 s rồi dừng (WCAG 2.2.2,
   reduced-motion tắt); `npm run brand` sinh bộ favicon PNG/ICO + `manifest.json` từ `src/assets/brand/icon.svg` vào
   `content/static/` (cùng path cũ, commit, `brand:check` trong CI). FR-016 nới cho riêng phần brand.
10. **Làm lại giao diện hub — terminal + arcade** (R15, bổ sung 2026-12-18 sau converge, FR-010a): `profile.hub`
    (`command`, `line`) thay role/tagline trên trang hub (title/JSON-LD giữ role); dòng lệnh gõ chữ CSS + glitch tên 1 lần;
    card lối vào cao bằng nhau, viền dày + bóng cứng màu theo site, nổi/lún; nền lưới + scanline + HUD; JetBrains Mono 700
    tự host (`font-display: optional` + preload); CSS card/nút trong `arcade.css` dùng chung (spec 006 (`feat/006-arcade-theme-sites`) áp cho 3 site).

## Technical Context

**Language/Version**: JavaScript (ESM cho build/Function; classic script cho `hub.js`), Node ≥ 24

**Primary Dependencies**: Eleventy 3.1, Tailwind CSS 4 (CLI), sharp (đã có qua `@11ty/eleventy-img`, chỉ đọc kích thước ảnh
OG), Cloudflare Pages Functions (`env.ASSETS`), wrangler (preview). **Không thêm dependency mới**; client: 0 thư viện.

**Storage**: file trong repo; output commit ở `legacy-domain/public/`; cookie `theme` phía client

**Testing**: `node --test` (`test/**/*.test.js`), `scripts/verify.mjs --site hub`, `legacy:check`, `scripts/check-live.mjs`,
Lighthouse/axe thủ công

**Target Platform**: Cloudflare Pages project `ngoclb-legacy` (không build, có Function), trình duyệt hiện đại (canvas 2D,
IntersectionObserver, matchMedia `change`); trình duyệt cũ/không JS nhận bản tĩnh

**Project Type**: static site generator nhiều site (web) + Pages Function định tuyến

**Performance Goals** (R15: font ≤ 16 KB tính vào tổng ≤ 50 KB): CWV xanh mobile (LCP < 2.5 s, CLS < 0.1, INP < 200 ms); Lighthouse ≥ 95 cả 4 nhóm; canvas ≤ 1 vòng
rAF, dừng khi ẩn

**Constraints**: JS ≤ 5 KB gzip, tổng trang ≤ 50 KB gzip; 0 request host ngoài; output tất định (kiểm lệch byte); không đổi
output blog/work/about; không đổi kết quả của 424 URL inventory ngoài `/`; không thao tác domain/cấu hình Pages

**Scale/Scope**: 1 trang + 404 + robots + sitemap; 4 host; ~10 file nguồn mới/sửa; 1 Function

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.* — Constitution **1.2.0**.

| Nguyên tắc | Đánh giá (trước / sau thiết kế) |
|------------|---------------------------------|
| I. Không mất nội dung, không gãy link | ✅ 1.2.0 ghi đủ 4 ngoại lệ trên host `ngoclb.com`/`www`: `/`, `/index.html`, `/robots.txt`, `/sitemap.xml` (sửa sau /speckit-analyze C1 — bản đầu chỉ ghi gốc `/`). Ba path sau không có trong inventory 424 URL; robots/sitemap cũ của Hugo được thay bằng bản của hub có chủ đích. Favicon/`/css`/`/images` vẫn 301. `luongbaongoc.com` không đổi. Verify + unit test + check-live chặn trùng path. |
| II. Mobile-first & hiệu năng | ✅ Hub vanilla JS, 0 dependency runtime (1.2.0); font mono tự host trong `/hub-assets/` (R15 — không phải "font ngoài"/CDN), `font-display: optional` ⇒ không CLS, không dùng cho h1 (LCP); hiệu ứng chữ chỉ CSS, tắt khi reduced-motion; ngân sách gzip kiểm tự động; LCP là chữ, canvas fixed + fade (không CLS); reduced-motion. Không có ảnh nội dung ⇒ quy tắc `eleventy-img` không áp dụng (ảnh OG là URL ảnh đã tối ưu ở about). Favicon/icon thương hiệu (US5) là file tĩnh sinh bằng `sharp` qua `npm run brand`, không phải ảnh nội dung ⇒ không thuộc quy tắc `eleventy-img` (bộ icon cũ của theme cũng là file tĩnh). |
| III. Một nguồn duy nhất (DRY) | ✅ Logo một partial, icon một SVG nguồn cho mọi favicon của 4 site; token tách `tokens.css` dùng chung; dữ liệu từ `profile.js` + registry; `personNode()` dùng chung; robots/sitemap shared. ⚠️ Logic cookie theme có bản thứ 3 (`hub.js`) — xem Complexity Tracking. |
| IV. SEO-first | ✅ title/description/canonical `ngoclb.com`, OG, JSON-LD `WebSite`/`Person`, sitemap riêng; không chuỗi redirect (hub 200 trực tiếp, `/index.html` 200). Không RSS (đúng: chỉ blog). |
| V. Đơn giản & dễ viết bài | ✅ Không chạm luồng viết bài. Dùng Eleventy có sẵn, không plugin mới. |
| Ràng buộc kỹ thuật | ✅ Eleventy + Nunjucks + Tailwind; `SITE=hub`, output `_site/hub/` rồi đưa vào `legacy-domain/`; Pages Function; dark mode; WCAG AA. |
| Quy trình | ✅ Kiểm mobile + desktop × light + dark (quickstart §3–§6) trước PR. |

Kết quả: **PASS** (1 điểm cần biện minh, không phải vi phạm chặn).

## Project Structure

### Documentation (this feature)

```text
specs/004-hub/
├── plan.md              # File này
├── research.md          # R1–R13
├── data-model.md        # registry HUB, path hub, resolve(), cookie, output commit
├── quickstart.md        # kiểm end-to-end
├── contracts/
│   ├── routing-contract.md   # định tuyến theo host, header, _routes.json, ngoại lệ nguyên tắc I
│   ├── ui-contract.md        # HTML, trợ năng, trang trí, SEO, nút theme, ngân sách
│   └── build-contract.md     # lệnh npm, verify hub, deploy, rollback
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (chưa tạo)
```

### Source Code (repository root)

```text
.specify/memory/constitution.md          # 1.2.0 (đã sửa)
src/
├── _data/
│   ├── sites.js                         # + HUB, ALL_SITES, `blurb` cho lối vào; resolveSite tra ALL_SITES
│   └── site.js                          # indexing lấy từ registry khi có (hub = true); menu vẫn từ SITES
├── _includes/layouts/hub.njk            # MỚI — head tối giản + theme-script.njk, không base.njk
├── _includes/layouts/base.njk           # + link icon/apple-touch/manifest/theme-color (R14a)
├── _includes/partials/logo.njk          # MỚI — logo B SVG inline (nguồn duy nhất)
├── _includes/partials/header.njk        # ⌈ ngoclb ⌋ → logo.njk
├── shared/sitemap.xml.njk               # + nhánh site.key == "hub"
├── sites/hub/                           # MỚI
│   ├── index.njk                        # trang hub (ui-contract §1)
│   ├── 404.njk                          # 404.html tối giản
│   ├── hub.js                           # vanilla: theme toggle + canvas (passthrough → /hub-assets/hub.js)
│   └── icon.svg                         # → /hub-assets/icon.svg
├── assets/brand/icon.svg                # MỚI — icon >_ nguồn của mọi favicon
├── assets/fonts/                        # MỚI (R15) — jetbrains-mono-700.woff2 (subset Latin) + OFL.txt → /hub-assets/jbm-700.woff2
└── assets/css/
    ├── brand.css                        # MỚI — nháy con trỏ (import vào main.css + hub.css)
    ├── arcade.css                       # MỚI (R15) — card/nút/nhãn arcade dùng chung; spec 004 chỉ import vào hub.css
    ├── tokens.css                       # MỚI — @theme + custom-variant dark (tách từ main.css); + accent-400 (R15)
    ├── main.css                         # @import "./tokens.css" (output 3 site không đổi)
    └── hub.css                          # MỚI — tailwind source(none) + tokens + lớp trang trí
lib/
├── fingerprint.js                       # tiền tố asset làm tham số (mặc định /assets/)
├── theme-cookie.js                      # MỚI — hằng cookie theme dùng chung cho test
├── brand/ico.js                         # MỚI — đóng gói PNG 16+32 thành favicon.ico
└── filters/json-ld.js                   # + hubJsonLd() (WebSite + personNode, sameAs + subdomain)
eleventy.config.js                       # lặp ALL_SITES; nhánh SITE=hub: ignore content/shared _redirects,_headers; bỏ passthrough thừa
scripts/
├── brand.mjs                            # MỚI — npm run brand / brand:check: sinh favicon PNG/ICO + manifest.json
├── fingerprint-assets.mjs               # + --prefix
├── verify.mjs                           # + nhánh --site hub (build-contract §2)
└── check-live.mjs                       # legacy: `/` mong 200 hub; + /robots.txt, /sitemap.xml
legacy-domain/
├── lib/resolve.js                       # + HUB_PATHS ⇒ { serve }
├── functions/[[path]].js                # serve ⇒ env.ASSETS.fetch + header
├── generate-rules.mjs                   # + đồng bộ/kiểm lệch _site/hub → public/, bỏ meta-refresh
├── public/                              # index.html, 404.html, robots.txt, sitemap.xml, hub-assets/** (sinh, commit)
│   ├── _routes.json                     # MỚI, viết tay
│   └── _headers                         # MỚI, viết tay
└── README.md                            # cập nhật định tuyến hub, lệnh, thử cục bộ
test/
├── legacy-domain.test.js                # + nhánh serve theo host
├── hub-function.test.js                 # MỚI — Function + ASSETS mock, header
├── hub-sync.test.js                     # MỚI — đồng bộ/kiểm lệch, _routes.json bất biến
├── sites.test.js                        # + HUB/ALL_SITES, SITES vẫn 3, menu không có hub
└── theme-cookie.test.js                 # MỚI — 3 nơi cùng thuộc tính cookie
content/static/                          # favicon*.png, favicon.ico, apple-touch-icon.png, android-chrome-*.png, manifest.json (sinh lại, commit)
package.json                             # + build:hub, verify:hub, dev:hub, legacy:build, brand, brand:check; build gồm hub + brand:check
```

**Structure Decision**: giữ cấu trúc nhiều site của 003 (`src/sites/<s>/`, `src/shared/`, `_site/<s>/`); hub thêm một thư
mục site và một layout riêng, phần triển khai nằm trong `legacy-domain/` vốn đã là project của domain gốc.

## Complexity Tracking

| Điểm lệch | Vì sao cần | Phương án đơn giản hơn bị loại vì |
|-----------|------------|-----------------------------------|
| Logic cookie theme có bản thứ 3 trong `hub.js` (ngoài `theme-script.njk` inline và `main.js`) — nguyên tắc III | Hub không được nạp Alpine/`main.js` (1.2.0, ngân sách 5 KB); không có bundler để chia sẻ module với `main.js` | Đổi `main.js`/`theme-script.njk` thành module dùng chung ⇒ đổi output 3 site (trái FR-016) và thêm request. Giảm rủi ro bằng `lib/theme-cookie.js` + test so 3 nơi |
| Function xử lý `/` thay vì phục vụ tĩnh thuần (khác mô tả ban đầu "không qua Function") | `ngoclb-legacy` phục vụ cả `luongbaongoc.com`; file tĩnh không phân biệt host (spec Q 2026-12-14) | Tách project cho luongbaongoc (thao tác domain, rủi ro 522); để luongbaongoc `/` hiện hub (đổi hành vi 003) |
