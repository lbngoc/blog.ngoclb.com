# Feature Specification: Tách blog thành 3 site (blog / work / about) cùng một codebase, đổi thương hiệu

**Feature Branch**: `feat/003-multi-site-split`

**Created**: 2026-12-11

**Status**: Implemented (đóng 2026-12-14, xem "Đóng spec" cuối file)

**Input**: User description: "Spec 003 multi-site-split — tách blog.ngoclb.com thành 3 site cùng 1 codebase, đổi thương
hiệu. Subdomain portfolio work.ngoclb.com (`/` timeline + lọc technology, `/<slug>/` chi tiết project, taxonomy
technologies chuyển sang work); about.ngoclb.com thay /about/; một codebase, biến SITE=blog|work|about chọn site khi
build, 3 Cloudflare Pages project cùng repo, build command riêng, Build watch paths, layout/partial/token dùng chung; trang
chủ blog bỏ card project khỏi feed, thêm khối 'Recent work' (2–3 project mới nhất, link ↗ sang work) ở sidebar; branding:
role/meta 'Fullstack Developer', tagline 'Developer. Mostly vibe-coding at home these days.', bỏ hoàn toàn 'freelancer',
chuyện Claude Code Max kể trong trang about, title dạng `Tên · ngoclb`. US1 work (P1), US2 about (P1), US3 build/deploy 3
site + redirect ngoclb.com trỏ thẳng đích cuối (P1), US4 header/footer chung + Recent work (P2), US5 branding (P2), US6 dark
mode đồng bộ giữa subdomain (P3). Giữ thread giscus của project khi đổi URL; constitution sửa nguyên tắc I và IV (bump
1.1.0). Hub ngoclb.com thuộc spec 004, không thuộc spec này."

## Bối cảnh hiện tại (khảo sát nhánh `main` ngày 2026-12-11)

| Hạng mục | Hiện trạng |
|----------|-----------|
| Site | Một site `blog.ngoclb.com`: bài viết (`/:year/:month/:slug/`), trang term (`/tags/…`, `/categories/…`, `/series/…`), `/portfolio/` (25 project, lọc theo technology), `/project/<slug>/` (trang riêng + hộp thoại), `/technologies/…`, `/about/` (alias `/contact/`), RSS `/index.xml`, sitemap, robots |
| Trang chủ blog | Feed chỉ có bài viết (card project chỉ xuất hiện ở trang term `/technologies/*`); sidebar listing gồm categories, series, bài phổ biến, top tags |
| Domain cũ | `ngoclb.com` = Pages project `ngoclb-legacy`: mọi path trả đúng 1 bước redirect sang `blog.ngoclb.com` (bảng rule sinh từ redirect của blog) |
| Bình luận | giscus, thread gắn theo path trang (vd `/project/<slug>/`), cho phép origin `blog.ngoclb.com` |
| Dark mode | Lựa chọn lưu theo từng domain (không dùng chung được giữa subdomain) |
| Thương hiệu | Mô tả site "Fullstack Developer and Freelancer"; trang about nhắc "part-time freelancer" |

## Clarifications

### Session 2026-12-11 (chốt trước khi specify)

- Q: Subdomain cho portfolio? → A: `work.ngoclb.com`; `/` = danh sách timeline + lọc technology, `/<slug>/` = chi tiết
  project, taxonomy technologies chuyển sang work.
- Q: Trang giới thiệu? → A: `about.ngoclb.com` thay `/about/` của blog.
- Q: Tổ chức mã nguồn / deploy? → A: Một codebase, chọn site bằng biến môi trường lúc build; 3 Pages project cùng repo,
  mỗi project một lệnh build và tự lọc thay đổi theo đường dẫn; layout, partial, design token dùng chung.
- Q: Project trên trang chủ blog? → A: Bỏ card project khỏi feed; thêm khối nhỏ "Recent work" ở sidebar trỏ sang work.
- Q: Thương hiệu? → A: Role "Fullstack Developer"; tagline "Developer. Mostly vibe-coding at home these days."; bỏ hẳn
  "freelancer"; chuyện dùng Claude Code Max kể trong about; title trang dạng `Tên · ngoclb`.
- Q: Trang hub `ngoclb.com`? → A: Thuộc spec 004 (hub ở `/` của project `ngoclb-legacy`). Spec này chỉ đảm bảo redirect
  của `ngoclb.com` trỏ thẳng đích cuối mới.

### Session 2026-12-11

- Q: Khi đưa lên production, các redirect sang work và about bật vào lúc nào? → A: Một lần: merge một PR, 3 project build
  cùng lúc; chấp nhận vài phút link lỗi trong lúc DNS và build ổn định.
- Q: Trên work, trang technology riêng có giữ không hay chỉ còn bộ lọc? → A: Giữ trang riêng `work/technologies/` và
  `work/technologies/<term>/` (200, trong sitemap), song song với bộ lọc trên `/`.
- Q: Khối "Recent work" hiện ở đâu trên blog? → A: Sidebar mọi trang listing (trang chủ, phân trang, tag/category/series),
  không có ở trang bài viết.
- Q: Trang about.ngoclb.com gồm những phần nào? → A: Đầy đủ — giới thiệu, liên hệ, kỹ năng theo nhóm, mốc kinh nghiệm, "Hiện
  đang làm gì", "Uses" (công cụ, setup), CV tải về (PDF); about thay thế trang CV online cũ `luongbaongoc.com`.
- Q: Domain `luongbaongoc.com` xử lý thế nào sau khi about lên? → A: Trong spec này, `luongbaongoc.com` chỉ còn làm redirect
  (giữ tối thiểu tới khi hết hạn, không cam kết gia hạn): CV/trang gốc → about; các GitHub Pages project site đang kế thừa
  domain này (path `/<repo>/`) chuyển sang `apps.ngoclb.com/<repo>/` (giữ path) — có kiểm tra live.

### Session 2026-12-11 (bổ sung sau plan)

- Q: GitHub Pages project site (`/ionic-pos-app/` …) trên `luongbaongoc.com` xử lý thế nào? → A: Đổi custom domain GitHub
  Pages của tài khoản (`lbngoc.github.io`) sang `apps.ngoclb.com` (dùng tiếp để publish landing cho repo app: hiện
  `ionic-pos-app`, sắp có `verso-translate`); `luongbaongoc.com/<repo>/…` 301 sang `apps.ngoclb.com/<repo>/…`. Trang landing
  gốc của `apps.ngoclb.com` không thuộc spec này.
- Q: Đặt tên subdomain cho GitHub Pages là gì? → A: `apps.ngoclb.com` (số nhiều, danh mục landing các app tự làm; tránh
  `app.` vì thường hiểu là cổng đăng nhập SaaS, tránh `share.` vì gợi chia sẻ file).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Portfolio sống ở work.ngoclb.com (Priority: P1)

Người xem (nhà tuyển dụng, khách hàng, bạn bè) mở `work.ngoclb.com` và thấy portfolio như hiện nay: danh sách project
theo thời gian, lọc theo technology, xem chi tiết từng project (hộp thoại và trang riêng). Mọi link cũ tới portfolio trên
blog vẫn đưa đúng chỗ bằng một bước chuyển hướng vĩnh viễn; blog không còn trang portfolio nào.

**Why this priority**: Portfolio là phần tách lớn nhất; nếu link cũ gãy hay nội dung mất thì vi phạm nguyên tắc "không gãy
link". Là MVP: chỉ riêng story này đã tạo được site work dùng được.

**Independent Test**: Build và mở site work; duyệt danh sách, lọc technology, mở 1 project (hộp thoại và trang riêng);
gọi các URL cũ của blog và kiểm tra mỗi URL trả 301 một bước tới đúng URL trên work.

**Acceptance Scenarios**:

1. **Given** site work đã deploy, **When** người xem mở `https://work.ngoclb.com/`, **Then** thấy đủ 25 project theo thứ
   tự thời gian mới nhất trước, lọc được theo technology như `/portfolio/` hiện tại.
2. **Given** project có slug `cheddrsuite-wordpress-theme`, **When** mở `https://work.ngoclb.com/cheddrsuite-wordpress-theme/`,
   **Then** trang trả 200, canonical là chính URL đó, nội dung và ảnh giống trang project hiện tại.
3. **Given** người xem đang ở danh sách work, **When** bấm một project, **Then** hộp thoại chi tiết mở và địa chỉ đổi thành
   `/<slug>/`; đóng hộp thoại thì địa chỉ về `/`.
4. **Given** các URL cũ `blog.ngoclb.com/portfolio/`, `/project/`, `/projects/`, `/project/<slug>/`, `/technologies/`,
   `/technologies/<term>/`, **When** gọi từng URL, **Then** mỗi URL trả 301 **một bước** tới URL tương ứng trên work
   (`/`, `/`, `/`, `/<slug>/`, `/technologies/`, `/technologies/<term>/`), giữ query string.
5. **Given** project đã có bình luận giscus, **When** mở trang project trên work, **Then** thread bình luận cũ vẫn hiện
   (không tạo thread mới trống).
6. **Given** site blog sau khi tách, **When** liệt kê mọi trang blog sinh ra, **Then** không còn trang portfolio, project
   hay technologies nào trên blog; sitemap blog không chứa project.

---

### User Story 2 - Trang giới thiệu ở about.ngoclb.com (Priority: P1)

Người xem mở `about.ngoclb.com` và đọc phần giới thiệu mới về tác giả (vai trò Fullstack Developer, hiện đang làm gì, kể
cả chuyện code cùng Claude Code Max), có cách liên hệ và link sang blog / work. Link cũ `/about/`, `/contact/` của blog
chuyển thẳng sang đây.

**Why this priority**: Trang about là điểm nhận diện thương hiệu mới và đích của mọi link "contact"; thiếu nó thì link cũ
gãy.

**Independent Test**: Build và mở site about; kiểm tra nội dung, dữ liệu có cấu trúc kiểu hồ sơ cá nhân; gọi
`blog.ngoclb.com/about/` và `/contact/` thấy 301 một bước sang `about.ngoclb.com/`.

**Acceptance Scenarios**:

1. **Given** site about đã deploy, **When** mở `https://about.ngoclb.com/`, **Then** trang trả 200 với nội dung giới thiệu
   mới, có dữ liệu có cấu trúc mô tả một người (Person) trên trang hồ sơ (ProfilePage), canonical là `https://about.ngoclb.com/`.
2. **Given** URL cũ `blog.ngoclb.com/about/` hoặc `blog.ngoclb.com/contact/`, **When** gọi, **Then** trả 301 một bước tới
   `https://about.ngoclb.com/`.
3. **Given** trang about, **When** tìm chữ "freelancer" (không phân biệt hoa thường), **Then** không thấy.
4. **Given** trang about, **When** đọc, **Then** có đoạn kể chuyện hiện chủ yếu code ở nhà cùng Claude Code Max, có kênh
   liên hệ (email, GitHub, LinkedIn…) lấy từ dữ liệu site dùng chung.
5. **Given** trang about, **When** đọc, **Then** có đủ các phần: giới thiệu, "Hiện đang làm gì", kỹ năng, mốc kinh nghiệm,
   "Uses", nút tải CV; bấm tải CV nhận được file PDF mở được, nội dung khớp trang.
6. **Given** output 3 site, **When** tìm `luongbaongoc.com`, **Then** không còn link nào trỏ tới domain đó.

---

### User Story 3 - Tác giả build và deploy 3 site từ 1 repo (Priority: P1)

Tác giả chạy một lệnh build riêng cho từng site (blog, work, about). Mỗi site ra một thư mục output đầy đủ: trang, canonical
đúng domain của nó, sitemap, robots, file redirect và bước kiểm tra (verify) riêng. Chỉ blog có RSS. Domain cũ
`ngoclb.com` tiếp tục chuyển hướng, nhưng mỗi URL cũ đi thẳng tới đích cuối (blog, work hoặc about) trong một bước.

**Why this priority**: Không có hạ tầng build/deploy tách thì không site nào lên được; redirect chuỗi từ domain cũ vi
phạm nguyên tắc SEO.

**Independent Test**: Chạy 3 lệnh build + verify; kiểm tra output từng site (canonical, sitemap, robots, redirect, RSS);
build bảng redirect của `ngoclb.com` rồi gọi các URL cũ tiêu biểu (bài, project, portfolio, about, contact, technologies)
và kiểm tra mỗi URL tới đích cuối sau đúng 1 bước.

**Acceptance Scenarios**:

1. **Given** repo sạch, **When** chạy lần lượt build blog, build work, build about, **Then** mỗi lệnh thành công và tạo
   output riêng, không đè lên nhau; build blog giữ nguyên kết quả cho phần bài viết như trước khi tách.
2. **Given** output của một site, **When** đọc mọi trang, **Then** canonical, `og:url`, link sitemap đều dùng domain của
   chính site đó; không trang nào có canonical sang site khác.
3. **Given** 3 output, **When** tìm feed RSS, **Then** chỉ blog có; work và about không có feed và không quảng bá feed
   trong `<head>`.
4. **Given** mỗi output, **When** chạy verify của site đó, **Then** verify kiểm tra được: link nội bộ không gãy, link chéo
   sang site khác trỏ tới trang có thật trong output site kia (hoặc danh sách trang của nó), không có redirect chuỗi.
5. **Given** URL cũ `ngoclb.com/project/<slug>/`, `ngoclb.com/portfolio/`, `ngoclb.com/contact/`, `ngoclb.com/about/`,
   `ngoclb.com/technologies/<term>/`, **When** gọi, **Then** trả 301 thẳng tới `work.ngoclb.com/…` hoặc
   `about.ngoclb.com/` tương ứng, **không** đi qua `blog.ngoclb.com`.
5a. **Given** URL `luongbaongoc.com/` hoặc `www.luongbaongoc.com/<path không thuộc repo app>`, **When** gọi, **Then** trả 301
   một bước tới `https://about.ngoclb.com/`; riêng CV cũ `/CV_NgocLB_202104.pdf` → `https://about.ngoclb.com/cv.pdf`.
5b. **Given** URL `luongbaongoc.com/ionic-pos-app/<path>` (hoặc repo app khác trong danh sách), **When** gọi, **Then** trả 301
   một bước tới `https://apps.ngoclb.com/ionic-pos-app/<path>` (giữ path và query), và trang đích trả 200.
6. **Given** URL cũ một bài viết `ngoclb.com/YYYY/MM/slug/`, **When** gọi, **Then** vẫn 301 một bước tới
   `blog.ngoclb.com/YYYY/MM/slug/` như trước.
7. **Given** commit chỉ đổi nội dung bài viết, **When** đẩy lên, **Then** chỉ các project deploy bị ảnh hưởng được build lại
   (blog; và legacy nếu bảng redirect đổi) — work và about không build lại vô ích.

---

### User Story 4 - Điều hướng chung giữa 3 site + khối "Recent work" (Priority: P2)

Người xem ở site nào cũng thấy cùng một header/footer, menu có Blog / Work / About trỏ tuyệt đối sang đúng site, mục của
site hiện tại được đánh dấu. Trên các trang listing của blog, sidebar có khối "Recent work" nhỏ giới thiệu vài project mới nhất, bấm
sang work.

**Why this priority**: Giữ trải nghiệm liền mạch sau khi tách, nhưng các site vẫn dùng được nếu chưa có phần này.

**Independent Test**: Mở từng site, kiểm tra menu (link tuyệt đối, đánh dấu trang hiện tại có thể đọc bằng trình đọc màn
hình); mở trang chủ blog kiểm tra feed không còn card project và sidebar có "Recent work".

**Acceptance Scenarios**:

1. **Given** đang ở work, **When** nhìn menu, **Then** có Blog → `https://blog.ngoclb.com/`, Work → `https://work.ngoclb.com/`,
   About → `https://about.ngoclb.com/`; mục Work được đánh dấu là hiện tại (cả về hình và cho công nghệ hỗ trợ).
2. **Given** trang chủ blog, **When** xem feed, **Then** chỉ có bài viết, không có card project.
3. **Given** trang chủ blog hoặc một trang tag/category/series, **When** xem sidebar, **Then** có khối "Recent work" liệt kê 3 project mới nhất (tên, năm,
   ảnh nhỏ nếu có), mỗi mục và link "xem tất cả" trỏ sang work kèm dấu hiệu link ra site khác (↗).
4. **Given** mobile, **When** xem trang chủ blog, **Then** khối "Recent work" nằm theo cách sidebar hiện đang xuống dưới
   nội dung, không đẩy bài viết xuống.
5. **Given** một trang bài viết, **When** xem sidebar, **Then** không có khối "Recent work".

---

### User Story 5 - Thương hiệu mới trên toàn bộ site (Priority: P2)

Mọi chỗ hiển thị danh tính (mô tả site, meta, Open Graph, footer, header, about) dùng role "Fullstack Developer" và tagline
"Developer. Mostly vibe-coding at home these days."; không còn chữ "freelancer"; title trang thống nhất dạng `Tên · ngoclb`.

**Why this priority**: Quan trọng cho nhận diện, nhưng không chặn việc tách site.

**Independent Test**: Build 3 site, tìm "freelancer" trong output (0 kết quả); kiểm tra title, meta description, OG của
trang chủ mỗi site và một trang con.

**Acceptance Scenarios**:

1. **Given** output 3 site, **When** tìm "freelancer" (không phân biệt hoa thường) trong mọi trang và dữ liệu site,
   **Then** không có kết quả.
2. **Given** một bài viết "Hello world", **When** xem title, **Then** là `Hello world · ngoclb`; trang chủ mỗi site có title
   `Blog · ngoclb`, `Work · ngoclb`, `About · ngoclb`.
3. **Given** trang chủ mỗi site, **When** xem meta description / OG, **Then** dùng role/tagline mới (hoặc mô tả riêng của
   site đó) và ảnh OG hợp lệ.
4. **Given** footer ở bất kỳ site nào, **When** xem, **Then** hiển thị tagline mới và cùng thông tin bản quyền.

---

### User Story 6 - Dark mode đồng bộ giữa các subdomain (Priority: P3)

Người xem chọn dark (hoặc light) ở một site, sang site khác của `ngoclb.com` vẫn giữ lựa chọn đó, không bị nháy màu khi tải
trang.

**Why this priority**: Tiện lợi, không ảnh hưởng nội dung hay SEO.

**Independent Test**: Chọn dark trên blog, mở work và about trong cùng trình duyệt — cả hai hiện dark ngay từ khung hình
đầu.

**Acceptance Scenarios**:

1. **Given** người xem chọn dark ở blog, **When** mở work hoặc about, **Then** trang hiện dark ngay, không nháy light.
2. **Given** người xem chưa từng chọn, **When** mở bất kỳ site nào, **Then** theo cài đặt sáng/tối của hệ điều hành.
3. **Given** người xem đã chọn theme trên blog trước khi tách (lưu kiểu cũ), **When** mở blog sau khi tách, **Then** lựa chọn
   cũ vẫn được tôn trọng và từ đó được dùng chung cho các site khác.
4. **Given** trình duyệt chặn lưu trữ/cookie, **When** đổi theme, **Then** trang vẫn đổi được theme trong phiên hiện tại,
   không lỗi.

---

### Edge Cases

- Bài viết có link nội bộ tới `/portfolio/`, `/project/<slug>/`, `/about/` (vd bài "how-i-solved-my-file-limit-issue…",
  "rich-content"): link phải được đổi sang URL tuyệt đối đích cuối, không dựa vào redirect.
- Alias cũ (từ blog Hugo) đang trỏ vào trang project hoặc about: redirect phải đi thẳng tới work/about, không qua URL blog
  trung gian.
- Path `/technologies/` trùng slug project trên work (project tên "technologies"): không được xung đột URL — build phải
  báo lỗi nếu một slug project trùng path đã dùng (`technologies`, `404`, file hệ thống).
- URL work không tồn tại (`work.ngoclb.com/abc/`): trả 404 riêng của work với menu chung, không redirect về blog.
- about chỉ có trang `/` (+ 404); các path khác trên about là 404.
- Query string và hash: redirect giữ query; hash do trình duyệt tự giữ.
- Project chỉ gắn technology (không có tag/category/series), nên trang term còn lại của blog vốn chỉ có bài; trang
  `/technologies/*` (nơi duy nhất có card project) chuyển hẳn sang work.
- Khối "Recent work" khi project không có ảnh: hiển thị không ảnh, không vỡ bố cục.
- Dữ liệu bài phổ biến, series, RSS vẫn chỉ tính bài viết.
- Bình luận giscus trên work: origin `work.ngoclb.com` phải được cho phép; bài viết trên blog không bị ảnh hưởng.
- Bật/tắt indexing độc lập từng site (site chưa sẵn sàng vẫn `noindex`).
- `ngoclb.com/` (gốc) tiếp tục như hiện tại cho tới spec 004; không thuộc spec này.
- Khoảng thời gian giữa lúc GitHub Pages đổi sang `apps.ngoclb.com` và lúc DNS `luongbaongoc.com` trỏ sang redirect: link cũ
  có thể lỗi vài phút (cùng tinh thần ra mắt một lần — Clarify Q1).
- Repo app mới (vd `verso-translate`) bật GitHub Pages sau ra mắt: tự có ở `apps.ngoclb.com/<repo>/`; chỉ cần thêm vào danh sách
  repo app nếu từng có link cũ dưới `luongbaongoc.com`.

## Requirements *(mandatory)*

### Functional Requirements

**Tách site & build**

- **FR-001**: Một repo, một bộ layout/partial/design token dùng chung, sinh được 3 site độc lập: blog
  (`blog.ngoclb.com`), work (`work.ngoclb.com`), about (`about.ngoclb.com`); site được chọn lúc build bằng một biến môi
  trường (blog | work | about). Thiếu hoặc sai giá trị ⇒ build dừng với thông báo rõ (không âm thầm build nhầm site).
- **FR-002**: Mỗi site có lệnh build riêng (build blog, build work, build about) và lệnh verify riêng; output của mỗi site
  tách biệt, build site này không đè output site kia.
- **FR-003**: Mỗi site sinh riêng: canonical/`og:url` theo domain của chính nó, sitemap chỉ chứa trang của nó, robots trỏ
  sitemap của nó, file redirect riêng, file header riêng, trang 404 riêng. Cờ cho phép index bật/tắt độc lập từng site.
- **FR-004**: Chỉ blog có RSS/Atom feed; work và about không sinh feed và không có link feed.
- **FR-005**: Mỗi site deploy bằng một Pages project riêng (3 project cùng repo), mỗi project chỉ build lại khi thay đổi
  liên quan tới site đó hoặc phần dùng chung; tài liệu cấu hình (lệnh build, thư mục output, phạm vi theo dõi thay đổi,
  biến môi trường) được ghi lại cho từng project.
- **FR-005a**: Ra mắt một lần: toàn bộ thay đổi (3 site + bảng redirect domain cũ) vào production qua một lần merge. Các
  việc chuẩn bị không phụ thuộc mã (tạo Pages project work/about, gắn custom domain, DNS, cho phép origin bình luận) làm xong
  trước khi merge; sau merge chạy kiểm tra live (redirect, 200 của trang đích) trên cả 3 domain + `ngoclb.com`. Khoảng link
  lỗi ngắn trong lúc build/DNS ổn định (vài phút) được chấp nhận.

**Work**

- **FR-006**: Work hiển thị ở `/` danh sách project dạng timeline (mới nhất trước) với lọc theo technology, giữ tính năng
  hiện có của `/portfolio/` (card, ảnh, hộp thoại chi tiết đổi địa chỉ thành `/<slug>/` khi mở, về `/` khi đóng).
- **FR-007**: Mỗi project có trang riêng `work.ngoclb.com/<slug>/` (200, canonical chính nó, trong sitemap work) với cùng
  nội dung/khối thông tin như trang project hiện tại.
- **FR-008**: Taxonomy technologies thuộc work, giữ trang riêng: `work.ngoclb.com/technologies/` (danh sách technology kèm
  số project) và `/technologies/<term>/` (project dùng technology đó) — 200, canonical chính nó, trong sitemap work — song
  song với bộ lọc trên `/`; blog không còn các trang này.
- **FR-009**: Bình luận trên trang project ở work tiếp tục nối vào **đúng thread giscus cũ** của project đó (định danh thread
  giữ theo URL cũ `/project/<slug>/`), và origin work được cho phép hiển thị bình luận.
- **FR-010**: Build work báo lỗi nếu slug project trùng path đã dành riêng trên work (`technologies`, `404`, tên file hệ
  thống như `sitemap.xml`, `robots.txt`).

**About**

- **FR-011**: About hiển thị ở `about.ngoclb.com/` một trang giới thiệu mới, thay thế CV online cũ `luongbaongoc.com`, gồm
  các phần: (1) giới thiệu — role Fullstack Developer, tagline, chuyện hiện chủ yếu code ở nhà cùng Claude Code Max;
  (2) "Hiện đang làm gì"; (3) kỹ năng chính theo nhóm; (4) mốc kinh nghiệm (năm + vai trò/nơi làm, link sang project liên
  quan trên work khi có); (5) "Uses" — công cụ và setup làm việc; (6) nút tải CV (PDF); (7) kênh liên hệ (từ dữ liệu site
  dùng chung) và link sang blog, work. Không có chữ "freelancer".
- **FR-011a**: CV PDF có cùng nội dung chính với trang about (không lệch thông tin), tải được từ `about.ngoclb.com` (URL
  ổn định, có trong output about); mọi link cũ trỏ tới `luongbaongoc.com` trong 3 site (footer bản quyền, about cũ) đổi sang
  `about.ngoclb.com`.
- **FR-012**: Trang about có dữ liệu có cấu trúc kiểu trang hồ sơ (ProfilePage) với thực thể chính là một người (Person:
  tên, role, ảnh, các hồ sơ mạng xã hội).

**Blog**

- **FR-013**: Blog không còn sinh trang portfolio, project, technologies, about, contact; feed trang chủ, trang term, sitemap,
  RSS, bài phổ biến, bài liên quan chỉ gồm bài viết.
- **FR-014**: Sidebar mọi trang listing của blog (trang chủ, `/page/N/`, trang tag/category/series) có khối "Recent work";
  trang bài viết không có. Khối gồm 3 project mới nhất (tên, năm, ảnh nhỏ nếu có) + link "xem tất cả",
  mọi link trỏ tuyệt đối sang work, có dấu hiệu link sang site khác (↗) cho cả mắt và công nghệ hỗ trợ.
- **FR-015**: Link nội bộ trong nội dung bài viết trỏ tới portfolio/project/about/contact được đổi thành URL tuyệt đối đích
  cuối trên work/about (verify blog phát hiện link còn trỏ tới path đã chuyển đi).

**Redirect**

- **FR-016**: Blog trả 301 một bước (giữ query) cho: `/portfolio/` → `work/`, `/project/` → `work/`, `/projects/` → `work/`,
  `/project/<slug>/` → `work/<slug>/`, `/technologies/` → `work/technologies/`, `/technologies/<term>/` →
  `work/technologies/<term>/`, `/about/` → `about/`, `/contact/` → `about/`, và mọi alias cũ đang trỏ vào các trang này →
  thẳng đích cuối.
- **FR-017**: Bảng redirect của domain cũ `ngoclb.com` (project `ngoclb-legacy`) sinh từ cùng nguồn với 3 site, mỗi URL cũ đi
  **thẳng đích cuối** (blog, work hoặc about) trong đúng 1 bước; URL bài viết vẫn sang blog như cũ; rule affiliate giữ nguyên.
- **FR-017a**: `luongbaongoc.com` và `www.luongbaongoc.com` chỉ còn làm redirect, mọi request 301 một bước (giữ query):
  (1) path thuộc một GitHub Pages project site trong danh sách repo app (hiện `ionic-pos-app`, `releases-catalog`, `simple-layout-app-release-packages`, `website-templates`) ⇒
  `https://apps.ngoclb.com/<cùng path>`; (2) `/CV_NgocLB_202104.pdf` ⇒ `https://about.ngoclb.com/cv.pdf`; (3) mọi path khác ⇒
  `https://about.ngoclb.com/`. Danh sách repo app là dữ liệu trong repo (thêm repo không cần sửa code); cấu hình nằm trong
  repo cùng nguồn redirect, có tài liệu cài đặt và được kiểm tra live sau ra mắt.
- **FR-017b**: Trước khi `luongbaongoc.com` chuyển sang redirect, GitHub Pages của tài khoản được đổi custom domain sang
  `apps.ngoclb.com` để các project site trên trả 200 tại `apps.ngoclb.com/<repo>/`. Việc này là bước cấu hình ngoài repo (DNS +
  cài đặt GitHub), có trong checklist ra mắt; nội dung trang gốc `apps.ngoclb.com/` không thuộc spec này.
- **FR-018**: Verify (từng site và bảng redirect domain cũ) phát hiện redirect chuỗi (đích redirect lại là một nguồn
  redirect) và redirect tới trang không tồn tại ở site đích; có lỗi ⇒ build/verify thất bại.

**Điều hướng & giao diện chung**

- **FR-019**: Header và footer dùng chung cho 3 site; menu gồm Blog, Work, About với link tuyệt đối; mục của site hiện tại
  được đánh dấu (hình ảnh + thuộc tính trang hiện tại cho công nghệ hỗ trợ). Dữ liệu menu ở một nguồn duy nhất.
- **FR-020**: Mọi component giữ mobile-first, dark mode, WCAG 2.1 AA, Core Web Vitals như constitution trên cả 3 site.

**Thương hiệu**

- **FR-021**: Dữ liệu site và mọi output dùng role "Fullstack Developer" và tagline "Developer. Mostly vibe-coding at home
  these days."; chữ "freelancer" không xuất hiện ở bất kỳ output nào của 3 site.
- **FR-022**: Title trang dạng `<Tên trang> · ngoclb`; trang chủ mỗi site lần lượt `Blog · ngoclb`, `Work · ngoclb`,
  `About · ngoclb`. Meta description, Open Graph, dữ liệu có cấu trúc `WebSite` dùng tên và mô tả riêng của từng site.

**Dark mode**

- **FR-023**: Lựa chọn theme dùng chung cho mọi subdomain của `ngoclb.com` (lưu ở phạm vi domain gốc), áp dụng trước khi
  trang hiển thị (không nháy); chưa chọn ⇒ theo hệ điều hành; lựa chọn lưu kiểu cũ của blog được chuyển sang; lưu trữ bị
  chặn ⇒ vẫn đổi được trong phiên, không lỗi.

**Tài liệu nền**

- **FR-024**: Constitution được sửa nguyên tắc I (redirect domain cũ tới đích cuối mới trên blog/work/about) và IV (canonical
  theo domain của từng site, RSS chỉ ở blog, structured data theo loại trang gồm ProfilePage), tăng version lên 1.1.0 kèm lý
  do.

### Key Entities

- **Site**: một trong blog / work / about — có domain, tên hiển thị (dùng trong title), mô tả, tập trang thuộc nó, có feed
  hay không, cờ cho phép index.
- **Project**: tiêu đề, slug, ngày, ảnh, technologies, link live, khối thông tin, nội dung; thuộc work; định danh thread
  bình luận cố định theo URL cũ.
- **Bài viết**: như hiện nay; thuộc blog.
- **Quy tắc redirect**: nguồn (domain + path), đích cuối (URL tuyệt đối), mã (301, hoặc 302 cho affiliate); không đích nào
  được là nguồn của quy tắc khác.
- **Hồ sơ tác giả**: tên, role, tagline, ảnh, kênh liên hệ / mạng xã hội, nhóm kỹ năng, mốc kinh nghiệm, danh sách "Uses" — một nguồn dùng chung cho header/footer/about/
  dữ liệu có cấu trúc.
- **Mục menu**: nhãn, URL tuyệt đối, site tương ứng (để đánh dấu hiện tại).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% URL cũ thuộc portfolio/project/technologies/about/contact (trên `blog.ngoclb.com` và `ngoclb.com`, gồm
  alias) trả 301 tới đích cuối trong đúng 1 bước; 0 redirect chuỗi; 0 URL đích trả 404.
- **SC-001a**: 100% URL mẫu của `luongbaongoc.com` (gốc, `www`, CV cũ, path bất kỳ, path mỗi repo app) trả 301 một bước tới
  đúng đích (about, `about/cv.pdf`, hoặc `apps.ngoclb.com/<repo>/…`); đích repo app trả 200.
- **SC-002**: 100% URL bài viết cũ vẫn hoạt động như trước khi tách (không hồi quy so với spec 001/002).
- **SC-003**: 25/25 project có trang trên work với nội dung và ảnh đầy đủ; mọi project đã có bình luận trước khi tách vẫn
  hiện đủ bình luận cũ sau khi tách.
- **SC-004**: 0 lần xuất hiện "freelancer" trong output 3 site; 100% trang có title đúng dạng `Tên · ngoclb`.
- **SC-005**: 100% trang của mỗi site có canonical và sitemap thuộc đúng domain site đó; chỉ blog có feed.
- **SC-006**: Cả 3 site giữ Core Web Vitals xanh trên mobile (LCP < 2.5s, CLS < 0.1, INP < 200ms) và không có lỗi truy cập
  mức nghiêm trọng khi kiểm tra tự động, ở cả light và dark.
- **SC-007**: Người xem chuyển giữa 3 site bằng menu trong 1 lần bấm; theme đã chọn giữ nguyên khi sang site khác (0 lần
  nháy màu sai).
- **SC-007a**: Kiểm tra live ngay sau khi ra mắt đạt SC-001 trong vòng 30 phút kể từ lúc merge.
- **SC-008**: Một thay đổi chỉ chạm nội dung bài viết không kích hoạt build lại work và about.

## Assumptions

- Project vẫn lưu trong cùng thư mục nội dung hiện tại; chỉ URL xuất bản và site chứa nó thay đổi. Slug project giữ nguyên.
- "Recent work" hiển thị 3 project (trong khoảng 2–3 đã chốt), lấy theo ngày project, từ dữ liệu cùng repo lúc build blog —
  không gọi chéo site lúc chạy.
- Project không có tag/category/series (khảo sát 2026-12-11), nên trang term của blog sau tách chỉ còn bài viết mà không mất
  term nào. Work chỉ có taxonomy technologies.
- Nội dung about mới (kể cả kỹ năng, mốc kinh nghiệm, Uses, CV) do Claude soạn bản nháp từ about hiện tại, nội dung
  `luongbaongoc.com` và thông tin đã chốt (role, tagline, Claude Code Max), không bịa sự kiện; mục không suy ra được để trống
  cho chủ site điền; chủ site duyệt trước khi merge.
- Dữ liệu GA4 dùng chung một property cho 3 site (nếu bật); bài phổ biến chỉ áp dụng cho blog.
- Lưu theme chung bằng cookie phạm vi `.ngoclb.com`; trên môi trường dev/preview (localhost, `*.pages.dev`) theme hoạt động
  theo phạm vi host hiện tại.
- Domain `ngoclb.com/` (gốc) giữ hành vi hiện tại tới spec 004; spec này chỉ đổi đích của các rule portfolio/project/
  technologies/about/contact.
- `luongbaongoc.com` hiện là custom domain của GitHub Pages (`lbngoc.github.io`, các project site kế thừa domain); chủ site
  chuyển DNS zone này về Cloudflare để gắn redirect, và gắn `apps.ngoclb.com` cho GitHub Pages. Domain chỉ được duy trì tối
  thiểu tới khi hết hạn, không cam kết gia hạn. Trang gốc `apps.ngoclb.com/` (landing danh sách app) là việc của spec sau.
- 3 Pages project và DNS cho `work.ngoclb.com`, `about.ngoclb.com` do chủ site tạo/cấu hình trên Cloudflare theo tài liệu
  spec cung cấp; project blog hiện tại được tái dùng cho site blog.
- Ảnh OG mặc định có thể dùng chung một ảnh cho cả 3 site nếu chưa có ảnh riêng.

## Đóng spec (2026-12-14)

### Đã giao (merge vào main)

- **PR #14** `feat/003-multi-site-split` — tách 1 repo thành 3 site build bằng `SITE=blog|work|about`: registry site,
  output `_site/<site>/`, template dùng chung/riêng; **work.ngoclb.com** (project `/<slug>/`, trang công nghệ, giscus);
  **about.ngoclb.com** (hồ sơ, CV PDF bằng pdfkit + font OFL, JSON-LD `Person`); widget "Recent work" trên blog; brand mới
  (role/tagline, title `· ngoclb`, footer từ profile); cookie theme dùng chung giữa subdomain; redirect 301 một bước từ
  blog và `legacy-domain` (đích tuyệt đối, host `luongbaongoc.com` → about/apps); `verify` kiểm chéo giữa các site, nhóm
  branding/nav; `check-live` theo site; workflow CI `build.yml` cho PR. Constitution 1.1.0 (mô hình 3 site).
- **Sửa khi chạy thử trên Cloudflare** (T078–T079): `_redirects` xếp rule tĩnh trước rule động (Cloudflare tính mọi rule
  sau rule động đầu tiên vào giới hạn 100 động — 28 URL bị bỏ qua trên preview); `legacy-domain` dùng bảng rule commit sẵn
  (`npm run legacy:rules` / `legacy:check`), project `ngoclb-legacy` không build; watch paths chuyển sang include.
- **Nội dung** (T071): ảnh chân dung, CarMD `current: true` + mô tả mới, khối Uses.
- **Vận hành** (T072, T073): tạo `ngoclb-work`, `ngoclb-about`, `ngoclb-legacy`; blog đổi build/output; `apps.ngoclb.com` →
  GitHub Pages (Enforce HTTPS); `ngoclb.com`, `www.ngoclb.com`, `luongbaongoc.com`, `www.luongbaongoc.com` gắn vào
  `ngoclb-legacy` (rời Netlify và hosting cũ); `SITE_INDEXING=true` cho blog/work/about (không còn noindex, GA4
  `G-R1CSXJS972` có trên cả 3 site). Repo đổi tên: `lbngoc/ngoclb.com` (site), `lbngoc/legacy.ngoclb.com` (Hugo cũ).
- **Kiểm**: `npm test` 198/198; CI `build` xanh; `check-live` production ~7 phút sau merge (SC-007a ≤ 30 phút):
  blog 425 URL, work 27, about 2, `ngoclb.com` 424, `luongbaongoc.com` 6, `www.ngoclb.com` 424, `www.luongbaongoc.com`
  6 — đều 0 lỗi.
- **Sự cố trong lúc ra mắt**: `ngoclb.com` và `luongbaongoc.com` trả 522/404 khoảng 2 giờ (gắn domain vào
  `ngoclb-legacy` trước khi project có bản deploy production; Root directory để trống) — hết khi merge. Lần sau: chỉ gắn
  domain sau khi project đã deploy production thành công.

### Chưa làm, theo dõi sau release (không chặn đóng spec)

Cột "Khi" là gợi ý.

| Task | Việc | Khi |
|------|------|-----|
| T070 | Kiểm thủ công quickstart §1–§6 trên domain thật: mobile + desktop × sáng/tối (trang chủ, project, about, listing có "Recent work"); Lighthouse mobile trang chủ 3 site (SC-006) + axe | sớm |
| T073 | Search Console: thêm property `work.ngoclb.com`, `about.ngoclb.com`, nộp `sitemap.xml` | sớm |
| T073 | Xác nhận watch paths (SC-008): commit chỉ sửa `content/posts/*` ⇒ blog build, work/about/legacy "Skipped" | lần đăng bài tới |
| — | Tắt site Netlify `ngoclb` (không còn domain nào trỏ vào) | khi đã chắc |

### Tiếp theo

- **Spec 004** (hub): trang HTML tĩnh cho `ngoclb.com` thay cho `public/index.html` hiện redirect về blog; dùng chung bảng
  rule `legacy-domain` cho mọi path còn lại.
- Trang gốc `apps.ngoclb.com/` (danh sách app) — spec sau.
