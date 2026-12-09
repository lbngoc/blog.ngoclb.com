# Feature Specification: Migrate blog Hugo sang blog.ngoclb.com (11ty)

**Feature Branch**: `feat/001-hugo-to-eleventy`

**Created**: 2026-12-08

**Status**: Implemented (đóng 2026-12-09, xem "Đóng spec" cuối file)

**Input**: User description: "Migrate toàn bộ blog Hugo hiện tại (../src/ — repo lbngoc/ngoclb.com, live ngoclb.com, theme
hugo-theme-chunky-poster) sang Eleventy (11ty) tại repo blog/ này, chạy trên subdomain blog.ngoclb.com với path giữ
nguyên (ngoclb.com/xxx/yyy → blog.ngoclb.com/xxx/yyy, permalink bài /:year/:month/:slug/, project /project/:slug). Phạm
vi: (1) Nội dung: ~36 bài trong content/post (file .md và page bundle thư mục), 26 project trong content/project
(portfolio), trang about, taxonomies categories/tags/series/technologies/authors; ảnh content/images (~21MB, theo năm) +
static/images; shortcode Hugo cần chuyển tương đương (codepen ~62 lần, iframe, raw-html, figure, math, highlight, css,
youtube, vimeo_simple, twitter_simple), mục lục TOC, prism highlight, comment Disqus (shortname ngoclb), Google
Analytics. (2) Giao diện làm lại: TailwindCSS + Alpine.js, mobile-first, dark mode, tối ưu đọc bài (TOC, reading
progress), trang chủ/list/tag/portfolio. (3) Ảnh: @11ty/eleventy-img (AVIF/WebP, responsive), xuất thẳng vào output build
để upload lên Cloudflare Pages. (4) Deploy Cloudflare Pages: chuyển các rule static/_redirects hiện có (affiliate
/vultr-vps, /namesilo/*, /envato/*…), sitemap, RSS; redirect 301 từ ngoclb.com/* sang blog.ngoclb.com/* (giữ path). (5)
SEO: canonical blog.ngoclb.com, OG, structured data BlogPosting, không mất bài/không 404 link cũ. Nguồn Hugo chỉ đọc,
không sửa."

## Bối cảnh nguồn (khảo sát `../src/` ngày 2026-12-08)

| Hạng mục | Hiện trạng |
|----------|-----------|
| Bài viết | 36 mục trong `content/post` (file `.md` lẫn thư mục page bundle); **6 bài `draft`** (placeholder-text, rich-content, markdown-syntax, image-gallery, math-typesetting, emoji-support — nội dung demo của theme) ⇒ **31 bài công khai** |
| Slug | Nhiều bài có `slug` khác tên file/thư mục (vd. thư mục `node-gyp-rebuild-error-on-mac-m1` ↔ slug `command-failed-node-pre-gyp-install---fallback-to-build`) — URL lấy theo `slug` |
| Project | 26 file trong `content/project` (25 project + trang danh sách), front matter `preview`, `images`, `technologies` |
| Trang khác | `about` (alias `/contact`), trang tác giả `authors/ngoclb` (alias `about-us`), mục lục `/portfolio` |
| Alias cũ | Bài/project có `aliases` (vd. `/flexbox-cheat-sheet-luke-duncan`, `/migrate-from-jekyl`, `/tilray-ca-landing-page`); danh sách bài có alias `/posts`, `/articles`, `/blog`, `/showcase`, `/docs`; tag `devtools` alias `/tags/developer-tools` |
| Taxonomy | categories, tags, series, technologies, authors |
| URL công khai | `public/sitemap.xml` liệt kê **166 URL** (28 bài; 2 bài mới hơn sitemap được thêm từ content, 25 project, 58 trang tag, 28 technologies, 12 authors, 10 categories, series, portfolio, about…) |
| Shortcode | codepen 62, iframe 7, raw-html 3, figure 3, math 2, highlight 2, css 2, youtube 1, vimeo_simple 1, twitter_simple 1, instagram_simple 1 |
| Ảnh | `content/images` ~21MB theo `YYYY/MM/`, `static/images` ~336KB, ảnh đi kèm page bundle |
| File tĩnh | `_redirects` (17 rule: affiliate, `/namesilo/*`, `/codecanyon/*`, `/themeforest/*`, `/envato/*`…), `ads.txt`, favicon/manifest |
| Dịch vụ | Disqus shortname `ngoclb`; Google Analytics `UA-109033808-1` (Universal Analytics — Google đã ngừng thu dữ liệu từ 07/2023) |

## Clarifications

### Session 2026-12-08

- Q: Site mới nên đo lưu lượng truy cập bằng công cụ nào? → A: GA4; measurement ID `G-…` đặt trong biến môi trường,
  chỉ chèn script khi biến được khai báo.
- Q: Nhãn giao diện cố định nên viết bằng ngôn ngữ nào? → A: Tiếng Anh toàn site (như bản cũ); nội dung bài giữ ngôn ngữ
  gốc.
- Q: Trước khi bật redirect từ `ngoclb.com`, `blog.ngoclb.com` có chạy song song để kiểm tra không? → A: Có — chạy song
  song với chặn lập chỉ mục; kiểm tra đạt rồi bật redirect và mở lập chỉ mục trong cùng một lần chuyển.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Link cũ vẫn tới đúng bài (Priority: P1)

Người đọc bấm một link cũ (từ Google, Stack Overflow, bookmark, bài khác) dạng `ngoclb.com/2022/07/fish-shell-abbr/`
và được đưa tới đúng bài tại `blog.ngoclb.com/2022/07/fish-shell-abbr/`, nội dung đầy đủ như trước.

**Why this priority**: Toàn bộ lưu lượng tìm kiếm và backlink hiện có phụ thuộc vào việc không gãy link; mất bài hay 404 là
lỗi chặn release theo constitution (Nguyên tắc I).

**Independent Test**: Lấy toàn bộ URL trong sitemap cũ + mọi alias + mọi rule `_redirects`; gọi từng URL trên domain cũ
và domain mới, kiểm mã trả về và trang đích.

**Acceptance Scenarios**:

1. **Given** một URL bài bất kỳ trong sitemap cũ, **When** truy cập trên `ngoclb.com`, **Then** nhận 301 (một bước) tới
   cùng path trên `blog.ngoclb.com`, và trang đích trả 200 với đúng tiêu đề, nội dung, ảnh.
2. **Given** một alias cũ (vd. `/flexbox-cheat-sheet-luke-duncan`, `/contact`, `/posts`), **When** truy cập trên domain
   mới, **Then** được chuyển 301 tới trang đích chuẩn tương ứng.
3. **Given** một trang taxonomy cũ (vd. `/tags/typescript/`, `/technologies/ionic-framework/`, `/series/`),
   **When** truy cập, **Then** trả 200 với danh sách mục tương ứng, hoặc 301 tới trang thay thế gần nhất — không 404.
4. **Given** link affiliate cũ (vd. `ngoclb.com/vultr-vps`, `ngoclb.com/namesilo/domain/search`), **When** truy cập,
   **Then** người đọc tới đúng trang đích của đối tác, phần `:splat` được giữ nguyên.
5. **Given** URL không tồn tại, **When** truy cập, **Then** hiển thị trang 404 thân thiện (tìm bài, về trang chủ) với
   mã 404.

---

### User Story 2 - Đọc bài thoải mái trên điện thoại (Priority: P1)

Người đọc mở một bài kỹ thuật trên điện thoại: chữ dễ đọc, code được tô màu và cuộn ngang được, có mục lục để nhảy tới
phần cần xem, thanh tiến độ đọc, ảnh tải nhanh và sắc nét; có thể chuyển sáng/tối.

**Why this priority**: Đây là giá trị cốt lõi của blog; bản migrate phải hiển thị đúng mọi loại nội dung cũ (codepen,
video, công thức toán, tweet…) chứ không chỉ chữ.

**Independent Test**: Mở mỗi bài công khai trên viewport mobile và desktop, chế độ sáng và tối; đối chiếu với bản live
cũ rằng không mất khối nội dung nào.

**Acceptance Scenarios**:

1. **Given** bài có heading cấp 2–3, **When** mở bài, **Then** có mục lục (đánh số, cấp 2–3) bấm được để nhảy tới từng
   phần; trên mobile mục lục không che nội dung.
2. **Given** bài có khối code, **When** xem, **Then** code được tô màu theo ngôn ngữ, cuộn ngang trong khối, không làm
   tràn trang.
3. **Given** bài có nội dung nhúng (CodePen, iframe, YouTube, Vimeo, tweet, Instagram, HTML thô, CSS riêng, công thức
   toán, figure có chú thích), **When** xem, **Then** mỗi khối hiển thị tương đương bản cũ.
4. **Given** người đọc cuộn bài, **When** cuộn, **Then** thanh tiến độ đọc phản ánh vị trí hiện tại.
5. **Given** hệ điều hành đang ở chế độ tối, **When** lần đầu mở site, **Then** site hiển thị giao diện tối; người đọc
   chuyển được sáng/tối và lựa chọn được nhớ cho lần sau, không nháy màu khi tải trang.
6. **Given** bài có bình luận cũ trên Disqus, **When** cuộn tới cuối bài, **Then** thấy khu bình luận với các bình luận
   cũ còn nguyên.

---

### User Story 3 - Khám phá bài và portfolio (Priority: P2)

Người đọc vào trang chủ để xem bài mới nhất, lọc theo tag/category/series, và xem portfolio các project đã làm (ảnh,
công nghệ, link preview).

**Why this priority**: Giữ người đọc ở lại site và giới thiệu năng lực tác giả; quan trọng nhưng xếp sau việc giữ link và
đọc bài.

**Independent Test**: Duyệt trang chủ → trang tag → bài; trang portfolio → project → trang technology; mọi link nội bộ
trả 200.

**Acceptance Scenarios**:

1. **Given** trang chủ, **When** mở, **Then** thấy danh sách bài công khai mới nhất (ảnh đại diện, tiêu đề, ngày, tóm
   tắt, tag) có phân trang hoặc tải thêm.
2. **Given** trang một tag/category/series/technology/author, **When** mở, **Then** thấy đủ mọi mục gắn nhãn đó, sắp
   theo ngày mới nhất.
3. **Given** trang portfolio, **When** mở, **Then** thấy đủ 25 project với ảnh, tên, công nghệ; mở được trang chi tiết
   từng project tại `/project/<slug>/`.
4. **Given** bài thuộc một series, **When** xem bài, **Then** thấy các bài khác cùng series.

---

### User Story 4 - Máy tìm kiếm chuyển uy tín sang domain mới (Priority: P2)

Công cụ tìm kiếm và mạng xã hội nhận diện `blog.ngoclb.com` là địa chỉ chuẩn của mọi bài, có đủ dữ liệu để hiển thị kết
quả giàu thông tin và thẻ chia sẻ đẹp.

**Why this priority**: Không có tín hiệu chuẩn, việc đổi domain sẽ làm rơi thứ hạng tìm kiếm.

**Independent Test**: Kiểm mọi trang bằng công cụ kiểm tra dữ liệu có cấu trúc và trình xem thẻ chia sẻ; đối chiếu
sitemap với danh sách trang thực tế.

**Acceptance Scenarios**:

1. **Given** bất kỳ trang nào, **When** đọc mã trang, **Then** có title, description, canonical tuyệt đối trên
   `blog.ngoclb.com`, thẻ Open Graph/Twitter (ảnh chia sẻ nếu có).
2. **Given** trang bài, **When** kiểm dữ liệu có cấu trúc, **Then** có `BlogPosting` hợp lệ (tiêu đề, ngày đăng, ngày cập
   nhật, tác giả, ảnh) và `BreadcrumbList`; trang chủ có `WebSite`.
3. **Given** sitemap mới, **When** đối chiếu, **Then** chứa mọi trang công khai (không có trang nháp, không có URL
   redirect) và feed RSS liệt kê các bài mới nhất với link `blog.ngoclb.com`.
4. **Given** feed cũ `ngoclb.com/index.xml`, **When** trình đọc RSS truy cập, **Then** được chuyển tới feed mới.

---

### User Story 5 - Tác giả viết bài mới dễ dàng (Priority: P3)

Tác giả thêm một bài mới bằng file Markdown + front matter cùng kiểu với nội dung cũ, kèm ảnh, rồi đẩy lên; site tự build
và deploy.

**Why this priority**: Giá trị lâu dài của việc migrate, nhưng không ảnh hưởng người đọc ngày ra mắt.

**Independent Test**: Thêm một bài mẫu (file đơn và dạng thư mục kèm ảnh) mà không sửa code giao diện; build ra trang bài,
có mặt trong trang chủ, tag, sitemap, RSS.

**Acceptance Scenarios**:

1. **Given** file Markdown mới có `title`, `date`, `tags`, `categories`, ảnh đại diện, **When** build, **Then** bài xuất
   hiện đúng permalink `/:year/:month/:slug/` và mọi danh sách liên quan.
2. **Given** bài đặt `draft: true`, **When** build bản production, **Then** bài không xuất bản và không có trong sitemap,
   RSS.
3. **Given** bài có ảnh gốc dung lượng lớn, **When** build, **Then** ảnh được tự tạo các phiên bản nhẹ, nhiều kích thước;
   tác giả không phải xử lý ảnh thủ công.

---

### Edge Cases

- Bài có `slug` khác tên file/thư mục ⇒ URL theo `slug`, giống Hugo; URL theo tên thư mục chỉ cần có nếu bản cũ từng
  công bố nó.
- Bài có cả `aliases` và trường `alias` (vd. flexbox-cheat-sheet) ⇒ cả hai đều sinh redirect.
- Tên tag/technology có dấu cách, chữ hoa, ký tự đặc biệt (vd. "Ionic Framework") ⇒ slug trang taxonomy trùng khớp slug
  Hugo cũ.
- Trang con phân trang cũ (nếu có `/page/N/`) ⇒ không 404 (trả trang tương ứng hoặc 301 về trang đầu).
- Link nội bộ tuyệt đối `https://ngoclb.com/...` trong nội dung ⇒ hiển thị trỏ thẳng `blog.ngoclb.com` (không đi qua
  redirect).
- Ảnh được tham chiếu nhưng thiếu file gốc ⇒ build báo lỗi rõ tên bài/ảnh, không âm thầm sinh ảnh vỡ.
- Ảnh định dạng không tối ưu được (GIF động, SVG) ⇒ giữ nguyên bản gốc, vẫn hiển thị đúng.
- Nội dung nhúng bên thứ ba không tải được (CodePen, tweet đã xoá) ⇒ vẫn hiện link dự phòng tới nguồn, không vỡ bố cục.
- Người đọc tắt JavaScript ⇒ nội dung bài, mục lục, ảnh, điều hướng vẫn dùng được (chỉ mất tương tác phụ).
- Bài tiếng Việt và tiếng Anh xen kẽ ⇒ mỗi bài khai báo đúng ngôn ngữ của nó.
- Biến môi trường GA4 không được khai báo (vd. bản xem trước, build local) ⇒ không có script đo, không lỗi build.
- Tổng số file output vượt giới hạn số file của nhà cung cấp hosting (do nhân bản ảnh) ⇒ build phải nằm trong giới hạn.

## Requirements *(mandatory)*

### Functional Requirements

**Nội dung & URL**

- **FR-001**: Site MUST xuất bản đủ 30 bài công khai, 25 project, trang about, trang tác giả và trang portfolio từ nguồn
  cũ, với nội dung, ngày đăng, ngày cập nhật, tác giả, ảnh đại diện và nhãn phân loại tương đương bản cũ.
- **FR-002**: Mỗi trang MUST giữ nguyên path của bản cũ: bài `/:year/:month/:slug/` (theo `slug` nếu có, theo ngày
  đăng), project `/project/:slug/`, taxonomy `/<taxonomy>/<term>/`, cùng `/portfolio/`, `/about/`.
- **FR-003**: Mọi URL trong sitemap cũ (166 URL) MUST trả 200 trên `blog.ngoclb.com`, hoặc 301 tới trang thay thế khi
  trang đó cố ý không còn (vd. trang danh sách gộp).
- **FR-004**: Mọi `aliases`/`alias` trong front matter cũ (bài, project, trang, taxonomy, mục danh sách) MUST trả 301 tới
  trang chuẩn.
- **FR-005**: 6 bài nháp demo của theme MUST không được xuất bản (giữ trạng thái nháp như bản cũ).
- **FR-006**: Site MUST hỗ trợ cả bài dạng file đơn và dạng thư mục kèm tài nguyên (ảnh cạnh bài).
- **FR-007**: Mọi loại nội dung nhúng/khối đặc biệt của bản cũ (CodePen, iframe, HTML thô, figure có chú thích, công thức
  toán, khối code tô màu có/không đánh số dòng, CSS riêng theo bài, YouTube, Vimeo, tweet, Instagram) MUST hiển thị tương
  đương, không còn cú pháp shortcode thô nào lộ ra trên trang. *Tương đương* = giữ đủ nội dung và link tới nguồn;
  widget bên thứ ba (tweet, Instagram, video) được phép thay bằng thẻ tĩnh hoặc ảnh xem trước bấm-để-tải.
- **FR-008**: Nội dung nhúng bên thứ ba (CodePen, video, tweet) MUST chỉ tải khi người đọc cuộn tới gần, và luôn có link
  dự phòng tới nguồn.
- **FR-009**: File tĩnh của bản cũ (`ads.txt`, favicon, manifest, ảnh trong `static/images`) MUST có mặt ở cùng path.

**Giao diện & trải nghiệm đọc**

- **FR-010**: Giao diện MUST được thiết kế mới, mobile-first, dùng tốt từ 320px tới màn hình lớn, đạt WCAG 2.1 AA (tương
  phản, điều hướng bàn phím, focus thấy được, `alt` ảnh).
- **FR-011**: Site MUST có chế độ sáng và tối cho mọi thành phần; mặc định theo hệ điều hành, người đọc chuyển được, lựa
  chọn được nhớ, không nháy sai màu khi tải trang.
- **FR-012**: Trang bài MUST có mục lục (heading cấp 2–3, đánh số) bấm được, đánh dấu mục đang đọc; ẩn khi bài không có
  heading.
- **FR-013**: Trang bài MUST có thanh tiến độ đọc, thời gian đọc ước tính, nút về đầu trang, nút chia sẻ, link bài
  trước/sau, các bài cùng series (nếu có).
- **FR-014**: Trang bài MUST có khu bình luận Disqus (shortname `ngoclb`), chỉ tải khi người đọc tới cuối bài hoặc bấm mở,
  và hiển thị lại các bình luận đã có ở URL cũ.
- **FR-015**: Site MUST có trang chủ (danh sách bài mới nhất, có phân trang), trang từng taxonomy (danh sách term + trang
  từng term), trang portfolio (lưới project lọc được theo technology), trang chi tiết project, trang about, trang 404.
- **FR-016**: Menu chính MUST gồm Home, Portfolio, About; footer có liên kết mạng xã hội (email, LinkedIn, Stack Overflow,
  GitHub, RSS) và bản quyền — dữ liệu này quản lý ở một nơi, không lặp trong giao diện.
- **FR-017**: Nhãn giao diện (menu, nút, tiêu đề mục, định dạng ngày) MUST bằng tiếng Anh trên toàn site; mỗi trang
  MUST khai báo ngôn ngữ của nội dung chính (bài tiếng Việt khai báo tiếng Việt).

**Ảnh**

- **FR-018**: Mọi ảnh nội dung MUST được phục vụ ở định dạng hiện đại kèm định dạng dự phòng, nhiều kích thước theo màn
  hình, có kích thước khai báo sẵn (không nhảy bố cục), lazy-load trừ ảnh đầu trang.
- **FR-019**: Ảnh đã tối ưu MUST nằm trong bản build để triển khai trực tiếp; URL ảnh gốc cũ (`/images/YYYY/MM/...` và ảnh
  page bundle) MUST vẫn truy cập được (200 hoặc 301) vì có thể đã được trang ngoài nhúng/đánh chỉ mục.

**Redirect & triển khai**

- **FR-020**: Mọi request tới `ngoclb.com/<path>` (kể cả `www`, trang chủ, query string) MUST trả 301 một bước tới
  `blog.ngoclb.com/<path>` với path và query giữ nguyên.
- **FR-021**: 17 rule trong `_redirects` cũ (affiliate, `/namesilo/*`, `/codecanyon/*`, `/themeforest/*`, `/envato/*`,
  `/envato-element/*`, `/sitemap_index.xml`, `/categories/devtools`…) MUST hoạt động trên `blog.ngoclb.com` với cùng đích
  và giữ phần `:splat`; truy cập qua domain cũ MUST tới thẳng đích đối tác trong **một** bước (không đi vòng qua
  `blog.ngoclb.com`).
- **FR-022**: Site MUST được build và triển khai tự động mỗi khi nhánh chính thay đổi; mỗi pull request có bản xem trước.
- **FR-023**: Quá trình build MUST thất bại (chặn deploy) nếu thiếu trang/URL so với danh mục URL cũ, có link nội bộ gãy,
  hoặc thiếu ảnh được tham chiếu.

- **FR-030**: Việc ra mắt MUST theo hai giai đoạn. (1) *Chạy thử*: `blog.ngoclb.com` hoạt động đầy đủ nhưng chặn lập chỉ
  mục (mọi trang `noindex` qua thẻ meta và header HTTP, `robots.txt` không khai báo sitemap, không gửi sitemap — không dùng
  `Disallow` để máy tìm kiếm đọc được `noindex`), `ngoclb.com` vẫn phục vụ bản Hugo cũ. (2) *Chuyển domain*:
  chỉ khi SC-001 và SC-002 đạt 100% trên `blog.ngoclb.com`, trong cùng một lần thay đổi gỡ chặn lập chỉ mục và bật
  redirect 301 từ `ngoclb.com`. Chế độ chặn lập chỉ mục MUST bật/tắt bằng cấu hình, không sửa code.

**SEO & đo lường**

- **FR-024**: Mỗi trang MUST có title, meta description, canonical tuyệt đối `https://blog.ngoclb.com/...`, Open Graph và
  Twitter card (ảnh chia sẻ lấy từ ảnh đại diện, có ảnh mặc định).
- **FR-025**: Trang bài MUST có dữ liệu có cấu trúc `BlogPosting` + `BreadcrumbList`; trang chủ `WebSite`; trang project
  dữ liệu có cấu trúc phù hợp (vd. `CreativeWork`).
- **FR-026**: Site MUST có sitemap XML chỉ gồm trang công khai chuẩn và feed RSS các bài; `/sitemap.xml`, `/index.xml`
  (feed cũ) MUST tồn tại hoặc chuyển tới bản mới.
- **FR-027**: Link nội bộ tuyệt đối tới `ngoclb.com` trong nội dung MUST được hiển thị trỏ thẳng `blog.ngoclb.com`.
- **FR-028**: Site MUST đo lưu lượng bằng Google Analytics 4. Measurement ID (`G-…`) MUST lấy từ biến môi trường lúc
  build, không ghi cứng trong repo; script đo chỉ được chèn khi biến được khai báo, thiếu biến ⇒ trang không có script
  đo nào và build vẫn thành công. Script đo MUST không chặn hiển thị trang (tải bất đồng bộ). Mã UA cũ bị bỏ.

**Ràng buộc nguồn**

- **FR-029**: Repo nguồn Hugo `../src/` MUST chỉ được đọc; mọi chuyển đổi nội dung diễn ra trong repo mới.

### Key Entities

- **Bài viết (Post)**: tiêu đề, slug, ngày đăng, ngày cập nhật, nháp/công khai, tóm tắt/description, ảnh đại diện, ngôn
  ngữ, tác giả, categories, tags, series, aliases, nội dung (Markdown + khối nhúng), tài nguyên đi kèm.
- **Project**: tiêu đề, slug, ngày, link preview, ảnh, technologies, aliases, mô tả.
- **Trang (Page)**: about, 404, portfolio, trang tác giả — tiêu đề, description, aliases.
- **Term phân loại**: thuộc một taxonomy (category, tag, series, technology, author), slug khớp bản cũ, danh sách mục
  gắn term.
- **Ảnh**: file gốc, path cũ, các phiên bản tối ưu (định dạng × kích thước), alt, kích thước gốc.
- **Redirect rule**: path nguồn (có thể có wildcard), đích, mã trạng thái; nguồn gốc: alias front matter, `_redirects`
  cũ, chuyển domain.
- **Danh mục URL cũ (URL inventory)**: tập URL chuẩn của bản cũ (sitemap + alias + redirect) dùng làm chuẩn kiểm tra
  không-404.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% trong 166 URL sitemap cũ, mọi alias và mọi rule `_redirects` trả 200 hoặc 301 (tối đa một bước tới
  trang đích nội bộ), 0 lỗi 404/5xx — kiểm trên `blog.ngoclb.com` trước bước chuyển domain, và kiểm lại trên
  `ngoclb.com` ngay sau khi bật redirect.
- **SC-002**: 30/30 bài công khai và 25/25 project có mặt; đối chiếu từng bài với bản cũ không mất khối nội dung nào
  (code, ảnh, nhúng, công thức, bảng).
- **SC-003**: 0 cú pháp shortcode thô và 0 ảnh vỡ trên toàn site.
- **SC-004**: Trên mobile, trang bài và trang chủ đạt LCP < 2.5s, CLS < 0.1, INP < 200ms (đo trên mạng 4G giả lập), điểm
  Lighthouse Performance, Accessibility, Best Practices, SEO đều ≥ 90.
- **SC-005**: Dung lượng ảnh người đọc tải xuống cho một bài giảm ≥ 40% so với bản cũ ở cùng viewport.
- **SC-006**: 100% trang bài vượt qua công cụ kiểm tra dữ liệu có cấu trúc không lỗi; 100% trang có canonical trỏ
  `blog.ngoclb.com`.
- **SC-007**: Trong 8 tuần sau chuyển domain, tổng lượt hiển thị/nhấp từ tìm kiếm của site mới đạt ≥ 80% mức trước khi
  chuyển, và công cụ tìm kiếm ghi nhận việc đổi địa chỉ không lỗi.
- **SC-008**: Bình luận Disqus cũ hiển thị đúng ở 100% bài từng có bình luận.
- **SC-009**: Tác giả thêm một bài mới (kèm ảnh) và xuất bản trong ≤ 10 phút mà không sửa code giao diện.
- **SC-010**: Toàn bộ trang dùng được ở viewport 320px và 1440px, cả chế độ sáng và tối, không tràn ngang.

## Assumptions

- Nền tảng và công cụ đã chốt trong yêu cầu và constitution (Eleventy, TailwindCSS, Alpine.js, eleventy-img, Cloudflare
  Pages, Node ≥24) là ràng buộc, không phải lựa chọn của spec này.
- 6 bài `draft` là nội dung demo của theme Hugo; không xuất bản (có thể giữ hoặc bỏ file nguồn — quyết định ở plan).
- `ngoclb.com` sau migrate chỉ còn làm nhiệm vụ redirect (một bước, gồm cả link affiliate đi thẳng tới đối tác); chủ site có
  quyền cấu hình DNS và Cloudflare Pages cho cả hai domain.
- Bình luận Disqus cũ gắn với URL `ngoclb.com/<path>/`; site mới tiếp tục tra thread theo URL cũ đó (xem research R9) nên
  không cần di chuyển dữ liệu Disqus. Bước thủ công duy nhất: chủ site thêm `blog.ngoclb.com` vào Trusted Domains của
  Disqus (ghi trong checklist release).
- Chủ site sẽ khai báo đổi địa chỉ (Change of Address) trong Google Search Console ngay sau bước chuyển domain (FR-030).
- Không có tìm kiếm toàn văn, newsletter, đa ngôn ngữ giao diện trong phạm vi này.
- Thiết kế mới không cần giống theme chunky-poster; chỉ cần giữ đủ thông tin và chức năng.
- Menu "About" có thể trỏ trang `/about/` nội bộ (vẫn giữ liên kết tới luongbaongoc.com trong trang); quyết định chi tiết ở
  thiết kế.
- `ads.txt` được giữ để không mất xác minh AdSense; spec này không thêm quảng cáo vào giao diện.
- Danh mục URL cũ lấy từ `../src/public/sitemap.xml` (build gần nhất, commit 2025-10-24) cộng alias và `_redirects`;
  nếu live site khác bản này, đối chiếu thêm với sitemap live trước khi chuyển domain.

## Đóng spec (2026-12-09)

### Đã giao (merge vào main)

- **PR #1** `feat/001-hugo-to-eleventy` — migrate toàn bộ blog Hugo sang 11ty: 30 bài + 25 project + about + 5
  taxonomy, giữ nguyên URL; giao diện Tailwind 4 + Alpine; shortcode Hugo qua plugin markdown-it; ảnh eleventy-img;
  SEO/JSON-LD/RSS; `legacy-domain/`; `verify` trong build (422 URL cũ, 0 lỗi); converge T080–T086 (escape raw HTML,
  legacy redirects, KaTeX, excerpt `<!--more-->`, section redirects); README deploy.
- **PR #2** `chore/netlify-redirects` — sinh `legacy-domain/netlify/_redirects` (229 rule) để `ngoclb.com` (còn trên
  Netlify) chuyển một bước sang `blog.ngoclb.com`.
- **Vận hành**: `blog.ngoclb.com` đang chạy trên Cloudflare Pages, không còn `noindex`; `ngoclb.com` 301 sang
  `blog.ngoclb.com` (kiểm `check:live --expect-host` 422 URL, 0 lỗi — PR #2).

### Chưa làm, theo dõi sau release (không chặn đóng spec)

Các mục còn mở trong `checklists/release.md` (`tasks.md` không còn task mở). Cột "Khi" là gợi ý.

| Việc | Ghi chú | Khi |
|------|---------|-----|
| Disqus: thêm `blog.ngoclb.com` vào Trusted Domains, mở 1 bài cũ thấy bình luận cũ (SC-006) | chưa xác nhận | ngay |
| Search Console: Change of Address `ngoclb.com` → `blog.ngoclb.com` (FR-030) | chưa xác nhận | ngay |
| Rich Results Test 3 bài (JSON-LD BlogPosting) | | tuần đầu |
| `npm run check:live -- --origin https://blog.ngoclb.com` ⇒ 0 lỗi trên bản live | | tuần đầu |
| PR thử ⇒ preview `*.pages.dev` có `X-Robots-Tag: noindex` | | PR kế tiếp |
| Duyệt mắt 5 bài đại diện bản cũ ↔ bản mới | chủ site | tuần đầu |
| Tick lại các mục đã làm trong `checklists/release.md` (Pages project, custom domain, chuyển domain, diff sitemap live) | redirect hiện chạy bằng Netlify (PR #2) thay cho Pages project `ngoclb-legacy` | ngay |
| Theo dõi index/traffic trên Search Console + GA4 sau chuyển domain | | sau 2–4 tuần |
| Giữ `ngoclb.com` redirect ít nhất 6–12 tháng; khi tắt Netlify chuyển redirect sang Pages `legacy-domain/` | xem README | 6–12 tháng |
| Dọn file thừa `specs/001-hugo-to-eleventy/tasks.md-E` (bản sao lưu của `sed -i`) | | lần sửa docs kế |

### Tiếp theo

Chưa có spec tiếp nối.
