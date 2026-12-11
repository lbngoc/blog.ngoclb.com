# Contract — build & deploy (4 Pages project, 1 repo)

## 1. Lệnh npm

| Lệnh | Kết quả | Thoát ≠ 0 khi |
|------|---------|---------------|
| `npm run build:blog` / `build:work` / `build:about` | `_site/<s>/` đầy đủ (HTML, CSS, JS, ảnh, `_redirects`, `_headers`, sitemap, robots; blog thêm `index.xml`; about thêm `cv.pdf`) | `SITE` thiếu/sai, front matter sai, slug dành riêng, redirect sai |
| `npm run verify:blog` / `verify:work` / `verify:about` | báo cáo nhóm kiểm (research R8) | có lỗi |
| `npm run build` | build 3 site + verify 3 site (kiểm chéo đầy đủ) | bất kỳ bước nào lỗi |
| `npm test` | unit test (`node --test`) | test hỏng |
| `npm run check:live -- --site <s> --origin <url>` | kiểm URL mẫu trên host thật | sai mã/đích |
| `cd legacy-domain && node build.mjs` | `functions/_rules.js` từ `_site/blog/_redirects` (build blog nếu thiếu) | |

`SITE` không đặt ⇒ build dừng: `SITE phải là một trong blog|work|about`.

## 2. Pages project

| Project | Custom domain | Build command | Output | Root dir |
|---------|---------------|---------------|--------|----------|
| blog (project hiện tại) | `blog.ngoclb.com` | `npm run build:blog && npm run verify:blog` | `_site/blog` | `/` |
| `ngoclb-work` (mới) | `work.ngoclb.com` | `npm run build:work && npm run verify:work` | `_site/work` | `/` |
| `ngoclb-about` (mới) | `about.ngoclb.com` | `npm run build:about && npm run verify:about` | `_site/about` | `/` |
| `ngoclb-legacy` | `ngoclb.com`, `www.ngoclb.com`, **`luongbaongoc.com`, `www.luongbaongoc.com`** | `node build.mjs` | `public` | `legacy-domain` |

Biến môi trường (Production; Preview giữ `SITE_INDEXING` trống): `NODE_VERSION=24`; blog `GA4_ID`, `SITE_INDEXING=true`;
work/about `GA4_ID` (cùng property), `SITE_INDEXING=true` sau khi check live đạt.

## 3. Build watch paths

Cloudflare: Settings → Builds → Build watch paths (include / exclude, glob). Chung cho blog/work/about — **include**: `*`;
**exclude** chung: `specs/*`, `.specify/*`, `.claude/*`, `legacy-domain/*`, `*.md` ở gốc (`README.md`, `CLAUDE.md`), `test/*`.

| Project | Exclude thêm |
|---------|--------------|
| blog | `content/about/*`, `src/sites/work/*`, `src/sites/about/*`, `assets/fonts/*` |
| work | `content/posts/*`, `content/terms/*`, `content/pages/*`, `content/about/*`, `src/sites/blog/*`, `src/sites/about/*`, `src/_data/popular.json`, `assets/fonts/*` |
| about | `content/posts/*`, `content/terms/*`, `content/pages/*`, `src/sites/blog/*`, `src/sites/work/*`, `src/_data/popular.json` |
| legacy | include: `legacy-domain/*`, `content/posts/*`, `content/projects/*`, `content/pages/*`, `content/terms/*`, `src/_data/legacyRedirects.js`, `lib/*`, `legacy/*`, `package*.json` |

Ghi chú: about đọc `content/projects` (link mốc kinh nghiệm → work) nên không loại. Đổi bài viết (`content/posts/*`) chỉ build
blog (+ legacy) — SC-008. Watch paths là "best effort" (Cloudflare tính theo file đổi trong push); sai sót chỉ làm build thừa,
không làm site sai.

## 4. Dữ liệu bên ngoài

| Thứ | Việc trước merge |
|-----|------------------|
| DNS `work`, `about` (zone `ngoclb.com`) | gắn custom domain trong project tương ứng (CNAME tự tạo) |
| `apps.ngoclb.com` (GitHub Pages) | DNS: CNAME `apps` → `lbngoc.github.io` (DNS only). GitHub: repo `lbngoc.github.io` → Settings → Pages → Custom domain `apps.ngoclb.com`, bật Enforce HTTPS. Kiểm `apps.ngoclb.com/ionic-pos-app/` 200. Làm **trước** bước dưới |
| Zone `luongbaongoc.com` | chuyển về Cloudflare (hiện trỏ GitHub Pages), gắn `luongbaongoc.com` + `www` vào `ngoclb-legacy`; duy trì tối thiểu tới khi hết hạn |
| giscus | `giscus.json` (trong PR) thêm origin `https://work.ngoclb.com` — có hiệu lực khi merge |
| GA4 | cùng property; không cần đổi |
| Search Console | thêm property `work.ngoclb.com`, `about.ngoclb.com`, nộp sitemap sau khi bật index |
