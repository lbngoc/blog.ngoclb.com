# Feature Specification: Listing list/grid, sidebar, portfolio dạng feed, bình luận thay Disqus

**Feature Branch**: `feat/002-listing-sidebar-portfolio-comments`

**Created**: 2026-12-09

**Status**: Implemented (đóng 2026-12-11, xem "Đóng spec" cuối file)

**Input**: User description: "Cải tiến giao diện blog 11ty (sau spec 001 đã merge). 4 phần: (1) Listing bài viết: hỗ trợ 2
chế độ xem list / grid, có icon toggle để chuyển (nhớ lựa chọn của người đọc, ví dụ localStorage, Alpine.js); đề xuất số
bài mỗi trang hợp lý, chia hết số cột grid (ví dụ 9 bài cho lưới 3 cột / 1 cột mobile, hoặc 12 nếu có 2 và 3 cột). (2)
Sidebar: thêm sidebar cho trang listing, tốt nhất tạo 1 layout có sidebar dùng chung cho cả listing và trang xem bài viết
(nội dung gợi ý: giới thiệu tác giả, tags/categories phổ biến, bài mới/liên quan, TOC trên trang bài); trên mobile sidebar
xuống dưới hoặc thu gọn. (3) Portfolio/project: trình bày kiểu feed bài viết Facebook — mỗi project 1 card (summary vài
dòng, ảnh/gallery bên dưới); nhấn vào mở project details trong dialog overlay (gallery/carousel ảnh). Cân nhắc gom tất cả
project vào 1 trang /project/ với deep link hash /project/#<slug> (ví dụ /project/#cheddrsuite-wordpress-theme) mở thẳng
dialog — đánh giá SEO: URL cũ /project/<slug>/ phải redirect 301 về /project/#<slug> hoặc giữ trang riêng (canonical) — cần
làm rõ ở clarify. (4) Comment: thay Disqus bằng hệ thống không/ít chi phí — ưu tiên dựa trên GitHub (giscus dùng GitHub
Discussions, hoặc utterances dùng GitHub Issues), hoặc đề xuất giải pháp tự host miễn phí trên Cloudflare (ví dụ Cloudflare
Pages Functions + D1); so sánh và chọn ở clarify; lazy-load, hỗ trợ dark mode, không ảnh hưởng CWV; xử lý comment Disqus
cũ (bỏ hay import). Giữ nguyên các ràng buộc constitution: mobile-first, dark mode, Tailwind + Alpine, DRY component,
SEO."

## Bối cảnh hiện tại (khảo sát nhánh `main` ngày 2026-12-09)

| Hạng mục | Hiện trạng |
|----------|-----------|
| Listing | Trang chủ `/` + `/page/N/`: **10 bài/trang**, chỉ có lưới card (1 → 2 → 3 cột); 30 bài ⇒ 3 trang. Trang term (`/tags/x/`, `/categories/x/`…) cùng kiểu lưới, không phân trang, trộn bài + project |
| Sidebar | Trang chủ, trang term: không có. Trang bài: cột phải chỉ có TOC (từ `lg`) |
| Portfolio | `/portfolio/` (200): lưới 25 project, lọc theo technology. `/project/` 301 → `/portfolio/`. Mỗi project có trang riêng `/project/<slug>/` (200, trong sitemap, có alias cũ trỏ vào) |
| Project | Front matter `title`, `date`, `preview` (link live), `images` (1–n ảnh), `technologies`; nội dung 1–vài đoạn |
| Bình luận | Disqus `ngoclb`, bấm "Show comments" mới tải, tra thread theo URL cũ `https://ngoclb.com<path>`; trusted domain `blog.ngoclb.com` chưa xác nhận (follow-up spec 001) |

## Clarifications

### Session 2026-12-09

- Q: URL của project và link chia sẻ mở thẳng hộp thoại xử lý thế nào? → A: Giữ trang riêng `/project/<slug>/` (200,
  canonical chính nó, trong sitemap, dùng chung nội dung với hộp thoại); trên portfolio, mở hộp thoại thì địa chỉ đổi
  thành `/project/<slug>/`, đóng thì về `/portfolio/` — không dùng hash, không redirect.
- Q: Hệ thống bình luận thay Disqus? → A: giscus (GitHub Discussions, đăng nhập GitHub).
- Q: Bình luận Disqus cũ? → A: Import vào hệ thống mới; mỗi bình luận cũ đăng dưới một tài khoản bot, ghi rõ tên tác giả
  gốc và ngày gốc, giữ quan hệ trả lời.
- Q: Sidebar gồm những khối nào? → A: Bỏ thẻ tác giả và portfolio teaser. Listing: categories (đủ, kèm số bài), series
  (chỉ hiện khi có), bài phổ biến (theo lượt xem GA4, xem Q kế tiếp), top tags (≥ 3 bài). Trang bài: mục lục + tiến độ series + chia sẻ,
  cùng nằm trong vùng bám; bài liên quan chuyển xuống cuối bài. Nút chia sẻ dùng icon thay cho chữ.
- Q: "Bài nổi bật" lấy từ đâu? → A: Thay cờ `featured` tự đánh bằng **bài phổ biến** lấy từ lượt xem Google Analytics 4;
  số liệu được lấy định kỳ thành một file dữ liệu snapshot trong repo (job hằng tuần, chỉ commit khi đổi), build đọc file
  này — build không gọi GA. `featured: true` vẫn được giữ làm cờ ghim tuỳ chọn, đứng đầu danh sách.

### Session 2026-12-10 (sau PR #4, góp ý giao diện portfolio)

- Q: Nút "Live preview" trên card? → A: Không làm nổi bật: chuyển thành link phụ nhỏ (icon + "Live site") ở hàng meta của
  card, cùng màu và bo góc với các chip khác; ưu tiên giữ người đọc trên trang (đọc tóm tắt, xem ảnh).
- Q: Bố cục chi tiết project (hộp thoại + trang riêng)? → A: Xem nhanh trong một màn hình: desktop chia 2 cột kiểu
  Facebook (ảnh trái, thông tin + nội dung phải, cột phải tự cuộn nếu dài); mobile xếp dọc với ảnh giới hạn chiều cao;
  co giãn theo dữ liệu (không ảnh ⇒ một cột chữ; nội dung ngắn ⇒ cột phải không kéo dài vô ích).
- Q: Làm dày nội dung project? → A: Thêm các trường có cấu trúc (summary, type, role, client/industry, status, highlights)
  để trang chi tiết có khối "Project info"; Claude soạn **bản nháp** chỉ từ dữ liệu sẵn có (mô tả, công nghệ, năm, link),
  không bịa sự kiện (vai trò, khách hàng, số liệu); trường không suy ra được để trống cho chủ site điền; chủ site duyệt
  trước khi merge.
- Q: Khối giới thiệu "ngoclb / Fullstack Developer and Freelancer" ở trang chủ? → A: Bỏ; "Latest posts" thành `h1` hiển
  thị của trang chủ; tagline vẫn ở `<title>`, meta description, JSON-LD.
- Q: Sắp xếp portfolio? → A: Timeline theo năm (mới nhất trước), có thanh nhảy năm, kết hợp bộ lọc công nghệ; cuối timeline
  có dòng "More recent work" trỏ LinkedIn + GitHub.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Đọc lướt danh sách bài theo kiểu mình thích (Priority: P1)

Người đọc vào trang chủ hoặc trang một tag/category, chọn xem dạng **lưới** (card ảnh, nhiều cột) để lướt nhanh bằng
mắt, hoặc dạng **danh sách** (mỗi bài một hàng: ảnh nhỏ, tiêu đề, ngày, tóm tắt) để đọc tóm tắt nhiều hơn. Lựa chọn được
nhớ khi sang trang 2, sang trang tag, hay quay lại hôm sau.

**Why this priority**: Listing là trang được xem nhiều nhất sau trang bài; đây là thay đổi nhỏ, độc lập, giao giá trị
ngay.

**Independent Test**: Mở `/`, bấm chuyển sang danh sách, sang `/page/2/` và `/tags/<x>/`, tải lại trình duyệt — vẫn là
danh sách; bấm về lưới — các trang khác cũng về lưới.

**Acceptance Scenarios**:

1. **Given** người đọc lần đầu vào trang chủ, **When** trang tải, **Then** bài hiển thị ở chế độ mặc định (lưới) và có
   nút chuyển chế độ hiển thị rõ trạng thái hiện tại (biểu tượng + nhãn cho trình đọc màn hình).
2. **Given** đang ở chế độ lưới, **When** bấm nút chuyển sang danh sách, **Then** bố cục đổi ngay tại chỗ, không tải lại
   trang, không nhảy vị trí cuộn bất thường.
3. **Given** người đọc đã chọn danh sách, **When** mở trang listing khác hoặc quay lại sau khi đóng trình duyệt, **Then**
   trang hiển thị ngay ở chế độ danh sách, không nháy chế độ lưới trước.
4. **Given** màn hình mobile (≤ 640px), **When** xem ở chế độ lưới, **Then** card xếp 1 cột; ở chế độ danh sách, ảnh
   nhỏ nằm cạnh tiêu đề, không tràn ngang.
5. **Given** trang chủ có nhiều bài, **When** xem ở lưới 2 hoặc 3 cột, **Then** hàng cuối của mỗi trang đầy đủ (trừ trang
   cuối cùng).
6. **Given** trình duyệt tắt JavaScript hoặc chặn lưu trữ cục bộ, **When** mở listing, **Then** bài vẫn hiển thị đầy đủ ở
   chế độ mặc định.

---

### User Story 2 - Thấy lối đi tiếp ở cạnh nội dung (Priority: P1)

Người đọc ở trang listing thấy một cột phụ (sidebar) với các category, series, bài được đọc nhiều và tag phổ biến để tìm chủ đề
khác; ở trang bài, cột phụ giữ mục lục, tiến độ series và nút chia sẻ luôn trong tầm mắt khi cuộn, còn bài liên quan nằm ở
cuối bài. Trên điện thoại, cột phụ không chen trước nội dung chính.

**Why this priority**: Tăng số trang/phiên; cùng một bố cục dùng chung cho listing và bài nên làm
trước để các phần sau (portfolio, bình luận) gắn vào.

**Independent Test**: Mở `/`, `/tags/<x>/`, một bài có heading và một bài không heading ở 320px, 768px, 1440px, sáng và
tối; kiểm thứ tự nội dung, các khối sidebar, link trong sidebar trả 200.

**Acceptance Scenarios**:

1. **Given** màn hình desktop (≥ 1024px), **When** mở trang chủ hoặc trang term, **Then** sidebar nằm cạnh danh sách bài,
   gồm: categories (kèm số bài, đánh dấu category đang xem), series (nếu có), bài phổ biến, top tags.
2. **Given** màn hình desktop, **When** mở trang bài, **Then** sidebar gồm mục lục (nếu bài có heading, giữ nguyên hành vi
   đánh dấu mục đang đọc), tiến độ series (nếu bài thuộc series) và hàng icon chia sẻ, cả khối bám theo khi cuộn; bài liên
   quan hiển thị ở cuối bài, trước khu bình luận.
3. **Given** màn hình mobile, **When** mở trang listing, **Then** danh sách bài hiển thị trước; sau đó (trên footer) chỉ có
   categories và series dạng thu gọn được. **When** mở trang bài, **Then** không có sidebar lặp ở cuối trang: mục lục ở đầu
   bài dạng thu gọn như hiện nay, chia sẻ và bài liên quan ở cuối bài.
4. **Given** bài không có tag chung với bài nào khác, **When** xem khối bài liên quan, **Then** khối hiển thị bài cùng
   category hoặc bài mới nhất, không để trống; bài đang xem không tự liệt kê chính nó.
5. **Given** chưa có series nào có ≥ 2 bài công khai, **When** mở trang listing, **Then**
   khối series không hiển thị (không khối rỗng).
7. **Given** snapshot lượt xem có dữ liệu, **When** mở trang listing, **Then** khối "Popular posts" liệt kê tối đa 5 bài
   được xem nhiều nhất trong 90 ngày gần nhất (bài ghim `featured` đứng đầu); **Given** snapshot trống/thiếu, **Then** khối
   chỉ hiện bài ghim, không có bài ghim thì ẩn.
6. **Given** nút chia sẻ, **When** xem trên trang bài, **Then** mỗi kênh (X, Facebook, LinkedIn, sao chép link) là một icon
   có nhãn truy cập và tooltip; bấm sao chép thì icon đổi trạng thái "đã chép" trong chốc lát.

---

### User Story 3 - Lướt portfolio như một bảng tin (Priority: P2)

Khách (nhà tuyển dụng, khách hàng tiềm năng) mở portfolio và cuộn qua các project như cuộn bảng tin mạng xã hội: mỗi
project một card gồm tên, năm, công nghệ, vài dòng mô tả và ảnh/gallery bên dưới. Bấm vào card mở chi tiết project trong
một hộp thoại phủ màn hình với trình xem ảnh lật qua lại; đóng hộp thoại là quay lại đúng vị trí trong bảng tin. Có thể
gửi cho người khác một link mở thẳng chi tiết project.

**Why this priority**: Nâng cấp trình bày năng lực tác giả; phụ thuộc quyết định URL/SEO nên xếp sau listing và sidebar.

**Independent Test**: Mở trang portfolio trên mobile và desktop, cuộn hết 25 project, mở/đóng hộp thoại bằng chuột, bàn
phím và cử chỉ vuốt; dán link chi tiết của một project vào tab mới; kiểm mọi URL `/project/<slug>/` cũ.

**Acceptance Scenarios**:

1. **Given** trang portfolio, **When** mở, **Then** thấy 25 project xếp một cột kiểu bảng tin (mới nhất trước), mỗi card
   có tên, năm, công nghệ, tóm tắt tối đa ~3 dòng và ảnh đầu tiên (project nhiều ảnh hiện dạng lưới ảnh thu gọn kèm "+N").
2. **Given** bộ lọc technology hiện có, **When** chọn một technology, **Then** bảng tin chỉ còn các project dùng công nghệ
   đó.
3. **Given** một card, **When** bấm vào card (hoặc nhấn Enter khi card được focus), **Then** hộp thoại mở với tên, năm,
   công nghệ, link live preview, mô tả đầy đủ và trình xem ảnh (ảnh lớn, nút trước/sau, chỉ số `2/5`, vuốt trên mobile,
   phím ← → trên desktop).
4. **Given** hộp thoại đang mở, **When** nhấn Esc, bấm nút đóng, bấm ra ngoài vùng nội dung, hoặc bấm Back của trình
   duyệt, **Then** hộp thoại đóng, focus trở về card đã mở, vị trí cuộn bảng tin giữ nguyên.
5. **Given** hộp thoại đang mở, **When** người đọc sao chép địa chỉ trên thanh trình duyệt và mở ở tab mới, **Then** trang
   portfolio tải và mở thẳng hộp thoại của đúng project đó.
6. **Given** một URL project cũ `/project/<slug>/` (từ Google, backlink, alias), **When** truy cập, **Then** người đọc thấy
   chi tiết đúng project đó, không 404, không chuỗi chuyển hướng nhiều bước — trang riêng của project trả 200 (FR-016).
7. **Given** JavaScript bị tắt, **When** bấm vào card, **Then** người đọc vẫn tới được chi tiết project (trang/khối nội dung
   tĩnh), không bị kẹt.

---

### User Story 4 - Bình luận mà không phải chịu Disqus (Priority: P2)

Người đọc cuối bài thấy khu bình luận nhẹ, theo đúng chế độ sáng/tối của site, không quảng cáo, không theo dõi bên thứ ba;
đăng bình luận bằng tài khoản GitHub. Chủ site không trả phí và quản lý (duyệt, xoá) bình luận
được.

**Why this priority**: Disqus nặng, có quảng cáo/theo dõi và hiện còn chưa chạy được trên domain mới (follow-up spec 001);
nhưng bình luận ít được dùng hơn đọc và duyệt bài nên xếp P2.

**Independent Test**: Mở một bài, cuộn tới cuối, kiểm khu bình luận chỉ tải khi tới gần, theo theme, đổi theme khi bấm
chuyển sáng/tối; đăng một bình luận thử, thấy nó hiển thị; đo hiệu năng trang trước/sau.

**Acceptance Scenarios**:

1. **Given** người đọc mở bài, **When** chưa cuộn tới gần cuối bài, **Then** không có tài nguyên nào của hệ thống bình luận
   được tải.
2. **Given** người đọc cuộn tới gần khu bình luận (hoặc bấm "Show comments"), **When** khu bình luận tải, **Then** nó hiển
   thị theo chế độ sáng/tối hiện tại và không làm dịch chuyển bố cục phần đã đọc.
3. **Given** khu bình luận đã tải, **When** người đọc chuyển sáng/tối, **Then** khu bình luận đổi theo mà không tải lại
   trang.
4. **Given** người đọc có tài khoản đăng nhập được với hệ thống đã chọn, **When** gửi bình luận, **Then** bình luận gắn với
   đúng bài (theo đường dẫn bài, bền vững nếu sau này đổi domain/tiêu đề) và hiển thị cho người khác.
5. **Given** bài từng có bình luận Disqus, **When** xem khu bình luận, **Then** thấy các bình luận cũ (đã nhập) với tên tác giả gốc, ngày gốc và quan hệ trả lời,
   và có thể trả lời tiếp.
6. **Given** dịch vụ bình luận không tải được (mạng, bị chặn), **When** người đọc tới cuối bài, **Then** thấy thông báo ngắn
   kèm link thay thế, bài không bị vỡ bố cục.

---

### Edge Cases

- Đổi số bài/trang làm đổi số trang `/page/N/` ⇒ mọi `/page/N/` từng tồn tại (hiện `/page/2/`, `/page/3/`) vẫn trả 200
  hoặc 301 về trang hợp lệ; không 404.
- Trang term chỉ có 1–2 mục ⇒ lưới không kéo giãn card bất thường; chế độ danh sách vẫn đẹp.
- Trang term trộn bài + project (vd. `/technologies/php/`) ⇒ cả hai loại card đều theo chế độ list/grid đã chọn.
- Bài trong snapshot đã bị xoá/đổi slug/chuyển nháp ⇒ bị bỏ khỏi khối Popular, không sinh link gãy; build cảnh báo.
- Job lấy số liệu lỗi (hết hạn khoá, API lỗi) ⇒ job báo lỗi, snapshot cũ giữ nguyên, site không bị ảnh hưởng.
- Bài/project không có ảnh đại diện ⇒ card ở cả hai chế độ dùng ảnh/placeholder mặc định, giữ kích thước, không CLS.
- Lưu trữ cục bộ bị chặn (chế độ riêng tư) ⇒ nút chuyển vẫn hoạt động trong phiên, chỉ không nhớ.
- Bài không có heading ⇒ sidebar bài không có khối mục lục, chỉ còn series/chia sẻ; không để khoảng trống.
- Bài rất dài, sidebar ngắn ⇒ mục lục bám theo khi cuộn nhưng không che footer.
- Project chỉ có 1 ảnh ⇒ trình xem ảnh ẩn nút trước/sau và chỉ số; project không có ảnh ⇒ card chỉ chữ.
- Link chi tiết project trỏ slug không tồn tại ⇒ trang portfolio mở bình thường, không lỗi, không hộp thoại trống.
- Mở hộp thoại project rồi chọn bộ lọc technology khác ⇒ trạng thái không mâu thuẫn (đóng hộp thoại hoặc khoá lọc khi mở).
- Ảnh trong trình xem có kích thước khác nhau ⇒ khung giữ tỉ lệ ổn định, không nhảy khi lật.
- Hộp thoại mở trên mobile ⇒ chiếm toàn màn hình, khoá cuộn nền, nút đóng luôn trong tầm với ngón cái.
- Người đọc không có/không muốn dùng tài khoản của hệ thống bình luận ⇒ vẫn đọc được bình luận, chỉ không gửi được.
- Bình luận rác/không phù hợp ⇒ chủ site ẩn/xoá được; spec không yêu cầu kiểm duyệt trước.
- Preview `*.pages.dev` (PR) ⇒ giscus không chạy (origin không được phép); khu bình luận hiện thông báo kèm link sang
  GitHub Discussions; không thể tạo thread hay bình luận từ preview.
- Mở trực tiếp `/project/<slug>/` rồi bấm "Back to portfolio" ⇒ tới bảng tin bình thường; mở hộp thoại rồi tải lại trang
  ⇒ thấy trang riêng project (không lỗi).
- Bình luận Disqus cũ của URL alias (vd. bài có nhiều URL cũ) ⇒ gộp vào thread của URL chuẩn.
- Bình luận Disqus có HTML/ảnh/link ⇒ chuyển thành Markdown an toàn, giữ link.

## Requirements *(mandatory)*

### Functional Requirements

**Listing (list / grid)**

- **FR-001**: Mọi trang danh sách bài (trang chủ + `/page/N/`, trang từng term của category/tag/series/technology/author)
  MUST hỗ trợ hai chế độ hiển thị: **lưới** (card ảnh lớn, 1 cột mobile → 2 cột tablet → 3 cột desktop) và **danh sách**
  (mỗi mục một hàng: ảnh thu nhỏ, tiêu đề, ngày, thời gian đọc, tóm tắt, tag).
- **FR-002**: Mỗi trang danh sách MUST có một nút chuyển chế độ bằng biểu tượng, dùng được bằng bàn phím, có nhãn truy cập
  và trạng thái được chọn (`aria-pressed` hoặc tương đương).
- **FR-003**: Lựa chọn chế độ MUST được nhớ trên thiết bị của người đọc, áp dụng cho mọi trang danh sách và lần ghé sau,
  áp dụng trước lần vẽ đầu tiên (không nháy chế độ sai, CLS < 0.1). Không có lựa chọn ⇒ mặc định lưới. Không lưu được ⇒
  chỉ nhớ trong phiên.
- **FR-004**: Trang chủ MUST hiển thị **12 bài/trang** (chia hết cho 1, 2, 3 cột ⇒ hàng cuối luôn đầy ở mọi breakpoint,
  trừ trang cuối). Số bài/trang MUST cấu hình ở một chỗ.
- **FR-004a**: Trang chủ MUST không còn khối giới thiệu (avatar + tên site + tagline); tiêu đề "Latest posts" MUST là `h1`
  hiển thị (trang `/page/N/` cũng vậy). Tên và tagline vẫn có trong `<title>`, meta description và JSON-LD `WebSite`.
- **FR-005**: Mọi URL `/page/N/` từng xuất bản MUST không 404 sau khi đổi số bài/trang (200 nếu còn trang đó, ngược lại 301
  về trang cuối hợp lệ).
- **FR-006**: Hai chế độ MUST dùng chung một nguồn dữ liệu card và một bộ thành phần giao diện (biến thể của cùng một card,
  không nhân đôi template), áp dụng cho cả card bài và card project trong trang term.

**Bố cục có sidebar**

- **FR-007**: Site MUST có một bố cục "nội dung + sidebar" dùng chung cho trang danh sách bài và trang bài; các khối sidebar
  là thành phần độc lập, bật/tắt theo loại trang.
- **FR-008**: Sidebar trang danh sách MUST gồm, theo thứ tự: (1) **Categories** — mọi category kèm số bài, đánh dấu
  category đang xem; (2) **Series** — các series có ≥ 2 bài công khai kèm số phần, ẩn khi không có (hiện chỉ có series
  "Themes Guide" của một bài nháp ⇒ khối ẩn); (3) **Popular posts** — tối đa 5 bài: bài ghim `featured: true`
  (nếu có) đứng đầu, phần còn lại theo lượt xem từ snapshot (FR-008a), không trùng; ẩn khi không có bài nào; (4) **Top tags** — tối đa ~10 tag có ≥ 3 bài, kèm số bài, và link "All tags" tới trang danh
  sách tag. Không có thẻ tác giả, không có teaser portfolio. Tổng số link trong sidebar SHOULD ≤ 30.
- **FR-008a**: Lượt xem bài MUST được lấy từ Google Analytics 4 (property của site) thành một **snapshot** dữ liệu lưu trong
  repo, cập nhật định kỳ (mặc định hằng tuần) bằng một job tự động chỉ commit khi thứ hạng đổi — commit đó kích hoạt deploy.
  Build và bản preview MUST chỉ đọc snapshot, không gọi GA, không cần thông tin xác thực; thiếu/hỏng snapshot ⇒ build vẫn
  thành công, khối Popular rơi về bài ghim. Snapshot chỉ chứa số liệu tổng hợp theo đường dẫn (path, lượt xem, khoảng thời
  gian, thời điểm lấy) — không dữ liệu cá nhân. Quy tắc: cửa sổ 90 ngày gần nhất; chỉ tính trang bài công khai; chuẩn hoá
  path (dấu `/` cuối, bỏ query/hash, gộp alias/URL cũ về URL chuẩn); bỏ bài nháp và trang không phải bài. Thông tin xác thực
  GA (tài khoản dịch vụ chỉ đọc) chỉ nằm trong secret của job, không trong repo. Job MUST chạy tay được (kể cả local, chế độ
  chạy thử in kết quả không ghi file).
- **FR-009**: Sidebar trang bài MUST là một vùng bám theo khi cuộn gồm: mục lục (giữ hành vi hiện tại: cấp 2–3, đánh dấu
  mục đang đọc; tự cuộn trong khung khi dài hơn màn hình; ẩn khi bài không có heading), tiến độ series (khi bài thuộc series
  có ≥ 2 bài: "Phần x/n" + link phần trước/sau), hàng icon chia sẻ + nút về đầu trang. Không có thẻ tác giả.
- **FR-009a**: Cuối bài (sau tag/chia sẻ, trước khu bình luận) MUST có khối **bài liên quan**: 3 bài dạng card, ưu tiên nhiều
  tag chung, rồi cùng category, rồi mới nhất; không gồm chính bài đó và bài cùng series đã liệt kê trong bài; luôn đủ 3 bài
  (khi site có ≥ 4 bài).
- **FR-009b**: Nút chia sẻ (cuối bài và trong sidebar) MUST dùng icon cho từng kênh — X, Facebook, LinkedIn, sao chép link —
  thay cho chữ; mỗi icon có nhãn truy cập (`aria-label`) và tooltip, vùng bấm ≥ 44×44px trên mobile, theo sáng/tối; nút sao
  chép đổi icon/nhãn thành "Copied" trong ~2 giây. Trên thiết bị hỗ trợ chia sẻ gốc của hệ điều hành, MAY thêm một icon
  "Share…" mở bảng chia sẻ hệ thống. Icon là SVG nội tuyến, không tải font/script bên thứ ba.
- **FR-010**: Dưới breakpoint desktop, sidebar trang danh sách MUST nằm sau nội dung chính (trước footer), chỉ giữ
  categories và series, dạng thu gọn được; trang bài không lặp sidebar ở cuối — mục lục vẫn ở đầu bài dạng thu gọn như hiện
  nay, chia sẻ và bài liên quan đã nằm cuối bài. Thứ tự DOM MUST đặt nội dung chính trước sidebar (đọc bằng trình đọc màn hình, SEO).
- **FR-011**: Thêm sidebar MUST không làm giảm độ rộng cột đọc của bài dưới mức đọc thoải mái (~65–75 ký tự/dòng) và không
  làm trang tràn ngang ở 320px.

**Portfolio dạng bảng tin + hộp thoại**

- **FR-012**: Trang portfolio MUST trình bày 25 project dạng bảng tin một cột (độ rộng vừa đọc trên desktop), mới nhất
  trước; mỗi card gồm tên, năm, công nghệ (link trang technology), tóm tắt tối đa ~3 dòng, ảnh/gallery xem trước (1 ảnh:
  ảnh lớn; ≥ 2 ảnh: lưới thu gọn tối đa 3–4 ô, ô cuối hiện "+N"). Link live preview (nếu có) MUST là link phụ, không phải
  nút nổi bật: icon + chữ "Live site" cỡ nhỏ ở hàng meta (cạnh năm), màu chữ phụ, cùng bo góc/khoảng đệm với chip của card,
  mở tab mới; không có nền màu primary.
- **FR-013**: Bộ lọc theo technology hiện có MUST giữ nguyên chức năng trên bảng tin.
- **FR-013a**: Bảng tin portfolio MUST nhóm project theo **năm** (mới nhất trước) dạng timeline: mỗi nhóm có tiêu đề năm
  (`h2`) kèm số project, dính khi cuộn, đường kẻ dọc nối các card; tiêu đề card là `h3`; năm không lặp lại trong hàng meta
  của card. Có thanh nhảy năm (desktop: cột trái dính; mobile: hàng cuộn ngang dưới bộ lọc) đánh dấu năm đang xem. Khi lọc
  theo công nghệ, nhóm năm không còn project và mục tương ứng trên thanh nhảy năm MUST ẩn, số đếm cập nhật theo bộ lọc. Cuối
  timeline MUST có dòng "More recent work" kèm link LinkedIn và GitHub (lấy từ `site.social`).
- **FR-014**: Bấm card MUST mở hộp thoại chi tiết project: tên, năm, công nghệ, nút live preview (nếu có), mô tả đầy đủ,
  trình xem ảnh (ảnh lớn, trước/sau, chỉ số, vuốt, phím mũi tên, mở đúng ảnh được bấm trong gallery). Hộp thoại MUST đạt
  chuẩn hộp thoại truy cập được: giữ focus bên trong, đóng bằng Esc/nút đóng/bấm nền, trả focus về card, khoá cuộn nền,
  toàn màn hình trên mobile.
- **FR-014a**: Bố cục chi tiết project (dùng chung cho hộp thoại và trang riêng) MUST cho xem nhanh trong **một màn hình**:
  - Desktop (≥ 1024px): 2 cột — trái là trình xem ảnh (~60%, ảnh vừa khung, không cắt, không vượt chiều cao màn hình),
    phải là tên, năm, chip công nghệ, khối "Project info", tóm tắt, nội dung, link live site; cột phải tự cuộn khi dài, cột
    ảnh đứng yên. Ở 1366×768 và 1440×900, tên + tóm tắt + ảnh đầu tiên hiện đủ mà không cần cuộn.
  - Mobile/tablet: xếp dọc, ảnh trước với chiều cao tối đa ~45% màn hình, thông tin ngay dưới (tên + tóm tắt thấy được
    không cần cuộn ở 375×667).
  - Co giãn theo dữ liệu: không có ảnh ⇒ một cột chữ độ rộng đọc; ảnh dọc/chụp cả trang ⇒ ảnh vừa chiều cao khung và có
    nút "Open full image" (tab mới); nội dung ngắn ⇒ cột phải căn trên, không kéo giãn.
  - Hộp thoại desktop có chiều cao tối đa ~90% màn hình và rộng tối đa ~72rem.
- **FR-014b**: Project MUST hỗ trợ các trường tuỳ chọn để làm dày nội dung: `summary` (1–2 câu), `type` (vd. "WordPress
  theme", "Mobile app"), `role`, `client` hoặc `industry`, `status` (`live` | `offline` | `archived`), `highlights` (2–5
  gạch đầu dòng). Trường có giá trị hiển thị trong khối "Project info" (danh sách thuật ngữ) và danh sách highlights; trường
  trống thì ẩn, không hiện nhãn rỗng. `status: offline`/`archived` ⇒ không hiện link live site.
- **FR-015**: Mỗi project MUST có một địa chỉ chia sẻ được mở thẳng chi tiết project đó; mở/đóng hộp thoại MUST cập nhật địa
  chỉ và nút Back của trình duyệt đóng hộp thoại (không rời trang).
- **FR-016**: Mỗi project MUST giữ trang riêng `/project/<slug>/` (200, canonical chính nó, có trong sitemap, dữ liệu có
  cấu trúc `CreativeWork`), hiển thị cùng nội dung và trình xem ảnh như hộp thoại (một nguồn thành phần, không nhân đôi
  template). Trên trang portfolio, mở hộp thoại MUST đổi địa chỉ thành `/project/<slug>/` (không tải lại trang), đóng hộp
  thoại MUST trả địa chỉ về `/portfolio/`; mở trực tiếp `/project/<slug>/` (link chia sẻ, tải lại, tìm kiếm) MUST hiển thị
  trang riêng đó. Không dùng địa chỉ hash và không thêm redirect cho project.
- **FR-017**: Trang portfolio MUST tiếp tục ở `/portfolio/` (200) và `/project/` tiếp tục 301 → `/portfolio/`, mọi alias cũ của project MUST vẫn tới đúng project trong một bước.
- **FR-018**: Ảnh trong bảng tin MUST lazy-load (trừ ảnh card đầu), ảnh lớn trong trình xem chỉ tải khi hộp thoại mở/lật
  tới; dữ liệu có cấu trúc của project (`CreativeWork`) và của trang portfolio (`CollectionPage`/`ItemList`) MUST giữ.

**Bình luận**

- **FR-019**: Site MUST thay Disqus bằng giscus (thread lưu ở GitHub Discussions của một kho công khai, người bình luận
  đăng nhập GitHub; có trả lời lồng và reaction; không quảng cáo; chi phí 0). Người không đăng nhập vẫn đọc được bình
  luận.
- **FR-020**: Khu bình luận MUST chỉ tải tài nguyên khi người đọc cuộn tới gần cuối bài hoặc bấm mở; MUST không ảnh hưởng
  LCP/CLS/INP của trang (giữ chỗ cố định, tải sau tương tác/viewport).
- **FR-021**: Khu bình luận MUST theo chế độ sáng/tối của site lúc tải và khi người đọc chuyển chế độ.
- **FR-022**: Mỗi thread bình luận MUST gắn với đường dẫn bài (`/:year/:month/:slug/`), không phụ thuộc domain hay tiêu đề;
  bản preview của pull request MUST không tạo thread
  hay bình luận (giscus chỉ cho phép origin production và localhost).
- **FR-023**: Cấu hình hệ thống bình luận (định danh kho/kênh, bật/tắt) MUST nằm trong dữ liệu site; tắt cấu hình ⇒ không
  hiển thị khu bình luận, build vẫn thành công. Mọi mã Disqus MUST được gỡ.
- **FR-024**: Bình luận Disqus cũ MUST được nhập vào thread giscus của đúng bài (ánh xạ URL Disqus `ngoclb.com/<path>` →
  đường dẫn bài mới): mỗi bình luận đăng dưới một tài khoản bot, nội dung ghi rõ tên tác giả gốc, ngày gốc và nhãn "imported
  from Disqus", giữ quan hệ trả lời (trả lời lồng vào bình luận cha; cấp sâu hơn giscus hỗ trợ ⇒ gộp vào cấp trả lời và trích
  dẫn người được trả lời), giữ thứ tự thời gian. Bình luận đã xoá/đánh dấu spam trong Disqus MUST bị bỏ. Việc nhập MUST chạy
  lại được mà không tạo bản trùng, và có chế độ chạy thử liệt kê kết quả trước khi ghi. Bài từng có bình luận mà không ánh xạ
  được ⇒ báo cáo rõ, không âm thầm bỏ.

**Chung**

- **FR-025**: Mọi thành phần mới (nút chuyển chế độ, card danh sách, sidebar, bảng tin, hộp thoại, trình xem ảnh, khu bình
  luận) MUST có giao diện sáng và tối, đạt WCAG 2.1 AA, dùng được từ 320px tới 1440px+.
- **FR-026**: Tương tác mới MUST dùng cùng thư viện tương tác nhẹ đã có của site, không thêm framework UI; nội dung chính
  (bài, card, chi tiết project) MUST đọc được khi tắt JavaScript.
- **FR-027**: Kiểm tra URL của build (danh mục URL cũ, link nội bộ) MUST tiếp tục đạt 0 lỗi sau thay đổi; danh mục được cập
  nhật nếu FR-005 đổi trạng thái mong đợi của URL nào.

### Key Entities

- **Tuỳ chọn hiển thị (View preference)**: chế độ `grid` | `list`, lưu trên thiết bị người đọc, áp dụng mọi trang danh sách.
- **Khối sidebar (Sidebar widget)**: loại (categories, series, bài phổ biến, top tags, mục lục, tiến độ series, chia sẻ), áp dụng cho loại trang
  nào, dữ liệu nguồn.
- **Bài liên quan (Related posts)**: 3 bài tính lúc build từ tag/category chung, loại trừ chính bài và bài cùng series;
  hiển thị cuối bài.
- **Bài ghim (Featured flag)**: trường tuỳ chọn `featured: true` trong front matter bài; bài ghim luôn đứng đầu khối Popular.
- **Snapshot lượt xem (Popular snapshot)**: danh sách {path chuẩn, lượt xem} + khoảng thời gian + thời điểm lấy; nguồn GA4;
  cập nhật bằng job định kỳ.
- **Project** (đã có): thêm tóm tắt dùng cho card (lấy từ đoạn đầu mô tả nếu không khai báo riêng), danh sách ảnh cho
  gallery; địa chỉ chia sẻ = trang riêng `/project/<slug>/`; các trường tuỳ chọn `type`, `role`, `client`/`industry`,
  `status`, `highlights` (FR-014b).
- **Thread bình luận (Comment thread)**: một discussion giscus/bài, định danh = đường dẫn bài.
- **Bình luận nhập (Imported comment)**: ID Disqus gốc (chống trùng khi chạy lại), URL Disqus gốc, bài đích, tên tác giả gốc,
  ngày gốc, nội dung (Markdown), bình luận cha.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Lựa chọn list/grid được giữ ở 100% trang danh sách và sau khi tải lại/mở lại trình duyệt; 0 lần nháy sai chế
  độ khi tải trang (CLS trang danh sách < 0.1).
- **SC-002**: Ở breakpoint 2 và 3 cột, mọi trang danh sách trang chủ (trừ trang cuối) có hàng cuối đầy.
- **SC-003**: Sidebar có mặt ở 100% trang danh sách và trang bài; mọi link trong sidebar trả 200; 0 khối rỗng; 100% trang
  bài có khối bài liên quan 3 bài; ở 320px không có tràn
  ngang và nội dung chính đứng trước sidebar.
- **SC-004**: 25/25 project hiển thị trên bảng tin; 25/25 địa chỉ chia sẻ mở đúng hộp thoại project; 100% URL
  `/project/<slug>/` và alias cũ trả 200 hoặc 301 một bước tới nội dung đúng project.
- **SC-004a**: Ở 1440×900 và 375×667, mở chi tiết của 25/25 project đều thấy tên, tóm tắt và ảnh đầu tiên mà không cần
  cuộn; 25/25 project có `summary` đã được chủ site duyệt.
- **SC-005**: Hộp thoại project thao tác được hoàn toàn bằng bàn phím (mở, lật ảnh, đóng, focus trả về card) và vượt kiểm
  tra truy cập tự động không lỗi nghiêm trọng.
- **SC-006**: Trang bài trước khi cuộn tới khu bình luận tải 0 byte từ hệ thống bình luận; điểm Lighthouse mobile
  Performance của trang bài không giảm so với trước thay đổi và vẫn ≥ 90; LCP < 2.5s, CLS < 0.1, INP < 200ms.
- **SC-007**: Người đọc đăng được một bình luận và thấy nó hiển thị trong ≤ 1 phút; chi phí vận hành bình luận hằng tháng
  = 0.
- **SC-008**: 0 tham chiếu tới Disqus còn trong trang xuất bản; 100% bình luận Disqus hợp lệ (không xoá/spam) của mọi bài
  từng có bình luận đã được nhập vào thread đúng bài, khớp số lượng với bản export.
- **SC-009**: Kiểm tra URL của build: 0 lỗi 404/5xx/chuỗi redirect trên toàn danh mục URL cũ.
- **SC-010**: Mọi trang thay đổi dùng được ở 320px và 1440px, sáng và tối, đạt Lighthouse Accessibility ≥ 90.

## Assumptions

- Ràng buộc nền tảng (Eleventy, Nunjucks, TailwindCSS, Alpine.js, eleventy-img, Cloudflare Pages) giữ như constitution;
  spec này không đổi nền tảng.
- Mặc định chế độ hiển thị là lưới (giữ giao diện hiện tại cho người đọc mới).
- 12 bài/trang được chọn thay vì 9 vì lưới có cả 2 cột (tablet) lẫn 3 cột (desktop); với 30 bài hiện có vẫn ra 3 trang
  (12/12/6) nên `/page/2/`, `/page/3/` giữ 200.
- Trang term không phân trang (số mục mỗi term nhỏ); chỉ thêm chế độ list/grid và sidebar.
- Breakpoint hiện sidebar cạnh nội dung là desktop (≥ 1024px), khớp breakpoint TOC hiện tại.
- Các trang khác (about, 404, danh sách taxonomy, portfolio) không bắt buộc dùng bố cục sidebar; portfolio dùng bố cục bảng
  tin riêng.
- GA4 đã chạy trên `blog.ngoclb.com` từ khi ra mắt (spec 001, FR-028); dữ liệu những tuần đầu còn ít nên thứ hạng có thể
  chưa ổn định — chấp nhận được. Dữ liệu UA cũ (đã ngừng từ 07/2023) không dùng.
- Chủ site tạo một lần ngoài repo: tài khoản dịch vụ Google Cloud có quyền Viewer trên property GA4, bật Google Analytics
  Data API, lưu khoá + property ID làm secret của job (ghi trong quickstart). Hạn mức miễn phí của Data API dư cho 1 lần
  lấy/tuần.
- Job định kỳ chạy trên hạ tầng CI của repo (GitHub Actions — repo đã ở GitHub); thứ hạng cập nhật trễ tối đa 1 tuần là chấp
  nhận được.
- Trang chủ đã có phần giới thiệu tác giả ở đầu trang 1, nên sidebar không lặp lại.
- Hệ thống bình luận được chọn chỉ yêu cầu chủ site cấu hình một lần ngoài repo (vd. bật tính năng/ cài ứng dụng trên kho
  GitHub công khai); bước này ghi trong quickstart/checklist release.
- Follow-up "Disqus trusted domain" của spec 001 trở thành không cần thiết khi spec này thay Disqus. Chủ site tự export
  dữ liệu Disqus (XML) một lần và cung cấp cho bước import; file export không commit vào repo (chứa email người bình luận).
- Tài khoản bot dùng để nhập bình luận (tài khoản GitHub hoặc GitHub App có quyền ghi Discussions) do chủ site tạo; thông
  tin xác thực chỉ đặt ở biến môi trường lúc chạy import.
- Bình luận nhập chỉ mang tên hiển thị gốc (không email, không link hồ sơ Disqus) để tránh lộ dữ liệu cá nhân.
- Không thêm tìm kiếm, newsletter hay lọc nâng cao ở spec này.

## Đóng spec (2026-12-11)

### Đã giao (merge vào main)

- **PR #4** `feat/002-listing-sidebar-portfolio-comments` — listing list/grid (nhớ lựa chọn, không nháy, 12 bài/trang);
  layout sidebar dùng chung (listing: categories, series, popular, tags; bài: rail TOC/series/share/back to top, related
  posts + share cuối bài); popular posts từ snapshot GA4 (workflow hằng tuần); portfolio dạng feed + `<dialog>` (URL
  `pushState`, carousel); giscus thay Disqus (lazy, đồng bộ theme, preview chỉ hiện link GitHub) + `import-disqus.mjs`;
  `verify` thêm kiểm Disqus, related/share, widget rỗng. Góp ý giao diện R11–R15 (Phase 9): bỏ intro trang chủ, portfolio
  timeline theo năm, link "Live site" kín đáo, chi tiết project 1 màn hình, trường project mới + `check:projects`.
  Converge Phase 8/10/11 (phím ←/→ trong dialog, chip công nghệ là link, origin preview, thứ bậc heading…).
- **Vận hành**: category Discussions `Comments` + app giscus + `categoryId` trong `site.js`; `giscus.json` đã commit; bản
  nháp `content/projects/` đã duyệt (không còn `# draft`); secrets GA4 đã đặt, workflow `popular-posts` đã chạy
  (`f766ce4`). `npm test` 122/122, `npm run build` verify 0 lỗi.

### Chưa làm, theo dõi sau release (không chặn đóng spec)

Task còn mở trong `tasks.md` và mục chưa tick ở `checklists/release.md`. Cột "Khi" là gợi ý.

| Task | Việc | Khi |
|------|------|-----|
| T003 | Baseline Lighthouse mobile (`/`, bài dài, `/portfolio/`) — `main` đã đổi, đo trên commit `9618b3d` hoặc bỏ, chỉ giữ ngưỡng tuyệt đối | tuần đầu |
| T056 | Lighthouse sau thay đổi: Performance ≥ 90, LCP < 2.5s, CLS < 0.1; ghi vào `checklists/release.md` | tuần đầu |
| T055 | axe DevTools `/`, 1 bài, `/portfolio/` (dialog mở) 0 lỗi critical; điều hướng bàn phím | tuần đầu |
| T057 | Quickstart §2 (16 kịch bản) ở 375px/1440px, sáng/tối | tuần đầu |
| T077 | Quickstart §2b (#17–#29) ở 375×667, 1366×768, 1440×900, sáng/tối | tuần đầu |
| — | Bot + classic PAT `public_repo`; export Disqus → `import:disqus --dry-run` (unmapped = 0) → chạy thật → chạy lại ra "to create 0" | ngay |
| — | Kiểm giscus trên bản live: 1 bài có bình luận cũ (sau import), tạo thử 1 bình luận | sau import |
| — | Cloudflare Pages có `GA4_ID` (spec 001) — xác nhận | ngay |
| — | Workflow `popular-posts` chạy đều hằng tuần; `popular.json` có dữ liệu thật | sau 1–2 tuần |
| — | Tick lại các mục đã xong trong `checklists/release.md` (category, app giscus, `giscus.json`, secrets GA4, duyệt bản nháp project, `status` 4 project) | lần sửa docs kế |

### Tiếp theo

Chưa có spec tiếp nối.
