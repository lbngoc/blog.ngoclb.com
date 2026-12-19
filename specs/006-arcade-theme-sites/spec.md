# Feature Specification: Vỏ giao diện terminal + arcade cho blog / work / about

**Feature Branch**: `feat/006-arcade-theme-sites`

**Created**: 2026-12-18

**Status**: Implemented (đóng 2026-12-19, xem "Đóng spec" ở cuối)

**Input**: User description: "Spec 006 — áp phong cách terminal + arcade của hub ngoclb.com (spec 004 nhánh feat/004-hub:
FR-010a, research R15, prototype specs/004-hub/assets/hub-proposals/v1-terminal-arcade.html) cho blog.ngoclb.com,
work.ngoclb.com, about.ngoclb.com ở mức vỏ: header, footer, card bài viết (post-card), card project (project-card,
project-feed-card), nút, chip tag/category, phân trang, nút đổi theme, view-toggle — dùng lại src/assets/css/arcade.css
(class arc-*, biến --c/--ink) và font JetBrains Mono 700 tự host như hub. Phần đọc bài (typography bài viết, code block,
bảng, trích dẫn, TOC, bình luận giscus) giữ sạch như hiện tại, không scanline/glitch trong trang đọc. Mobile-first,
dark/light, WCAG 2.1 AA, reduced-motion tắt mọi hiệu ứng, forced colors, không CLS (font-display optional), ngân sách CSS
+ font hợp lý, không đổi URL/nội dung/SEO. Phụ thuộc spec 004 (arcade.css, token accent-400, font) đã merge trước khi
implement. Ước tính: ~8–10 partial + main.css, font ~16 KB mỗi subdomain, CSS +2–4 KB gzip."

## Bối cảnh

Spec 004 dựng hub `ngoclb.com` theo chủ đề **terminal + arcade** (FR-010a, R15): card viền dày, bóng đổ cứng lệch màu
theo site, nổi khi hover/focus, lún khi bấm, nhãn mono kiểu `[ 01 ]` / `READ ▶`, font mono tự host một weight. R15 đã
tách phần card / nút / nhãn / bóng thành một bộ component dùng chung (tiền tố `arc-`) để các site khác dùng lại sau,
và ghi rõ 3 site blog / work / about **chưa** dùng bộ này trong spec 004 (FR-016 của 004 giữ `main.css` không đổi).

Sau spec 004, người đi từ hub sang blog / work / about gặp một giao diện khác hẳn (card bo nhẹ, nút nền xám, không có chất
"terminal"), cảm giác như rời sang một website khác. Spec 006 đưa ngôn ngữ hình ảnh của hub vào **phần vỏ** của 3 site
(điều hướng, card danh sách, nút, chip, phân trang, các nút điều khiển) nhưng **không đụng phần đọc bài**: nội dung bài
viết là thứ người đọc ở lại lâu nhất, cần sạch và dễ đọc.

| Thành phần (hiện trạng) | Có ở site | Trong phạm vi 006 |
|-------------------------|-----------|-------------------|
| Header (logo `⌈ title ⌋`, menu, menu mobile, nút theme) | blog, work, about | Có |
| Footer | blog, work, about | Có |
| Card bài viết (lưới / danh sách, gồm khối "bài liên quan") | blog | Có |
| Card project (trang chủ work, trang công nghệ), card bảng tin `/portfolio/` | work | Có |
| Nút (nút chính / phụ, nút "xem thêm", nút mở chi tiết, nút chia sẻ) | cả 3 | Có |
| Chip tag / category / công nghệ (kể cả bộ lọc công nghệ của spec 005) | blog, work | Có |
| Phân trang | blog, work | Có |
| Nút đổi theme, nút đổi lưới / danh sách (view-toggle) | cả 3 / blog | Có |
| Widget sidebar (khung + tiêu đề) | blog, work | Có — viền mảnh + nhãn mono, không bóng |
| Lưới nền + dấu nhắc gõ dần ở tiêu đề | trang chủ / danh sách blog, work | Có |
| Thân bài viết, code block, bảng, trích dẫn, TOC, bình luận, thanh tiến độ đọc | blog, work (chi tiết project) | **Không** — giữ nguyên |

## Clarifications

### Session 2026-12-18

- Q: Khung widget sidebar (phổ biến, chuyên mục, series, top tag, project gần đây, rail bài viết) có đổi phong cách? → A:
  Khung viền mảnh + tiêu đề widget là nhãn mono kiểu `> popular`, **không** bóng cứng; chip / nút bên trong theo phong
  cách mới (FR-005).
- Q: Trang trí nền kiểu hub có dùng ở trang chủ / trang danh sách 3 site? → A: Có, mức vừa: lưới nền mờ + dấu nhắc `>`
  gõ dần ở tiêu đề trang danh sách; không scanline, HUD, glitch; tắt khi giảm chuyển động; không bao giờ ở trang đọc
  (FR-010).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Đi từ hub sang các site thấy cùng một "thương hiệu" (Priority: P1)

Người đọc vào hub `ngoclb.com`, bấm lối vào Blog (hoặc Work, About). Trang đích có header, nút, card cùng ngôn ngữ với
hub: viền dày, bóng đổ cứng, nhãn chữ mono, màu nhấn theo site (blog xanh primary, work cam accent, about trung tính) —
người đọc nhận ra vẫn đang ở "nhà" của cùng một tác giả.

**Why this priority**: Đây là lý do chính của spec: giao diện thống nhất giữa hub và 3 site. Chỉ riêng header + footer
+ card đã đủ tạo cảm giác liền mạch và có thể phát hành độc lập.

**Independent Test**: Mở trang chủ hub rồi trang chủ từng site, ở light và dark, trên mobile (360 px) và desktop
(1280 px): so header, card, nút với hub — cùng độ dày viền, kiểu bóng, font nhãn, màu nhấn theo site.

**Acceptance Scenarios**:

1. **Given** trang chủ blog, **When** trang tải xong, **Then** header có logo và menu theo phong cách terminal (nhãn mono,
   mục đang mở được đánh dấu rõ), các card bài viết có viền dày + bóng cứng màu primary.
2. **Given** trang chủ work, **When** trang tải xong, **Then** card project dùng màu nhấn accent (cam) cho bóng và nhãn.
3. **Given** trang about, **When** trang tải xong, **Then** header / footer / nút cùng phong cách với màu nhấn trung tính.
4. **Given** bất kỳ trang nào của 3 site ở theme dark, **When** so với hub ở dark, **Then** màu viền, bóng, nhãn tương ứng
   với hub (cùng bộ token màu).

---

### User Story 2 - Duyệt danh sách và điều khiển có phản hồi "bấm được" (Priority: P1)

Người đọc lướt trang chủ blog, trang tag / category, `/portfolio/`, trang công nghệ: card nổi lên khi rê chuột / focus
bằng bàn phím, lún xuống khi bấm; chip tag / category / công nghệ, nút phân trang, nút đổi theme, nút lưới / danh sách
có cùng cảm giác bấm vật lý (viền + bóng cứng, lún khi bấm). Trạng thái đang chọn (trang hiện tại, chip đang lọc, chế độ
đang xem, theme đang dùng) nhận ra được mà không chỉ dựa vào màu.

**Why this priority**: Đây là các điểm người dùng tương tác nhiều nhất ở phần vỏ; phản hồi rõ giúp điều hướng bằng chuột,
cảm ứng và bàn phím.

**Independent Test**: Trên trang chủ blog và `/portfolio/`, dùng chỉ bàn phím (Tab / Shift+Tab / Enter / Space) đi qua card,
chip, phân trang, view-toggle, nút theme: mỗi phần tử có focus thấy rõ, trạng thái chọn đọc được bằng trình đọc màn hình,
hành vi (lọc, đổi trang, đổi chế độ, đổi theme) giữ như trước spec.

**Acceptance Scenarios**:

1. **Given** card bài viết hoặc card project, **When** rê chuột hoặc focus bằng bàn phím, **Then** card nổi lên (lệch nhẹ
   lên trên trái, bóng dài hơn) và có viền focus thấy rõ khi focus bằng bàn phím.
2. **Given** card, chip hoặc nút, **When** bấm (chuột / chạm), **Then** phần tử lún xuống (bóng thu về 0) trong lúc bấm.
3. **Given** phân trang, **When** đang ở trang N, **Then** số trang N được đánh dấu khác biệt bằng cả hình dạng / viền (không
   chỉ màu) và vẫn được công nghệ hỗ trợ báo là trang hiện tại.
4. **Given** bộ lọc công nghệ `/portfolio/` (spec 005), **When** chọn một chip, **Then** chip ở trạng thái "đang chọn" theo
   phong cách mới, và hành vi lọc / URL `?tech=` / Back của spec 005 không đổi.
5. **Given** view-toggle trên blog, **When** đổi lưới ↔ danh sách, **Then** nút đang chọn có trạng thái nhấn rõ và trạng thái
   `pressed` vẫn được báo cho công nghệ hỗ trợ.
6. **Given** nút đổi theme, **When** bấm, **Then** theme đổi như hiện tại và nút cùng kiểu với nút theme của hub.
7. **Given** trang danh sách (ví dụ trang tag của blog, `/portfolio/`), **When** trang tải, **Then** nền có lưới mờ và tiêu đề
   trang hiện dấu nhắc `>` cùng chữ gõ dần một lần rồi đứng yên; chữ tiêu đề đầy đủ có trong trang từ đầu.
8. **Given** trang có sidebar, **When** xem các widget, **Then** khung widget viền mảnh, tiêu đề dạng `> tên`, không bóng cứng.

---

### User Story 3 - Đọc bài vẫn sạch, không bị hiệu ứng làm phiền (Priority: P1)

Người đọc mở một bài viết dài (có code block, bảng, trích dẫn, TOC, bình luận). Phần thân bài hiển thị như hiện tại: chữ
dễ đọc, không lưới nền, không scanline, không glitch, không chữ gõ dần. Chỉ header, footer, nút chia sẻ và card "bài liên
quan" mang phong cách mới, ở trạng thái tĩnh.

**Why this priority**: Đọc bài là mục đích chính của blog; hiệu ứng trang trí trong vùng đọc làm giảm khả năng đọc và tăng
nguy cơ vi phạm khả năng truy cập.

**Independent Test**: Chụp phần thân của 3 bài mẫu (bài có code + bảng, bài có nhiều ảnh, bài có TOC + bình luận) trước và
sau spec, ở light / dark, mobile / desktop: vùng thân bài không khác biệt về kiểu chữ, khoảng cách, màu nền, code block,
bảng, trích dẫn, TOC, khung bình luận.

**Acceptance Scenarios**:

1. **Given** trang bài viết, **When** tải và cuộn hết bài, **Then** không có lưới nền, scanline, glitch, gõ chữ, hay animation
   lặp nào trong trang; sidebar (nếu có) chỉ có khung viền mảnh + tiêu đề nhãn mono, không bóng cứng.
2. **Given** trang bài viết, **When** so thân bài trước / sau spec, **Then** typography, code block, bảng, trích dẫn, TOC,
   thanh tiến độ đọc và khung bình luận giữ nguyên.
3. **Given** trang chi tiết project trên work, **When** xem phần mô tả project, **Then** vùng nội dung giữ như hiện tại;
   chỉ nút / chip / nút mở ảnh theo phong cách mới.

---

### User Story 4 - Ai cũng dùng được: giảm chuyển động, tương phản cao, màn hình nhỏ (Priority: P2)

Người bật "giảm chuyển động" thấy giao diện tĩnh hoàn toàn (không nổi, không lún, không nháy con trỏ). Người dùng chế
độ màu cưỡng bức (Windows High Contrast) thấy viền và chữ rõ, không có bóng / nền trang trí đè. Người dùng màn hình
320 px không bị tràn ngang. Người dùng mạng chậm không thấy bố cục nhảy khi font tải xong.

**Why this priority**: Bắt buộc theo constitution (WCAG 2.1 AA, CLS < 0.1, mobile-first), nhưng là ràng buộc trên US1–US3
chứ không phải giá trị độc lập.

**Independent Test**: Bật lần lượt reduced-motion, forced colors, viewport 320 px, mạng throttle "Slow 4G" + xoá cache;
duyệt trang chủ + 1 trang danh sách + 1 bài của mỗi site; chạy kiểm tra tự động khả năng truy cập và đo CLS.

**Acceptance Scenarios**:

1. **Given** người dùng bật giảm chuyển động, **When** hover / focus / bấm card, chip, nút, **Then** không có chuyển động
   hay chuyển tiếp nào; trạng thái focus / chọn vẫn thấy được; tiêu đề trang danh sách hiện đủ ngay, con trỏ không nháy.
2. **Given** forced colors bật, **When** xem card, nút, chip, **Then** bóng cứng và nền trang trí bị bỏ, viền và chữ dùng màu
   hệ thống, focus vẫn thấy được.
3. **Given** viewport 320 px, **When** xem mọi trang danh sách và header (kể cả menu mobile mở), **Then** không cuộn ngang;
   vùng chạm của nút / chip / phân trang ≥ 44 × 44 px (hoặc có khoảng cách tương đương theo WCAG 2.5.5 không bắt buộc, tối
   thiểu 24 × 24 px theo hướng dẫn hiện hành).
4. **Given** lần truy cập đầu, font mono chưa có trong cache, **When** trang hiển thị, **Then** không có dịch chuyển bố cục
   do font; nếu font chưa sẵn kịp thì trang dùng font hệ thống cho lần đó.

---

### Edge Cases

- **Tắt JavaScript**: header, card, chip, phân trang hiển thị đúng phong cách (phong cách chỉ là trình bày); nút theme /
  view-toggle cư xử như hiện tại khi không có JS.
- **Tên dài / tiêu đề dài**: tiêu đề bài, tên project, tên tag dài không làm card hoặc chip tràn khung; card cùng hàng cao
  bằng nhau.
- **Card có / không có ảnh bìa**: cả hai biến thể có viền + bóng thống nhất, không lệch chiều cao bất thường trong lưới.
- **Chế độ danh sách** (view-toggle = list): card danh sách vẫn đúng phong cách, không bị bóng đè lên card kế bên.
- **Font tự host lỗi tải / bị chặn**: giao diện vẫn đúng bố cục với font mono của hệ thống.
- **Theme đổi khi đang hover / focus**: màu viền, bóng, nhãn cập nhật ngay theo theme mới.
- **Trang 404, trang tag rỗng, trang project không ảnh**: dùng cùng vỏ, không thành phần nào "lạc kiểu".
- **In trang (print)**: bóng cứng, nền trang trí không in ra; nội dung bài in như hiện tại.
- **Tiêu đề trang danh sách dài / xuống dòng** (tên tag dài, 320 px): hiệu ứng gõ dần không cắt chữ, không tràn ngang;
  nếu tiêu đề xuống nhiều dòng, hiệu ứng được phép rút về chỉ dấu nhắc + con trỏ (chữ hiện đủ ngay).
- **Lưới nền sau card / ảnh**: lưới chỉ ở nền trang, card và vùng chữ có nền đặc nên chữ không đè lên lưới.
- **Site không có thành phần**: about không có card bài / phân trang — chỉ áp header, footer, nút, nút theme.

## Requirements *(mandatory)*

### Functional Requirements

**Phạm vi & nguồn chung**

- **FR-001**: Ba site blog, work, about MUST dùng chung **một** bộ component arcade với hub (bộ đã tách ra ở spec 004:
  card / nút / nhãn / bóng / trạng thái nổi–lún, cùng biến màu nhấn theo site và màu viền), không tạo bản sao song song
  (constitution III). Mọi chỉnh sửa bộ component phải giữ hub hiển thị như sau spec 004.
- **FR-002**: Màu nhấn theo site MUST lấy từ bộ token chung: blog = primary, work = accent (dark dùng accent-400 do spec
  004 thêm), about = neutral — đúng bảng màu R15 của spec 004 cho từng theme.
- **FR-003**: Phạm vi áp dụng MUST gồm: header (logo, menu desktop, menu mobile), footer, card bài viết (lưới, danh sách,
  khối bài liên quan), card project (trang chủ work, trang công nghệ) và card bảng tin `/portfolio/`, nút (chính, phụ, xem
  thêm, mở chi tiết / ảnh, chia sẻ), chip tag / category / công nghệ (gồm bộ lọc công nghệ của spec 005 và chip trong
  sidebar), phân trang, nút đổi theme, view-toggle.
- **FR-004**: Vùng đọc MUST giữ nguyên trình bày hiện tại: thân bài viết và nội dung trang (typography, link trong bài,
  code block, bảng, trích dẫn, ảnh / chú thích ảnh, TOC, thanh tiến độ đọc, khung bình luận) trên trang bài viết, trang
  chi tiết project và trang about. Kiểm tra trước / sau trên vùng này không được có khác biệt thị giác.
- **FR-005**: Các khung widget sidebar (phổ biến, chuyên mục, series, top tag, project gần đây, rail bài viết) MUST có
  viền mảnh màu viền theme và tiêu đề widget dạng nhãn mono kiểu dấu nhắc (ví dụ `> popular`; ký tự `>` là trang trí,
  ẩn với công nghệ hỗ trợ, tiêu đề vẫn là heading như hiện tại), **không** có bóng cứng và không hiệu ứng nổi / lún ở
  khung; chip / nút / link bên trong theo FR-007. Áp dụng như nhau ở mọi trang có sidebar, kể cả trang bài viết.

**Hình ảnh & tương tác**

- **FR-006**: Card (bài viết, project, bảng tin) MUST có viền dày màu viền theme, góc bo theo hub, bóng đổ cứng lệch màu
  nhấn của site; hover / focus-visible ⇒ nổi (lệch lên trái, bóng dài hơn); đang bấm ⇒ lún (bóng về 0). Card cùng hàng
  trong lưới MUST cao bằng nhau. Toàn bộ card vẫn là một vùng bấm như hiện tại (không thêm điểm Tab mới).
- **FR-007**: Nút và chip MUST cùng ngôn ngữ (viền + bóng cứng nhỏ hơn card, chữ mono, lún khi bấm). Trạng thái đang chọn
  (chip đang lọc, trang hiện tại, chế độ đang xem, mục menu đang mở) MUST phân biệt bằng ít nhất một tín hiệu không phải
  màu (nền đảo, viền, ký hiệu như `▶`, hoặc mất bóng "đã nhấn"), và giữ nguyên thuộc tính trạng thái cho công nghệ hỗ trợ
  hiện có (`aria-current`, `aria-pressed`…).
- **FR-008**: Header MUST mang chất terminal: logo / tên site và mục menu dùng chữ mono; mục đang mở có dấu nhận biết
  (ví dụ `▶` hoặc ngoặc); nút theme cùng kiểu với nút theme của hub. Hành vi header (dính khi cuộn, menu mobile, phím Esc
  đóng menu) giữ nguyên.
- **FR-009**: Nhãn trang trí chỉ thêm cho cảm giác terminal (ví dụ `READ ▶`, `[ 01 ]`, dấu nhắc `>`) MUST ẩn với công nghệ
  hỗ trợ và không làm đổi tên truy cập (accessible name) của link / nút hiện có.
- **FR-010**: Trang chủ và trang danh sách (blog: trang chủ, phân trang, tag, category, series / lưu trữ nếu có; work:
  trang chủ, `/portfolio/`, trang công nghệ) MUST có:
  - **lưới nền mờ** kiểu hub (trang trí, không chặn bấm, không làm giảm tương phản chữ dưới AA, ẩn ở forced colors và khi in);
  - **dấu nhắc `>` gõ dần** ở tiêu đề trang danh sách: chữ tiêu đề đầy đủ có sẵn trong trang ngay từ đầu (đọc được khi tắt
    JS / CSS, trình đọc màn hình đọc một lần, không lặp), hiệu ứng chỉ chạy một lần khi tải (≤ 1.5 s), con trỏ nháy tối đa
    4 nhịp rồi đứng yên (WCAG 2.2.2), không gây dịch chuyển bố cục; giảm chuyển động ⇒ hiện đủ ngay, không nháy.
  Không dùng scanline, khung HUD 4 góc hay glitch ở bất kỳ trang nào của 3 site. Trang bài viết, trang chi tiết project,
  trang about và trang 404 MUST NOT có lưới nền hay chữ gõ dần.
- **FR-011**: Font mono MUST là cùng font tự host của hub (một weight đậm, subset Latin + vài ký hiệu), phục vụ từ chính
  domain của mỗi site (không gọi tới domain khác, không CDN), chỉ dùng cho nhãn, menu, nút, chip, phân trang, meta ngắn
  trong card; tiêu đề trang, tiêu đề card và thân bài giữ font sans hiện tại. Một file font gốc duy nhất trong repo.
- **FR-012**: Font MUST tải theo cách không gây dịch chuyển bố cục: nếu font chưa sẵn khi trang hiển thị lần đầu thì dùng
  font hệ thống cho lần đó; font được tải sớm ở mọi trang có dùng.

**Khả năng truy cập & chế độ hiển thị**

- **FR-013**: Mọi chữ (kể cả nhãn trên nền màu nhấn, chữ chip đang chọn, số trang) MUST đạt tương phản AA (≥ 4.5:1 chữ
  thường, ≥ 3:1 chữ lớn và viền / biểu tượng cần để hiểu giao diện) ở cả light và dark, cho cả 3 màu nhấn site.
- **FR-014**: Focus bàn phím MUST thấy rõ trên mọi phần tử tương tác thuộc phạm vi, không bị bóng hoặc phần tử kế bên che.
- **FR-015**: Khi người dùng bật giảm chuyển động, mọi chuyển động / chuyển tiếp / animation thuộc spec này MUST tắt;
  trạng thái hover / focus / chọn vẫn hiển thị tĩnh.
- **FR-016**: Ở chế độ forced colors, bóng cứng và nền trang trí MUST bị bỏ; viền, chữ và focus dùng màu hệ thống và vẫn
  thấy được.
- **FR-017**: Mọi thành phần thuộc phạm vi MUST có biến thể light và dark và đổi đúng khi đổi theme (constitution: dark
  mode cho mọi component).
- **FR-018**: Ở viewport 320 px không có cuộn ngang trên mọi trang của 3 site; vùng chạm nút / chip / phân trang / nút
  theme / view-toggle tối thiểu 44 × 44 px hoặc đủ khoảng cách theo WCAG.
- **FR-019**: Khi in, bóng cứng và trang trí MUST không in ra.

**Không hồi quy**

- **FR-020**: URL, nội dung, thứ tự phần tử, tiêu đề, meta, canonical, structured data, sitemap, RSS, redirect của 3 site
  MUST không đổi (chỉ khác lớp trình bày và tài nguyên font / CSS).
- **FR-021**: Hành vi tương tác hiện có MUST giữ nguyên: đổi theme (và lưu lựa chọn), view-toggle (và lưu lựa chọn), lọc
  công nghệ + đồng bộ URL / Back (spec 005), menu mobile, carousel ảnh, chia sẻ, bình luận.
- **FR-022**: Hub (spec 004) MUST hiển thị không đổi sau spec này (giao diện, CSS, HTML; chỉ được đổi tham số cache-busting
  `?v=` của tài nguyên); ngân sách của hub (spec 004) vẫn đạt.

**Ngân sách**

- **FR-023**: Phần CSS tăng thêm của mỗi site MUST ≤ 4 KB sau nén gzip so với trước spec; font thêm ≤ 16 KB mỗi site và
  chỉ là một file. Không thêm JavaScript mới cho phần trình bày.

### Key Entities

- **Bộ component arcade dùng chung**: tập kiểu card / nút / chip / nhãn / bóng / trạng thái nổi–lún, nhận hai tham số
  trình bày — màu nhấn (`--c`) và màu viền / mực (`--arc-ink`; người dùng gọi là `--ink`) — theo site và theme. Một nguồn cho hub và 3 site.
- **Màu nhấn theo site**: ánh xạ site → (màu nhấn light, màu nhấn dark): blog → primary-600 / primary-400, work →
  accent-600 / accent-400, about → neutral-700 / neutral-400 (theo R15 spec 004).
- **Font mono tự host**: một file font đậm, subset, giấy phép OFL đi kèm; được phục vụ ở cả hub và 3 site.
- **Vùng đọc**: phần nội dung (thân bài viết, mô tả project, nội dung about) và các phụ trợ đọc (TOC, tiến độ đọc, bình
  luận) — vùng loại trừ khỏi spec.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% thành phần trong bảng phạm vi (header, footer, card bài, card project, card bảng tin, nút, chip, phân
  trang, nút theme, view-toggle) hiển thị phong cách arcade ở cả 3 site, light + dark, mobile + desktop — kiểm bằng bộ
  ảnh chụp đối chiếu với hub.
- **SC-002**: Vùng đọc của ít nhất 3 bài mẫu, 1 trang chi tiết project và trang about không có khác biệt thị giác so với
  trước spec (so ảnh chụp vùng nội dung, light + dark, 360 px + 1280 px).
- **SC-003**: Kiểm tra tự động khả năng truy cập trên trang chủ, 1 trang danh sách và 1 trang chi tiết của mỗi site: 0 lỗi
  critical / serious; 100% cặp màu chữ / nền mới đạt AA ở cả hai theme.
- **SC-004**: CLS ≤ 0.1 trên mobile ở lần truy cập đầu (cache trống) cho trang chủ mỗi site; điểm Lighthouse hiệu năng và
  khả năng truy cập trên mobile không thấp hơn trước spec.
- **SC-005**: Dung lượng tải thêm mỗi site ≤ 4 KB CSS (gzip) + ≤ 16 KB font; 0 KB JavaScript mới cho trình bày.
- **SC-006**: Với giảm chuyển động bật, 0 animation / transition chạy trên mọi trang 3 site (kể cả chữ gõ dần, con trỏ); với forced colors, 0 bóng cứng
  hiển thị và mọi phần tử tương tác vẫn có viền / focus thấy được.
- **SC-007**: 0 thay đổi ở URL, sitemap, RSS, redirect, title / description / canonical / structured data của 3 site (so
  output build trước / sau, bỏ qua tài nguyên CSS / font).
- **SC-008**: 0 trang có cuộn ngang ở 320 px; 100% phần tử tương tác thuộc phạm vi đi tới được và dùng được chỉ bằng bàn
  phím.
- **SC-009**: Hub sau spec 006 hiển thị giống hệt hub sau spec 004 (so ảnh chụp); output hub chỉ khác ở chuỗi `?v=` và vẫn
  trong ngân sách của nó.
- **SC-010**: 0 trang đọc (bài viết, chi tiết project, about, 404) có lưới nền hay chữ gõ dần; 100% trang chủ / trang danh
  sách của blog và work có lưới nền + tiêu đề dấu nhắc; con trỏ dừng nháy sau ≤ 4 nhịp.

## Assumptions

- Spec 004 (bộ component arcade dùng chung, token màu accent-400, font mono tự host + giấy phép) đã merge vào `main`
  (xác nhận 2026-12-18); tên biến / class / file thật đã đối chiếu ở research R1 và là chuẩn cho spec 006.
- "Phong cách" chỉ thay lớp trình bày: không thêm, bớt hay sắp lại nội dung; dữ liệu menu / social / tác giả vẫn ở `_data/`.
- Font mono dùng chung đúng một file với hub, được sao ra output của mỗi site (mỗi subdomain tải riêng một lần, ≤ 16 KB — file hiện tại 4.7 KB);
  trình duyệt không chia sẻ cache giữa các subdomain, chấp nhận được trong ngân sách.
- Tiêu đề trang và tiêu đề card giữ font sans (như h1 của hub) để không ảnh hưởng LCP và khả năng đọc tiếng Việt có dấu;
  font mono subset Latin chỉ dùng cho chữ ASCII ngắn (nhãn, menu, số trang, tên tag) — chữ có dấu tiếng Việt (nếu có
  trong tag / menu) rơi về font mono hệ thống, chấp nhận được.
- Nút chia sẻ và card "bài liên quan" nằm trên trang bài nhưng ngoài vùng đọc: dùng phong cách mới ở trạng thái tĩnh
  (viền + bóng, lún khi bấm), không trang trí nền.
- Trang 404 và các trang taxonomy dùng chung vỏ, không cần thiết kế riêng.
- Kiểm tra thị giác trước / sau dùng ảnh chụp thủ công hoặc công cụ chụp sẵn có của dự án; không thêm hạ tầng kiểm thử
  hình ảnh mới nếu không cần.

## Dependencies

- Spec 004 `feat/004-hub` — FR-010a, research R15, prototype `specs/004-hub/assets/hub-proposals/v1-terminal-arcade.html`:
  bộ component arcade, token accent-400, font JetBrains Mono 700 + OFL. Phải merge trước khi implement.
- Spec 005 — bộ lọc công nghệ `/portfolio/` (hành vi giữ nguyên, chỉ đổi trình bày chip).
- Constitution 1.2.0 — II (mobile-first, CWV), III (DRY / design token), IV (SEO không đổi), ràng buộc dark mode + WCAG 2.1 AA.

## Đóng spec (2026-12-19)

### Đã giao (merge vào main)

- **PR #21** `feat/006-arcade-theme-sites` — vỏ terminal + arcade cho blog / work / about: `main.css` import `arcade.css`
  (004, không sửa) + `arcade-site.css` mới; font JetBrains Mono 700 tự host (`font-display: optional` + preload);
  `body.arc-{site}` cho màu nhấn theo site. Header, footer, nút theme, card bài / project / bảng tin, chip, phân trang,
  view-toggle, bộ lọc + thanh năm `/portfolio/`, widget sidebar, nút chia sẻ, nút CV, 404. Trang danh sách có lưới nền +
  dòng lệnh `> cd /…` gõ 1 lần; trang đọc không có. Sửa lỗi có sẵn từ 004: `fingerprint-assets` gắn `?v=` cho `url()`
  trong CSS trước HTML, cho mọi site. `verify` thêm nhóm `arcade`; `scripts/seo-snapshot.mjs` so SEO trước / sau.
- **PR #22** `fix/006-post-page` — phần sót sau review: trang bài (`layouts/post.njk`) — chip category / tag `arc-chip`,
  meta mono, khung series `arc-widget`, Older / Newer `arc-card--flat`; related posts luôn dạng danh sách; lưới trang chủ
  blog + trang term tối đa 2 cột.
- **Kiểm**: `npm test` 272/272; `npm run build` xanh (blog, work, about, hub, `legacy:check`). CSS 13 184 B gzip (mốc
  11 848 + 1 336, trần + 4 096); font 4 720 B; 0 JS mới. SEO snapshot 3 site trước / sau không khác (SC-007); vùng đọc
  `.prose` / TOC / bình luận 0 pixel khác (SC-002); Lighthouse mobile không thấp hơn mốc, CLS ≤ 0.011; 320 px không cuộn
  ngang; reduced-motion, forced-colors, print đã kiểm; hub không đổi ngoài chuỗi `?v=` (SC-009).

### Chưa làm, theo dõi sau release (không chặn đóng spec)

Cột "Khi" là gợi ý.

| Task | Việc | Khi |
|------|------|-----|
| T049 | Kiểm tay bằng bàn phím (Tab / Shift+Tab / Enter / Space) + VoiceOver trên blog `/`, `/tags/<t>/`, 1 bài, work `/` (light + dark): focus 3 px `--c` rõ, thứ tự Tab như trước, VoiceOver không đọc ký tự trang trí, `aria-current` / `aria-pressed` được báo | sớm |

### Tiếp theo

- **Spec 007** (`feat/007-arcade-reading-about`): arcade nhẹ cho thân bài viết blog + trang about.ngoclb.com — đổi có kiểm
  soát quyết định "vùng đọc giữ nguyên" (FR-004, SC-002) của spec này.
