# Contract — build & deploy (4 Pages project, 1 repo)

## 1. Lệnh npm

| Lệnh | Kết quả | Thoát ≠ 0 khi |
|------|---------|---------------|
| `npm run build:blog` / `build:work` / `build:about` | `_site/<s>/` đầy đủ (HTML, CSS, JS, ảnh, `_redirects`, `_headers`, sitemap, robots; blog thêm `index.xml`; about thêm `cv.pdf`) | `SITE` thiếu/sai, front matter sai, slug dành riêng, redirect sai |
| `npm run verify:blog` / `verify:work` / `verify:about` | báo cáo nhóm kiểm (research R8) | có lỗi |
| `npm run build` | build 3 site + verify 3 site (kiểm chéo đầy đủ) | bất kỳ bước nào lỗi |
| `npm test` | unit test (`node --test`) | test hỏng |
| `npm run check:live -- --site <s> --origin <url>` | kiểm URL mẫu trên host thật | sai mã/đích |
| `npm run legacy:rules` | ghi `legacy-domain/functions/_rules.js` + `public/index.html` từ `_site/blog/_redirects` (cần `build:blog` trước) — **commit** kết quả | thiếu `_site/blog/_redirects` |
| `npm run legacy:check` | so bảng rule đã commit với bản build blog (chạy trong `npm run build` ⇒ CI) | lệch ⇒ chạy `legacy:rules` rồi commit |

`SITE` không đặt ⇒ build dừng: `SITE phải là một trong blog|work|about`.

## 2. Pages project

| Project | Custom domain | Build command | Output | Root dir |
|---------|---------------|---------------|--------|----------|
| blog (project hiện tại) | `blog.ngoclb.com` | `npm run build:blog && npm run verify:blog` | `_site/blog` | `/` |
| `ngoclb-work` (mới) | `work.ngoclb.com` | `npm run build:work && npm run verify:work` | `_site/work` | `/` |
| `ngoclb-about` (mới) | `about.ngoclb.com` | `npm run build:about && npm run verify:about` | `_site/about` | `/` |
| `ngoclb-legacy` | `ngoclb.com`, `www.ngoclb.com`, **`luongbaongoc.com`, `www.luongbaongoc.com`** | (trống — không build, chỉ upload `public/` + `functions/` đã commit) | `public` | `legacy-domain` |

Biến môi trường (Production; Preview giữ `SITE_INDEXING` trống): `NODE_VERSION=24`; blog `GA4_ID`, `SITE_INDEXING=true`;
work/about `GA4_ID` (cùng property), `SITE_INDEXING=true` sau khi check live đạt.

## 3. Build watch paths

Cloudflare: Settings → Builds → Build watch paths (include / exclude, glob). Dùng **include** (liệt kê thứ site thật sự
dùng) cho ngắn. **Lõi** chung blog/work/about: `package*.json`, `eleventy.config.js`, `lib/*`, `scripts/*`, `src/_data/*`, `src/_includes/*`, `src/assets/*`, `src/shared/*`, `content/static/*`.

| Project | Include = lõi + | Exclude |
|---------|-----------------|---------|
| blog | `src/sites/blog/*`, `content/posts/*`, `content/pages/*`, `content/terms/*`, `content/projects/*`, `content/images/*`, `legacy/*` | — |
| work | `src/sites/work/*`, `content/projects/*`, `content/images/*` | `src/_data/popular.json` |
| about | `src/sites/about/*`, `content/about/*`, `content/projects/*`, `content/images/profile.jpg`, `assets/fonts/*` | `src/_data/popular.json` |
| legacy | (không dùng lõi) `legacy-domain/*` — bảng rule đã commit, đổi alias/redirect của blog ⇒ `npm run legacy:rules` tạo commit chạm `legacy-domain/` | — |

Ghi chú: `content/projects` có ở cả 3 site (blog: "Recent work" + redirect; about: link mốc kinh nghiệm → work). Exclude
`popular.json` để lần làm mới hằng tuần chỉ build blog. Đổi bài viết (`content/posts/*`) chỉ build blog (+ legacy) — SC-008.
Thêm thư mục gốc mới mà site dùng ⇒ **phải thêm vào include**, nếu không site không tự build lại (bỏ sót chỉ làm thiếu build,
không làm site sai; khắc phục bằng Retry deployment). Watch paths là "best effort" (Cloudflare tính theo file đổi trong push).

## 4. Dữ liệu bên ngoài

| Thứ | Việc trước merge |
|-----|------------------|
| DNS `work`, `about` (zone `ngoclb.com`) | gắn custom domain trong project tương ứng (CNAME tự tạo) |
| `apps.ngoclb.com` (GitHub Pages) | DNS: CNAME `apps` → `lbngoc.github.io` (DNS only). GitHub: repo `lbngoc.github.io` → Settings → Pages → Custom domain `apps.ngoclb.com`, bật Enforce HTTPS. Kiểm `apps.ngoclb.com/ionic-pos-app/` 200. Làm **trước** bước dưới |
| Zone `luongbaongoc.com` | chuyển về Cloudflare (hiện trỏ GitHub Pages), gắn `luongbaongoc.com` + `www` vào `ngoclb-legacy`; duy trì tối thiểu tới khi hết hạn |
| giscus | `giscus.json` (trong PR) thêm origin `https://work.ngoclb.com` — có hiệu lực khi merge |
| GA4 | cùng property; không cần đổi |
| Search Console | thêm property `work.ngoclb.com`, `about.ngoclb.com`, nộp sitemap sau khi bật index |
