# legacy-domain — redirect các domain cũ

Pages project **`ngoclb-legacy`**, gắn 4 custom domain: `ngoclb.com`, `www.ngoclb.com`, `luongbaongoc.com`,
`www.luongbaongoc.com`. Một Pages Function (`functions/[[path]].js`) trả mọi request bằng **đúng một bước redirect**
(url-contract §5–§6) tới đích cuối trên `blog.` / `work.` / `about.ngoclb.com` hoặc `apps.ngoclb.com`.

## `ngoclb.com`, `www.ngoclb.com`

| Path | Kết quả |
|------|---------|
| rule affiliate cũ (`/vultr-vps`, `/namesilo/*`, `/envato/*`…) | 302 thẳng URL đối tác (giữ query) |
| rule nội bộ cũ (`/sitemap_index.xml`, `/categories/devtools`) | 301 `https://blog.ngoclb.com/…` |
| path có trong bảng alias (mọi rule 301 tĩnh của blog: alias bài, term, **URL đã chuyển sang work/about**) | 301 tới **đích tuyệt đối** của rule |
| mọi path khác (vd bài `/YYYY/MM/slug/`) | 301 `https://blog.ngoclb.com/<path>?<query>` |

Ví dụ: `/project/auto-rater/` → `https://work.ngoclb.com/auto-rater/`; `/contact` → `https://about.ngoclb.com/`;
`/portfolio/?tech=php` → `https://work.ngoclb.com/?tech=php`.

## `luongbaongoc.com`, `www.luongbaongoc.com`

| Path | Kết quả |
|------|---------|
| `/<repo>` hoặc `/<repo>/…`, `repo` ∈ `app-repos.js` | 301 `https://apps.ngoclb.com/<repo>/…` (giữ query) |
| `/CV_NgocLB_202104.pdf` | 301 `https://about.ngoclb.com/cv.pdf` |
| mọi path khác | 301 `https://about.ngoclb.com/` |

`app-repos.js` là danh sách repo GitHub Pages dự án (`ionic-pos-app`, `releases-catalog`,
`simple-layout-app-release-packages`, `website-templates`); thêm repo = thêm tên, không sửa logic.
`apps.ngoclb.com` là custom domain của user site GitHub Pages (ngoài repo) — phải chạy trước khi gắn `luongbaongoc.com`.

## Cấu hình Pages

| Mục | Giá trị |
|-----|---------|
| Repo | cùng repo blog |
| Root directory | `legacy-domain` |
| Build command | `node build.mjs` |
| Build output directory | `public` |
| Env | `NODE_VERSION=24` |

`build.mjs` build blog (nếu chưa có `../_site/blog/_redirects`) rồi sinh `functions/_rules.js` (`legacy`, `aliases` với đích
tuyệt đối, `appRepos`) từ `src/_data/legacyRedirects.js`, `_site/blog/_redirects` và `app-repos.js` — bảng rule luôn cùng nguồn
với blog. Hai file sinh ra (`functions/_rules.js`, `public/`) không commit.

## Thử cục bộ

```sh
cd legacy-domain && node build.mjs && npx wrangler pages dev public --port 8789
node ../scripts/check-live.mjs --site legacy --origin http://localhost:8789
curl -sI -H "Host: luongbaongoc.com" http://localhost:8789/ionic-pos-app   # 301 → https://apps.ngoclb.com/ionic-pos-app/
```
