# legacy-domain — redirect domain cũ `ngoclb.com`

Pages project thứ hai **`ngoclb-legacy`**, gắn custom domain `ngoclb.com` và `www.ngoclb.com`. Một Pages Function
(`functions/[[path]].js`) trả mọi request bằng **đúng một bước redirect** (url-contract §4, FR-021):

| Path | Kết quả |
|------|---------|
| khớp rule affiliate cũ (`/vultr-vps`, `/namesilo/*`, `/envato/*`…) | 302 thẳng URL đối tác (giữ query) |
| alias / rule nội bộ cũ (`/contact/`, `/sitemap_index.xml`…) | 301 thẳng URL chuẩn trên `blog.ngoclb.com` |
| mọi path khác | 301 `https://blog.ngoclb.com/<path>?<query>` |

## Cấu hình Pages

| Mục | Giá trị |
|-----|---------|
| Repo | cùng repo blog |
| Root directory | `legacy-domain` |
| Build command | `node build.mjs` |
| Build output directory | `public` |
| Env | `NODE_VERSION=24` |

`build.mjs` build blog (nếu chưa có `../_site/_redirects`) rồi sinh `functions/_rules.js` từ
`src/_data/legacyRedirects.js` và `_site/_redirects` — nên bảng rule luôn cùng nguồn với blog. Hai file sinh ra
(`functions/_rules.js`, `public/`) không commit.

## Thử cục bộ

```sh
cd legacy-domain && node build.mjs && npx wrangler pages dev public --port 8789
node ../scripts/check-live.mjs --origin http://localhost:8789 --expect-host blog.ngoclb.com
```
