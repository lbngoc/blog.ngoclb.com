# Quickstart — kiểm 003 multi-site-split

Điều kiện: Node ≥ 24, `npm ci`. Chạy từ gốc repo (worktree `blog-wt-feat-003-multi-site-split`).

## 1. Build + verify cả 3 site (US3)

```sh
npm test
npm run build            # build:blog, build:work, build:about rồi verify:* (kiểm chéo đầy đủ)
SITE= npx eleventy       # phải thoát ≠ 0: "SITE phải là một trong blog|work|about"
```

Mong đợi: 3 thư mục `_site/blog`, `_site/work`, `_site/about`; verify mỗi site in đủ nhóm ✓, gồm "cross-site ✓". Chỉ
`_site/blog/index.xml` tồn tại. `grep -ril freelancer _site` và `grep -rl luongbaongoc.com _site` không ra gì (SC-004).

## 2. Work (US1)

```sh
npx wrangler pages dev _site/work --port 8790
```

- `/` đủ 25 project, lọc technology chạy; bấm card ⇒ hộp thoại, địa chỉ `/<slug>/`; Esc ⇒ `/`.
- `/cheddrsuite-wordpress-theme/` 200, canonical `https://work.ngoclb.com/cheddrsuite-wordpress-theme/`.
- `/technologies/` và `/technologies/wordpress/` 200.
- Trang project có bình luận cũ (vd project đã có thread trong Discussions): giscus hiện đúng thread — trên localhost cần
  `originsRegex` localhost (đã có trong `giscus.json`).

## 3. Redirect blog (US1, US2)

```sh
npx wrangler pages dev _site/blog --port 8788
node scripts/check-live.mjs --site blog --origin http://localhost:8788
```

Mỗi URL trong url-contract §4 trả 301 **một bước** tới đích tuyệt đối (giữ query), vd
`curl -sI 'http://localhost:8788/project/auto-rater/?x=1'` → `Location: https://work.ngoclb.com/auto-rater/?x=1`.
`/about/`, `/contact` → `https://about.ngoclb.com/`.

## 4. About (US2)

```sh
npx wrangler pages dev _site/about --port 8791
```

- `/` có đủ khối `intro`, `now`, `skills`, `experience`, `uses`, `contact`; JSON-LD có `ProfilePage` + `Person`
  (Rich Results Test / validator.schema.org với HTML dán vào).
- `/cv.pdf` tải được, mở được, nội dung khớp trang.

## 5. Domain cũ + luongbaongoc.com (US3)

```sh
npm run build:blog && npm run legacy:check   # bảng rule đã commit khớp bản build blog
cd legacy-domain && npx wrangler pages dev public --port 8789 --inspector-port 9230
node ../scripts/check-live.mjs --site legacy --origin http://localhost:8789
```

- `/project/auto-rater/` → `https://work.ngoclb.com/auto-rater/`; `/contact` → `https://about.ngoclb.com/`;
  `/2019/02/<slug>/` → `https://blog.ngoclb.com/2019/02/<slug>/`; `/vultr-vps` → 302 đối tác. Không URL nào trỏ về
  `blog.ngoclb.com/project/…` hay `/about/`.
- Nhánh host `luongbaongoc.com` (unit test `test/legacy-domain.test.js`): `/` → `https://about.ngoclb.com/`;
  `/CV_NgocLB_202104.pdf` → `https://about.ngoclb.com/cv.pdf`; `/ionic-pos-app/docs/?a=1` →
  `https://apps.ngoclb.com/ionic-pos-app/docs/?a=1`; `/ionic-pos-app` → `https://apps.ngoclb.com/ionic-pos-app/`.

## 6. Giao diện chung, Recent work, theme (US4, US5, US6)

- Mỗi site: menu Blog/Work/About tuyệt đối, mục hiện tại có `aria-current`; footer có tagline; title `… · ngoclb`.
- Blog `/` và `/tags/<x>/`: sidebar có "Recent work" 3 mục ↗; trang bài không có.
- Theme: trên môi trường thật (cùng domain gốc) chọn dark ở blog ⇒ mở work/about dark ngay, không nháy. Cục bộ: kiểm cookie
  `theme` được ghi (DevTools), và di trú: đặt `localStorage.theme="dark"`, xoá cookie, tải lại ⇒ cookie có, key cũ mất.
- Kiểm mobile + desktop × light + dark cho 3 site; Lighthouse mobile trang chủ mỗi site (CWV xanh, a11y không lỗi nghiêm
  trọng) — SC-006.

## 7. Ra mắt (FR-005a)

Trước merge: đổi GitHub Pages sang `apps.ngoclb.com` và kiểm `https://apps.ngoclb.com/ionic-pos-app/` 200 (deploy-contract §4); tạo `ngoclb-work`, `ngoclb-about` (deploy-contract §2), gắn domain, đặt biến môi trường, watch paths (§3), chuyển
zone `luongbaongoc.com` và gắn vào `ngoclb-legacy`, đổi build command/output của project blog. Kiểm preview `*.pages.dev` của
nhánh cho 3 project.

Merge → chờ 4 build xong →

```sh
node scripts/check-live.mjs --site blog   --origin https://blog.ngoclb.com
node scripts/check-live.mjs --site work   --origin https://work.ngoclb.com
node scripts/check-live.mjs --site about  --origin https://about.ngoclb.com
node scripts/check-live.mjs --site legacy --origin https://ngoclb.com
node scripts/check-live.mjs --site cv     --origin https://luongbaongoc.com
```

Đạt trong 30 phút (SC-007a) ⇒ bật `SITE_INDEXING=true` cho work/about, redeploy, nộp sitemap Search Console. Ghi kết quả vào
spec ("Đóng spec").
