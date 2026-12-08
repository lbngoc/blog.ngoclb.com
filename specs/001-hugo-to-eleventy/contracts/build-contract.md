# Contract — Lệnh, biến môi trường, deploy

## npm scripts

| Lệnh | Việc | Thoát ≠ 0 khi |
|------|------|---------------|
| `npm start` | 11ty `--serve` + Tailwind `--watch` song song | — |
| `npm run build` | `npm run build:blog` (`eleventy` → `tailwindcss --minify`) → `npm run verify` | bất kỳ bước nào lỗi |
| `npm run verify` | 5 kiểm tra trên `_site` (research R13): inventory, links, content, redirects, budget | có vi phạm; in danh sách |
| `npm test` | `node --test test/` unit | test fail |
| `npm run migrate` | `scripts/migrate-hugo.mjs --src ../src` → `content/` | URL tính ra ∉ inventory, file lỗi parse |
| `npm run inventory` | `scripts/build-inventory.mjs --src ../src` → `legacy/url-inventory.json` | — (chạy một lần, commit) |
| `npm run check:live -- --origin <url>` | gọi mọi URL inventory trên origin, kiểm mã + số bước + đích | có URL sai |

`migrate` và `inventory` là công cụ một lần, cần `../src`; build không cần.

## Biến môi trường

| Biến | Mặc định | Ý nghĩa |
|------|----------|---------|
| `SITE_INDEXING` | (không đặt) = tắt | `true` ⇒ cho lập chỉ mục (FR-030) |
| `GA4_ID` | (không đặt) | `G-…` ⇒ chèn GA4 (FR-028) |
| `DRAFTS` | (không đặt) | `true` ⇒ build cả bài nháp (chỉ dùng local) |
| `NODE_VERSION` | `24` | Cloudflare Pages build image |

## Cloudflare Pages

- Project nối GitHub repo; production branch `main`; preview cho mọi branch/PR.
- Build command `npm run build`; output `_site`; root `/`.
- Env production: `NODE_VERSION=24`, `GA4_ID=G-…`; `SITE_INDEXING` chỉ đặt `true` ở bước chuyển domain.
- Custom domain: `blog.ngoclb.com`.

### Project thứ hai `ngoclb-legacy` (domain cũ)

- Cùng repo; root directory `legacy-domain`; build command `node build.mjs` (đọc `../src/_data/legacyRedirects.js` và
  `../_site/_redirects` sau khi chạy `npm ci && npm run build:blog` ở gốc — script lo việc này), output `legacy-domain/public`.
- `functions/[[path]].js` xử lý mọi request theo `contracts/url-contract.md` §4; không env.
- Custom domain `ngoclb.com`, `www.ngoclb.com` — **chỉ gắn ở bước chuyển domain** (FR-030 bước 2).

## Output `_site/`

```text
_site/
├── index.html, page/N/, 404.html
├── YYYY/MM/<slug>/index.html (+ tài nguyên bundle)
├── project/<slug>/, portfolio/, about/, <tax>/, <tax>/<term>/
├── images/** (gốc)   img/** (tối ưu)   assets/** (css, js)
├── index.xml  sitemap.xml  robots.txt  _redirects  _headers
└── ads.txt  favicon*  manifest.json  …
```
