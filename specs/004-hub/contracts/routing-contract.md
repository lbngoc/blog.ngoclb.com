# Contract — Định tuyến `ngoclb-legacy` sau khi có hub

Bổ sung (không thay thế) `specs/003-multi-site-split/contracts/url-contract.md` §5–§6. Đây là thứ `test/legacy-domain.test.js`,
`test/hub-*.test.js`, `verify --site hub` và `scripts/check-live.mjs` kiểm. Mọi gì không nhắc ở đây giữ nguyên contract 003.

## 1. Host `ngoclb.com`, `www.ngoclb.com`

| Request | Kết quả | Ghi chú |
|---------|---------|---------|
| `GET /` (mọi query) | **200** `text/html`, nội dung = `public/index.html` | không redirect; canonical `https://ngoclb.com/` |
| `GET /index.html` | **200**, như `/` | không để Pages 308 |
| `GET /robots.txt` | **200** `text/plain` = `public/robots.txt` | trước đây 301 → blog |
| `GET /sitemap.xml` | **200** XML = `public/sitemap.xml` | chỉ 1 `<loc>https://ngoclb.com/</loc>` |
| `GET /hub-assets/<file có>` | **200** tĩnh, `Cache-Control: … immutable` | không qua Function |
| `GET /hub-assets/<không có>` | **404** = `public/404.html` | không SPA fallback |
| `HEAD` các path trên | như `GET`, không body | |
| mọi path khác (bài `/YYYY/MM/slug/`, alias, affiliate, `/favicon.ico`, `/index.xml`, `/sitemap_index.xml`, `/404.html`…) | **y hệt trước hub** | 301 một bước tới blog/work/about, 302 affiliate, giữ query |

Header phản hồi hub (`/`, `/index.html`, `/robots.txt`, `/sitemap.xml`) do Function gắn:

| Header | Giá trị |
|--------|---------|
| `Cache-Control` | `public, max-age=0, must-revalidate` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-Robots-Tag` | `noindex` **chỉ khi** host kết thúc bằng `.pages.dev`; production không có |
| `Content-Type` | giữ của asset (`text/html; charset=utf-8`, `text/plain`, `application/xml`) |

## 2. Host `luongbaongoc.com`, `www.luongbaongoc.com`

**Không đổi** so với 003 cho mọi path, kể cả `/` (301 → `https://about.ngoclb.com/`), `/robots.txt`, `/sitemap.xml`,
`/index.html`. Ngoại lệ duy nhất chấp nhận được: `/hub-assets/*` phục vụ file tĩnh (path chưa từng tồn tại).

## 3. Host `*.pages.dev` (preview / alias production của project)

Như host `ngoclb.com` (Function coi mọi host không thuộc luongbaongoc là nhánh ngoclb) + `X-Robots-Tag: noindex` trên phản
hồi hub. `wrangler pages dev` (localhost) cũng đi nhánh ngoclb.

## 4. File định tuyến (viết tay, commit trong `legacy-domain/public/`)

`_routes.json`:

```json
{ "version": 1, "include": ["/*"], "exclude": ["/hub-assets/*"] }
```

`_headers`: `/hub-assets/*` → `Cache-Control: public, max-age=31536000, immutable`, `X-Content-Type-Options: nosniff`.

Bất biến (test): `exclude` chỉ chứa `HUB.assetPrefix + "*"`; không path nào trong `exclude` khớp một URL của
`legacy/url-inventory.json` hay `from` của `functions/_rules.js`.

## 5. Ngoại lệ có chủ đích so với nguyên tắc I

| Path (host ngoclb) | Trước hub | Sau hub |
|--------------------|-----------|---------|
| `/` | 301 → `blog.ngoclb.com/` | 200 hub |
| `/index.html` | 301 → `blog.ngoclb.com/index.html` | 200 hub |
| `/robots.txt` | 301 → blog | 200 robots của hub |
| `/sitemap.xml` | 301 → blog | 200 sitemap của hub |

Không ngoại lệ nào khác. `check-live --site legacy` coi `/` của inventory (`kind: page`) là ngoại lệ này.
