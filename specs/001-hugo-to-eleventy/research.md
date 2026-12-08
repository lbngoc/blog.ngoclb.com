# Research — 001 Migrate Hugo → Eleventy

Ngày: 2026-12-08. Nguồn: khảo sát `../src/` (Hugo 0.84, commit 2025-10-24) + `npm view` phiên bản hiện hành.

## Phát hiện từ nguồn (ảnh hưởng thiết kế)

| # | Phát hiện | Hệ quả |
|---|-----------|--------|
| F1 | `:slug` của Hugo = `slug` front matter, **thiếu thì urlize(title)** — không phải tên file. Vd. `project/blog-itviec.md` → `/project/itviecs-blog/`, `kodo.md` → `/project/ko-do/`, title "DCorp Global Ltd." → `/project/dcorp-global-ltd./`, title có "33.0.1 is corrupted..." → slug giữ dấu chấm | Không suy URL từ tên file; ghi cứng slug cũ vào front matter khi migrate (R3) |
| F2 | Hugo gộp gạch nối: `slug: command-failed-node-pre-gyp-install---fallback-to-build` → URL `…install-fallback-to-build` | Hàm slug phải tái tạo đúng; URL cuối được đối chiếu với inventory |
| F3 | Ngày có offset (`+07:00`, `+00:00`) hoặc chỉ ngày (`"2019-03-05"`); năm/tháng trong URL theo **giờ ghi trong file**, không theo UTC | Lấy year/month từ chuỗi ngày gốc, không qua `Date` UTC (R3) |
| F4 | Shortcode trong **bài công khai** chỉ có: `codepen` (62 lần / 2 bài), `iframe` (7 VideoPress / 1 bài), `raw-html` (3 bài). `figure`, `math`, `highlight`, `css`, `youtube`, `vimeo_simple`, `twitter_simple`, `instagram_simple` **chỉ nằm trong 6 bài nháp demo** | Vẫn hỗ trợ đủ (FR-007) nhưng bản nhẹ, không thêm JS bên thứ ba cho nhóm chỉ-nháp (R5) |
| F5 | 7 file front matter TOML (`+++`), còn lại YAML | Migrate chuyển TOML → YAML (R2) |
| F6 | `images` front matter: path tương đối `/images/` (vd. `2016/09/902-css.jpg`) hoặc tương đối thư mục bundle (`ffmpeg-video-resolutions.png`); `showFeaturedImage: false` ở 3 bài | Resolver ảnh đại diện 2 nhánh (data-model) |
| F7 | Disqus dùng template nội bộ Hugo: không có `disqus_identifier`, thread khoá theo **URL `https://ngoclb.com/<path>/`** | R9 |
| F8 | TOC Hugo: chỉ hiện khi `WordCount > 400`, `params.toc` bật và bài không đặt `toc: false`; heading 2–3, có số | Giữ đúng điều kiện (R7) |
| F9 | Hugo sinh RSS cho mọi list (`/index.xml`, `/post/index.xml`, `/tags/<t>/index.xml`…) và trang alias meta-refresh (`/posts/`, `/contact/`…) | Feed chính giữ `/index.xml`; feed con 301 về đó; alias thành 301 thật (R10) |
| F10 | `content/post/.obsidian/` và `.DS_Store` lẫn trong content | Bỏ khi migrate |
| F11 | Sitemap cũ: 166 URL; 12 trang `authors` (gồm tác giả nguồn: codementor, dev.to, luke-duncan…); slug taxonomy giữ `_` và `.` (`query_posts`, `dev.to`) | Slug taxonomy theo urlize Hugo, kiểm bằng inventory |
| F12 | Static gốc ngoài `static/`: favicon set + `manifest.json` nằm ở `themes/hugo-theme-chunky-poster/static/` | Migrate copy cả hai nguồn |
| F13 | 1 file có link tuyệt đối `ngoclb.com/…` | Rewrite lúc build (R11) |

## Quyết định

### R1 — Phiên bản & công cụ

- **Decision**: Eleventy `3.1.x` (ESM, `eleventy.config.js`), Nunjucks layout; `@11ty/eleventy-img` 7.x (Image
  Transform plugin); `@11ty/eleventy-plugin-rss` 3.x; `@11ty/eleventy-plugin-syntaxhighlight` 5.x (Prism lúc build);
  `markdown-it-anchor` 10.x; Tailwind CSS 4.3 qua `@tailwindcss/cli` + `@tailwindcss/typography`; Alpine.js 3.17 tự
  host; `katex` 0.19 (render lúc build, chỉ trang `math: true`); `smol-toml` (chỉ script migrate). Node 24.
- **Rationale**: Bản ổn định mới nhất, plugin chính thức (Constitution V). Prism build-time ⇒ 0 JS highlight phía client.
  Tailwind v4 CSS-first không cần PostCSS pipeline trong 11ty.
- **Alternatives**: Shiki (đẹp hơn nhưng thêm dependency, plugin không chính thức); Tailwind qua PostCSS trong 11ty (thêm
  bước, chậm watch); KaTeX client như Hugo (thêm ~300KB JS cho 1 bài nháp).

### R2 — Chiến lược migrate nội dung

- **Decision**: Script một lần, chạy lại được `scripts/migrate-hugo.mjs` đọc `../src/` (chỉ đọc) và **ghi nội dung vào
  repo** (`content/`), sau đó commit — site mới không phụ thuộc `../src` lúc build. Script: copy bài/bundle/project/page,
  ảnh `content/images` + `static/` + static của theme; chuyển TOML → YAML; chuẩn hoá front matter (R3); bỏ `.obsidian`,
  `.DS_Store`; **giữ nguyên cú pháp shortcode Hugo** trong thân bài; in báo cáo và fail nếu URL tính ra không khớp
  inventory.
- **Rationale**: Nguồn chỉ đọc (FR-029); nội dung sống trong repo mới; chạy lại được trong giai đoạn phát triển nếu nguồn
  có bài mới.
- **Alternatives**: Build đọc trực tiếp `../src` (gắn chặt repo cũ, Cloudflare build không có `../src`); convert
  shortcode sang Nunjucks (xung đột `{{ }}` trong code block của blog kỹ thuật).

### R3 — URL & permalink

- **Decision**: Migrate ghi `slug` **đã chốt** (lấy từ URL thật trong inventory) vào front matter mọi bài/project ⇒
  sửa title sau này không đổi URL. Permalink tính từ `date` **chuỗi gốc** (`YYYY-MM` lấy theo regex, không đổi múi giờ)
  + `slug`: bài `/{YYYY}/{MM}/{slug}/`, project `/project/{slug}/`. Bài mới không có `slug` ⇒ `hugoUrlize(title)`. Hàm
  `hugoUrlize` mô phỏng Hugo: lowercase, khoảng trắng → `-`, bỏ ký tự ngoài `[a-z0-9._~-]` và chữ Unicode, gộp `-` liên
  tiếp; có unit test với toàn bộ slug trong inventory.
- **Rationale**: Inventory là sự thật (F1–F3); khoá slug tránh lệch do khác biệt nhỏ của hàm urlize.
- **Alternatives**: Ghi `permalink` đầy đủ vào từng file (trùng lặp ngày, dễ sai khi sửa ngày).

### R4 — Shortcode: plugin markdown-it đọc cú pháp Hugo

- **Decision**: Bài Markdown **không qua Nunjucks** (`markdownTemplateEngine: false`). Một plugin markdown-it
  (`lib/markdown/hugo-shortcodes.js`) nhận dạng `{{< name args >}}` / `{{% … %}}`, dạng cặp `{{< name >}}…{{< /name >}}`,
  dạng `name.inline`, và escape `{{</* … */>}}` → in nguyên văn. Mỗi shortcode là một hàm render trong
  `lib/shortcodes/<name>.js`, đăng ký qua registry; shortcode không biết ⇒ build lỗi (FR-023, SC-003).
- **Rationale**: Không đụng `{{ }}` trong code block; bài cũ và bài mới viết cùng một cú pháp (Constitution V); không
  shortcode thô nào lọt ra trang.
- **Alternatives**: Convert sang `{% %}` Nunjucks (xung đột code mẫu Vue/Jinja/Hugo trong bài, phải escape thủ công);
  regex thay thế trên HTML output (dễ vỡ, không phân biệt code block).

### R5 — Nội dung nhúng (hiệu năng, FR-008)

| Shortcode | Render | JS |
|-----------|--------|----|
| `codepen id user height tab theme` | `<iframe loading="lazy">` trỏ `codepen.io/{user}/embed/{id}?default-tab=…&theme-id=…` + link dự phòng "See the Pen" | 0 (lazy native) |
| `iframe src width height` | `<iframe loading="lazy">` trong wrapper tỉ lệ, `title` bắt buộc (a11y) | 0 |
| `raw-html` | Nội dung giữ nguyên | 0 |
| `figure src alt caption link` | `<figure>` + `<img>` (qua image transform) + `<figcaption>` | 0 |
| `youtube id`, `vimeo_simple id` | Facade: ảnh thumbnail + nút play; bấm mới chèn iframe (`youtube-nocookie`) | Alpine nhỏ |
| `twitter_simple id`, `instagram_simple id` | Thẻ trích dẫn tĩnh + link tới bài gốc (không tải widget) | 0 |
| `highlight lang "opts"` | Prism lúc build, hỗ trợ `linenos`/`hl_lines` cơ bản | 0 |
| `math` / `math.inline`, `$$…$$` khi `math: true` | KaTeX `renderToString` lúc build + CSS KaTeX chỉ trên trang đó | 0 |
| `css` / `css.inline` | Gom `<style>` của bài vào `<head>` trang đó | 0 |

- **Rationale**: 62 CodePen iframe tải đồng thời phá LCP/INP; iframe lazy native đủ, không cần `ei.js`. Nhóm chỉ dùng ở
  bài nháp (F4) làm bản tĩnh nhẹ.
- **Alternatives**: Giữ `codepen.io/assets/embed/ei.js` (tải toàn bộ pen khi vào trang); widget Twitter/Instagram thật
  (nặng, theo dõi người dùng).

### R6 — Ảnh

- **Decision**: `eleventyImageTransformPlugin` xử lý mọi `<img>` trong HTML output: định dạng `avif, webp, auto`, widths
  `[480, 800, 1200, auto]`, `sizes` mặc định theo cột đọc, tự thêm `width`/`height`, `loading="lazy" decoding="async"`;
  ảnh LCP (ảnh đại diện trang bài, ảnh đầu card trang chủ) đánh `eleventy:loading="eager"` + `fetchpriority="high"`.
  Output vào `_site/img/` (hash). **Mọi ảnh đều qua eleventy-img** (Constitution II): GIF động giữ chuyển động
  (`sharpOptions: {animated: true}`, xuất webp động + gif gốc); SVG qua `svgShortCircuit: true` (giữ vector, vẫn có
  `width`/`height`); ảnh ngoài `http(s)` được tải về và xử lý (cache `duration: "1w"`), tải lỗi ⇒ cảnh báo và giữ URL gốc. Cache
  `.cache/eleventy-img` giữa các build local. **Ảnh gốc giữ nguyên path cũ** bằng passthrough copy: `content/images/**` →
  `/images/**`, `static/**` → `/`, tài nguyên bundle → thư mục permalink của bài (hook `eleventy.after`).
- **Rationale**: FR-018/019; URL ảnh cũ trả 200 không cần redirect (giải quyết điểm còn để plan quyết định). Ước tính
  ~260 ảnh × 3 định dạng × ≤4 cỡ ≈ 3.100 file + ~270 ảnh gốc + ~300 trang < 20.000 file/deploy của Cloudflare Pages.
- **Alternatives**: Redirect URL ảnh cũ → ảnh tối ưu (hash đổi mỗi lần build, phải sinh hàng trăm rule `_redirects`);
  Cloudflare Images (trả phí, ngoài stack).

### R7 — TOC, tiến độ đọc, dark mode

- **Decision**: `markdown-it-anchor` gán id ổn định (slug heading); filter `toc` dựng danh sách lồng nhau h2–h3 có số từ
  HTML bài; hiện khi số từ > 400 và `toc !== false` (F8). Mobile: TOC thu gọn `<details>` đầu bài; desktop ≥1024px: cột
  sticky bên phải, Alpine + IntersectionObserver đánh dấu mục đang đọc. Thanh tiến độ: 1 component Alpine dùng
  `scroll` passive + `requestAnimationFrame`. Dark mode: Tailwind `@custom-variant dark` theo class `.dark` trên `<html>`;
  script inline ≤ 500 byte trong `<head>` đọc `localStorage.theme` hoặc `prefers-color-scheme` trước khi paint (chống
  nháy); nút đổi 3 trạng thái (system/light/dark). Prism có theme sáng/tối qua CSS variables.
- **Rationale**: FR-011–013; không JS ⇒ `<details>` TOC vẫn dùng được (edge case tắt JS).

### R8 — Cờ lập chỉ mục, hai giai đoạn ra mắt, redirect domain cũ (FR-020, FR-021, FR-030)

- **Decision (cờ)**: Biến môi trường `SITE_INDEXING` (`true` mới cho lập chỉ mục; **mặc định tắt**). Tắt ⇒ mọi trang có
  `<meta name="robots" content="noindex, nofollow">`, `_headers` thêm `X-Robots-Tag: noindex` cho `/*`, `robots.txt`
  `Allow: /` nhưng không có dòng `Sitemap`. Bật ⇒ bỏ noindex, thêm `Sitemap`. Deploy preview của Cloudflare Pages vốn đã
  gửi `X-Robots-Tag: noindex`.
- **Decision (domain cũ)**: Pages project thứ hai **`ngoclb-legacy`** (root `legacy-domain/` trong repo này) gắn custom
  domain `ngoclb.com` + `www.ngoclb.com`, chỉ gồm một Pages Function `functions/[[path]].js`: (1) path khớp một trong 17
  rule cũ có đích **ngoài** ⇒ 302 thẳng tới đối tác (thay `:splat`, giữ query); (2) mọi path khác ⇒ 301 tới
  `https://blog.ngoclb.com` + path + query. Bảng rule sinh lúc build (`legacy-domain/build.mjs`) từ
  `src/_data/legacyRedirects.js` — **một nguồn** với `_redirects` của blog. Gắn domain này (thay hosting cũ) cùng lúc với
  `SITE_INDEXING=true`.
- **Rationale**: Mọi URL cũ, kể cả affiliate, chỉ **một bước** (Constitution IV: không chuỗi redirect). Nằm trong ràng buộc
  "redirect bằng `_redirects`/`_headers` hoặc Pages Functions" của constitution. Function chỉ chạy cho traffic domain cũ
  (giảm dần sau khi đổi địa chỉ), không chạm site blog. Có unit test.
- **Alternatives**: Single Redirect Rule toàn zone (affiliate thành 2 bước; gói Free giới hạn 10 rule nên không chứa nổi
  17 rule riêng); Bulk Redirects (giữ suffix path nhưng không chèn `:splat` vào query `?u=https://:splat` của Envato);
  Worker độc lập (ngoài ràng buộc constitution); `robots.txt Disallow: /` cho chạy thử (Google không đọc được noindex).

### R9 — Disqus

- **Decision**: Nhúng Disqus thủ công (không SDK), `shortname: ngoclb`, tải khi khu bình luận vào viewport hoặc bấm "Show
  comments". `this.page.url = site.disqus.threadBaseUrl + page.url`, **không set `identifier`** (khớp F7);
  `threadBaseUrl` mặc định `https://ngoclb.com` ⇒ thread cũ hiện ngay, không cần migrate. Chủ site thêm `blog.ngoclb.com`
  vào Trusted Domains của Disqus. Nếu sau này chạy Domain Migration của Disqus, đổi `threadBaseUrl` sang
  `https://blog.ngoclb.com` (một dòng trong `_data/site.js`).
- **Rationale**: SC-008 đạt mà không phụ thuộc bước thủ công dễ sai; bài mới cũng khoá thread theo cùng quy ước.
  Thay thế giả định "URL mapper" trong spec bằng cách đơn giản hơn.
- **Alternatives**: Domain Migrator ngay khi cutover (thread trong giai đoạn chạy thử bị tách đôi); giscus (đổi hệ bình
  luận, mất bình luận cũ).

### R10 — Redirect & feed

- **Decision**: `_redirects` sinh từ template `src/_redirects.njk`, gồm theo thứ tự: (1) 17 rule cũ từ
  `src/_data/legacyRedirects.js` (copy nguyên văn, giữ `:splat`; riêng 2 rule nội bộ `/sitemap_index.xml`,
  `/categories/devtools` ghi rõ `301`, affiliate giữ mặc định 302); (2) alias front matter (bài, project, page, term) →
  trang chuẩn, 301; (3) danh sách cũ: `/post/`, `/posts/`, `/articles/`, `/blog/`, `/showcase/`, `/docs/`, `/projects/`,
  `/showcases/` → `/` hoặc `/portfolio/`; (4) feed con `/:section/index.xml`, `/:tax/:term/index.xml` → `/index.xml`
  (placeholder, dynamic rule). Feed chính giữ đúng path `/index.xml` (RSS 2.0), sitemap `/sitemap.xml`. Build kiểm số rule
  (< 2.000 static, < 100 dynamic). Không rule nào trỏ tới URL lại bị redirect (kiểm chain). Term có URL trùng `from` của rule cũ (vd.
  `/categories/devtools/`) **không sinh trang** — rule cũ thắng. `/post/` có trong sitemap cũ nhưng là trang danh sách
  gộp ⇒ inventory ghi `kind: section, expect: 301` (FR-003 cho phép). Trang `/{tax}/` của đủ 5 taxonomy luôn được sinh,
  kể cả rỗng (`/series/` có trong sitemap cũ dù không còn bài công khai nào thuộc series).
- **Rationale**: FR-004/021/026; giữ path feed cũ ⇒ trình đọc RSS không cần redirect.

### R11 — SEO

- **Decision**: Partial `seo.njk` một nguồn: title (`{page} · ngoclb`), description (`description` → `summary` → 30 từ
  đầu), canonical `https://blog.ngoclb.com{page.url}`, OG/Twitter (ảnh đại diện qua eleventy-img 1200px JPEG/WebP; mặc
  định `homepage-image.jpg`), `og:locale` theo `lang`, JSON-LD: `WebSite` (home), `BlogPosting` + `BreadcrumbList`
  (bài), `CreativeWork` + `BreadcrumbList` (project), `CollectionPage` (list). Link tuyệt đối `https?://(www\.)?ngoclb.com/`
  trong nội dung → `/` tương đối qua markdown-it link rule (F13). `dateModified` = `lastmod` front matter, thiếu ⇒ `date`.
- **Rationale**: FR-024–027, Constitution IV.

### R12 — Analytics (FR-028)

- **Decision**: `GA4_ID` env; có giá trị khớp `^G-[A-Z0-9]+$` ⇒ chèn `gtag.js` `async` + cấu hình ở cuối `<head>`; không
  có ⇒ không chèn gì. Sai định dạng ⇒ build cảnh báo và không chèn.

### R13 — Build, deploy, kiểm tra

- **Decision**: Cloudflare Pages **Git integration** (nhánh `main` = production, PR = preview), build command
  `npm run build`, output `_site`, env `NODE_VERSION=24`, `GA4_ID`, `SITE_INDEXING`. `npm run build` = `eleventy` +
  `tailwindcss --minify` + `npm run verify`. `verify` (script Node, fail ⇒ build fail ⇒ không deploy — FR-023):
  1. **inventory**: mọi URL trong `legacy/url-inventory.json` có file trong `_site` hoặc khớp rule `_redirects` trỏ tới
     file có thật;
  2. **links**: mọi `href`/`src` nội bộ trong HTML trỏ tới file có thật (hoặc redirect hợp lệ);
  3. **content**: không còn `{{<`/`{{%` trong HTML ngoài `<code>`; số bài công khai = 30 (từ inventory), project = 25;
  4. **redirects**: giới hạn rule, không chain, không loop;
  5. **budget**: tổng file `_site` < 20.000, mỗi file < 25 MiB.
  Unit test (`node --test`): `hugoUrlize`, permalink từ ngày, parser shortcode, sinh `_redirects`. Kiểm sau cutover:
  `scripts/check-live.mjs --origin https://ngoclb.com` (đi qua inventory, xác nhận 301 một bước tới `blog.ngoclb.com`).
- **Rationale**: Không cần CI riêng — build của Pages chính là cổng chặn; vẫn chạy được local.
- **Alternatives**: GitHub Actions + `wrangler pages deploy` (cache `.cache` ảnh tốt hơn, nhưng thêm secret/token; để mở
  nếu thời gian build ảnh > 5 phút).

### R14 — Ngôn ngữ bài

- **Decision**: Front matter `lang` (`en` mặc định ở `_data`/directory data); migrate tự đặt `lang: vi` cho bài có mật độ
  ký tự có dấu tiếng Việt cao (dự kiến 2 bài: `cac-cong-cu-…`, `huong-dan-viet-…`), in ra để duyệt tay.

### R15 — Bài nháp

- **Decision**: Migrate cả 6 bài nháp (giữ `draft: true`) để giữ nội dung và làm fixture kiểm shortcode; build production
  loại bài `draft: true` khỏi mọi collection/output (`eleventyExcludeFromCollections` + `permalink: false`); chế độ dev
  `npm start` hiện bài nháp khi `DRAFTS=true`.
- **Rationale**: Các shortcode chỉ-nháp có trang để kiểm thử thật (F4).
