# Data Model — 001 Migrate Hugo → Eleventy

Site tĩnh: "dữ liệu" là file Markdown + front matter (YAML), file dữ liệu `src/_data/`, và các giá trị tính lúc build
(computed data). Schema front matter đầy đủ (kiểu, bắt buộc) ở [contracts/content-schema.md](contracts/content-schema.md).

## 1. Post (bài viết)

Nguồn: `content/posts/<name>.md` hoặc `content/posts/<name>/index.md` (+ tài nguyên cùng thư mục).

| Trường | Nguồn | Ghi chú / ràng buộc |
|--------|-------|---------------------|
| `title` | FM, bắt buộc | |
| `date` | FM, bắt buộc | Chuỗi ISO có/không offset; **giữ chuỗi gốc** để tính `YYYY/MM` |
| `lastmod` | FM, tuỳ chọn | `dateModified`; thiếu ⇒ `date` |
| `slug` | FM; migrate luôn ghi | Thiếu ⇒ `hugoUrlize(title)` |
| `draft` | FM, mặc định `false` | `true` ⇒ không xuất bản ở production |
| `description`, `summary` | FM, tuỳ chọn | Meta description: `description` → `summary` → 30 từ đầu |
| `images` | FM, mảng | Phần tử đầu = ảnh đại diện (xem §6) |
| `showFeaturedImage` | FM, mặc định `true` | `false` ⇒ ẩn ảnh trong bài, vẫn dùng làm OG |
| `categories`, `tags`, `series`, `authors` | FM, mảng chuỗi | Mỗi phần tử → Term |
| `aliases` (+ `alias` cũ) | FM, mảng path | Migrate gộp `alias` vào `aliases`; mỗi phần tử → RedirectRule 301 |
| `toc` | FM, mặc định `true` | |
| `math` | FM, mặc định `false` | Bật KaTeX build-time + CSS |
| `customCSS` | FM, tuỳ chọn | Danh sách file CSS riêng của bài (giữ tương thích bài ffmpeg) |
| `source` | FM, tuỳ chọn | URL bài gốc (bài dịch/trích) → hiển thị "Source" |
| `lang` | FM, mặc định `en` | `vi` cho bài tiếng Việt |
| **computed** `permalink` | | `/{YYYY}/{MM}/{slug}/`; `false` nếu nháp ở production |
| **computed** `readingTime` | | phút, 200 từ/phút, tối thiểu 1 |
| **computed** `toc` (HTML) | | h2–h3 có số; rỗng nếu < 400 từ hoặc `toc: false` |
| **computed** `bundleAssets` | | file không phải `.md` trong thư mục bài → copy tới `_site{permalink}` |

**Vòng đời**: `draft: true` (chỉ dev khi `DRAFTS=true`) → công khai (có trong collection `posts`, sitemap, RSS, trang
taxonomy). Không có trạng thái khác.

**Quan hệ**: Post n–n Term (theo từng taxonomy); Post n–1 Series (tuỳ chọn) — bài cùng series sắp theo `date`; Post
trước/sau theo `date` trong collection `posts`.

## 2. Project

Nguồn: `content/projects/<name>.md`.

| Trường | Ghi chú |
|--------|---------|
| `title`, `date` | bắt buộc |
| `slug` | migrate ghi slug cũ (vd. `itviecs-blog`, `dcorp-global-ltd.`) |
| `preview` | URL site thật, tuỳ chọn (rỗng ⇒ không hiện nút) |
| `images` | ảnh đầu = thumbnail portfolio + OG |
| `technologies` | mảng → Term taxonomy `technologies` |
| `aliases` | → RedirectRule |
| **computed** `permalink` | `/project/{slug}/` |

## 3. Page

`content/pages/about.md` (`/about/`, alias `/contact/`), trang tác giả lấy từ dữ liệu Author (§5), `404.njk`
(`/404.html`), `portfolio.njk` (`/portfolio/`), `index.njk` (`/` + phân trang `/page/{n}/`, 10 bài/trang).

## 4. Term (taxonomy)

| Trường | Ghi chú |
|--------|---------|
| `taxonomy` | `categories` \| `tags` \| `series` \| `technologies` \| `authors` |
| `name` | chuỗi hiển thị như trong front matter (giữ chữ hoa, vd. "Ionic Framework") |
| `slug` | `hugoUrlize(name)` — duy nhất trong taxonomy; trùng slug ⇒ gộp |
| `items` | Post (hoặc Project với `technologies`), mới nhất trước |
| `aliases` | từ `content/terms/<taxonomy>/<slug>.md` (vd. tag `devtools` alias `/tags/developer-tools/`) |

URL: `/{taxonomy}/` (danh sách term) và `/{taxonomy}/{slug}/`. Dựng bằng collection tính trong
`lib/collections/taxonomies.js` + pagination size 1.

## 5. Author

`src/_data/authorProfiles.js` (không đặt tên `authors` — trùng front matter `authors` của bài): map slug → `{ name, url, avatar?, bio? }`. `ngoclb` có hồ sơ đầy đủ (alias `/about-us/`); tác
giả nguồn (codementor, dev.to, luke-duncan…) chỉ có tên + link. Thiếu entry ⇒ dùng tên trong front matter.

## 6. Image (ảnh)

| Thuộc tính | Ghi chú |
|------------|---------|
| `original` | file gốc: `content/images/YYYY/MM/*`, `content/static/images/*`, hoặc file trong bundle |
| `legacyUrl` | `/images/...` hoặc `{postPermalink}{file}` — **luôn còn truy cập được (passthrough)** |
| `variants` | avif, webp, định dạng gốc × widths `[480, 800, 1200, auto]` tại `/img/<hash>-<w>.<fmt>` |
| `alt` | từ Markdown; rỗng ⇒ build cảnh báo (WCAG) |
| `width`/`height` | đọc từ file gốc |

Resolver ảnh đại diện (`images[0]`): `http(s)://` ⇒ giữ nguyên; có trong thư mục bundle ⇒ bundle; ngược lại ⇒
`content/images/<path>`; không thấy ⇒ build lỗi (edge case "thiếu file gốc").

## 7. RedirectRule

| Trường | Ghi chú |
|--------|---------|
| `from` | path, có thể `*` hoặc `:placeholder` |
| `to` | path nội bộ hoặc URL ngoài, có thể `:splat` |
| `status` | 301 (alias, danh sách cũ, feed con, 2 rule cũ nội bộ); rule affiliate cũ giữ nguyên văn (302) |
| `origin` | `legacy` \| `alias` \| `section` \| `feed` |

Ràng buộc: `to` nội bộ phải là trang có thật (không chain); không trùng `from`; static < 2.000, dynamic < 100. Rule cũ
không ghi status ⇒ mặc định 302 của Cloudflare Pages — hợp với link affiliate (không cache vĩnh viễn ở trình duyệt).

## 8. LegacyUrlInventory

`legacy/url-inventory.json` — sinh một lần bởi `scripts/build-inventory.mjs` từ `../src/public/sitemap.xml` + alias +
`_redirects` cũ + static files, commit vào repo (đóng băng). Mỗi mục: `{ path, kind: page|post|project|term|section|alias|legacy-redirect|static|image, expect: 200|301|302 }` — `section`
(trang danh sách cũ bị gộp, vd. `/post/`) có `expect: 301`. Là chuẩn cho `verify` (SC-001) và
`check-live`.

## 9. Site config (`src/_data/site.js`)

`{ url: "https://blog.ngoclb.com", title: "ngoclb", description, author, lang: "en", dateFormat, menu[], social{}, copyright, homepageImage, disqus: { shortname: "ngoclb", threadBaseUrl: "https://ngoclb.com" }, ga4Id: env.GA4_ID, indexing: env.SITE_INDEXING === "true", drafts: env.DRAFTS === "true" }`
— nguồn duy nhất cho menu, social, thông tin tác giả (Constitution III).
