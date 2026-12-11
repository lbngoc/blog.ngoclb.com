# Feature Specification: Cải tiến UX trang portfolio — bộ lọc công nghệ gọn, lọc theo URL, summary không trùng

**Feature Branch**: `feat/005-portfolio-filter-ux`

**Created**: 2026-12-11

**Status**: Implemented (đóng 2026-12-11, xem "Đóng spec" cuối file)

**Input**: User description: "Cải tiến UX trang /portfolio/ (blog 11ty, sau spec 002). (1) Bộ lọc công nghệ: hiện 27 chip
chiếm gần hết màn hình đầu trên mobile và 3 hàng trên desktop, đẩy timeline xuống; cột trái desktop chỉ có 7 mốc năm,
phía dưới trống. Đề xuất: mobile gom chip thành 1 hàng cuộn ngang như thanh năm, sắp theo số project giảm dần; desktop
chuyển bộ lọc vào cột trái sticky dưới danh sách năm, hiện ~8 công nghệ nhiều project nhất + nút '+N more' mở hết; khi
đang lọc hiện 'Tech · N projects ✕' để bỏ lọc nhanh; đồng bộ bộ lọc lên URL (?tech=slug) để chia sẻ và Back đúng; giữ
link /technologies/x/ làm fallback khi không có JS. (2) Summary trùng nội dung: itviecs-blog có summary trùng câu mở đầu
nội dung; sửa nội dung và thêm cảnh báo trong check:projects (hoặc verify) khi summary gần trùng đoạn đầu nội dung, không
tự ẩn. (3) Tuỳ chọn: trên mobile thanh năm + bộ lọc sticky dưới header khi cuộn; card có ảnh '+N' ghi số ảnh ở nút mở
chi tiết (vd. 'View 7 screenshots'). Giữ a11y (axe 0 critical, bàn phím), Lighthouse không thấp hơn hiện tại, không tràn
ngang 320px."

## Bối cảnh

Spec 002 (FR-012…FR-014a, FR-013a) đưa `/portfolio/` về dạng bảng tin timeline theo năm, có thanh nhảy năm (desktop: cột
trái dính; mobile: hàng cuộn ngang) và bộ lọc công nghệ dạng chip. Hiện trạng (25 project, 27 công nghệ, 7 năm):

| Vấn đề | Hiện trạng |
|--------|-----------|
| Bộ lọc chiếm chỗ | 27 chip xuống nhiều hàng: mobile gần hết màn hình đầu, desktop ~3 hàng phía trên timeline |
| Cột trái desktop trống | Chỉ có 7 mốc năm, phần dưới bỏ trống suốt chiều cao trang |
| Phân bố công nghệ lệch | Vài công nghệ có nhiều project (PHP 18, WordPress 11, Bootstrap 7, MySQL 6…), phần lớn chỉ 1 project |
| Lọc không chia sẻ được | Trạng thái lọc không nằm trên địa chỉ trang: không gửi link "portfolio lọc PHP", Back không trả về bộ lọc trước |
| Tóm tắt lặp | Project `itviecs-blog`: tóm tắt ("A new modern theme for Itviec's blog.") gần như trùng câu mở đầu nội dung |

## Clarifications

### Session 2026-12-11

- Q: Hai mục tuỳ chọn US4 (thanh dính mobile) và US5 ("View T screenshots") có làm trong spec 005? → A: Làm US5; US4
  ghi backlog (đánh giá lại sau khi dùng bộ lọc 1 hàng của US1).
- Q: Mỗi lần đổi bộ lọc có tạo bước lịch sử trình duyệt? → A: Có — mỗi lần đổi lọc (gồm bỏ lọc) là 1 bước; Back/Forward
  lùi/tiến qua từng bộ lọc (FR-008, SC-003).
- Q: Đổi bộ lọc khi đã cuộn sâu thì trang có cuộn về đầu timeline? → A: Chọn lọc mới ⇒ chỉ cuộn khi đầu timeline đang
  khuất, đưa dòng trạng thái lọc vào tầm nhìn; Back/Forward ⇒ khôi phục vị trí cuộn của bước đó (FR-008a).
- Q: Sửa `itviecs-blog` theo cách nào? → A: Giữ tóm tắt; Claude viết lại đoạn nội dung chỉ từ dữ liệu sẵn có (loại
  theme, công nghệ, năm, link live); chủ site duyệt (FR-014).
- Q: (sau /speckit-analyze) Thứ tự thanh năm và bộ lọc trên mobile? → A: Thanh năm trên, bộ lọc dưới — cùng thứ tự DOM ở
  mọi breakpoint để thứ tự Tab/đọc khớp hiển thị (WCAG 1.3.2, 2.4.3); ngoại lệ có chủ đích của FR-021 (spec 002 đặt thanh
  năm dưới bộ lọc).
- Q: (sau /speckit-analyze) Giữ nút "All" của bộ lọc cũ? → A: Bỏ; bỏ lọc bằng ✕ trên dòng trạng thái hoặc bấm lại chip
  đang chọn (FR-006).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Thấy timeline ngay, bộ lọc gọn (Priority: P1)

Nhà tuyển dụng mở `/portfolio/` trên điện thoại: ngay màn hình đầu thấy tiêu đề trang, một hàng chip công nghệ cuộn ngang
(công nghệ nhiều project nhất đứng đầu), thanh năm và card project đầu tiên — không phải lướt qua cả bức tường chip. Trên
desktop, bộ lọc nằm ở cột trái ngay dưới danh sách năm, chỉ hiện các công nghệ phổ biến nhất kèm nút "+N more" để mở hết;
timeline bắt đầu ngay dưới tiêu đề trang.

**Why this priority**: Đây là vấn đề gốc người dùng nêu; giải quyết nó là giá trị chính, độc lập với mọi phần khác.

**Independent Test**: Mở `/portfolio/` ở 375×667 và 1440×900 (sáng + tối), không cuộn: đếm số hàng chip, xác định card
project đầu tiên có lộ ra trong màn hình đầu; ở desktop đếm chip hiện sẵn và thử nút "+N more" bằng chuột lẫn bàn phím.

**Acceptance Scenarios**:

1. **Given** viewport mobile (< 1024px), **When** mở `/portfolio/`, **Then** toàn bộ chip công nghệ nằm trên **một hàng**
   cuộn ngang (không xuống dòng), sắp theo số project giảm dần (bằng nhau ⇒ theo tên A–Z), mỗi chip ghi tên kèm số project;
   trang không tràn ngang ở 320px.
2. **Given** viewport 375×667, **When** mở `/portfolio/` chưa cuộn, **Then** thấy tiêu đề trang, thanh năm, hàng chip và
   ít nhất phần đầu (tiêu đề) của card project đầu tiên.
3. **Given** viewport desktop (≥ 1024px), **When** mở `/portfolio/`, **Then** phía trên timeline không còn khối chip; cột
   trái (dính khi cuộn) gồm danh sách năm rồi tới bộ lọc với 8 công nghệ nhiều project nhất và nút "+N more" (N = số công
   nghệ còn lại).
4. **Given** bộ lọc desktop đang thu gọn, **When** bấm (hoặc Enter/Space trên) "+N more", **Then** hiện đủ mọi công nghệ,
   nút đổi thành "Show less", trạng thái mở/đóng được thông báo cho trình đọc màn hình; focus không bị mất.
5. **Given** cột trái desktop đã mở hết công nghệ, **When** chiều cao cột vượt chiều cao màn hình (vd. 1366×768),
   **Then** mọi chip vẫn với tới được (cột tự cuộn hoặc thôi dính), không chip nào bị che hay cắt.
6. **Given** công nghệ đang được chọn không thuộc 8 công nghệ hiện sẵn, **When** trang hiển thị bộ lọc thu gọn trên
   desktop, **Then** chip đang chọn vẫn hiện (không bị giấu sau "+N more").

---

### User Story 2 - Lọc, chia sẻ và quay lại bằng địa chỉ trang (Priority: P1)

Khách chọn "PHP": bảng tin chỉ còn project PHP, phía trên timeline hiện dòng "PHP · 18 projects ✕" để biết đang lọc gì
và bỏ lọc một chạm. Địa chỉ trang đổi thành `/portfolio/?tech=php`; gửi link đó cho đồng nghiệp ⇒ họ mở ra thấy đúng
danh sách đã lọc. Chọn tiếp "WordPress" rồi bấm Back ⇒ quay về danh sách PHP; Back lần nữa ⇒ về danh sách đầy đủ.

**Why this priority**: Thu gọn bộ lọc (US1) chỉ trọn vẹn khi người dùng luôn biết đang lọc gì và thoát lọc nhanh; link
chia sẻ được là nhu cầu thực của portfolio (gửi nhà tuyển dụng danh sách project theo công nghệ).

**Independent Test**: Chọn/bỏ lọc bằng chuột và bàn phím, quan sát địa chỉ trang, dùng Back/Forward, mở thẳng
`/portfolio/?tech=<slug>` ở tab mới, mở hộp thoại project khi đang lọc rồi đóng.

**Acceptance Scenarios**:

1. **Given** chưa lọc, **When** chọn chip "PHP", **Then** bảng tin chỉ còn project dùng PHP (nhóm năm/số đếm/thanh năm cập
   nhật như FR-013a của spec 002), chip được đánh dấu đang chọn (cả bằng thuộc tính truy cập, không chỉ màu), và phía trên
   timeline hiện dòng trạng thái "PHP · 18 projects" kèm nút ✕ có nhãn truy cập "Clear filter".
2. **Given** đang lọc, **When** bấm ✕ trên dòng trạng thái **hoặc** bấm lại chip đang chọn, **Then** về danh sách đầy đủ,
   dòng trạng thái biến mất, focus đặt vào vị trí hợp lý (chip vừa bỏ hoặc đầu bộ lọc), địa chỉ về `/portfolio/`.
3. **Given** đang ở `/portfolio/`, **When** chọn "PHP" rồi "WordPress", **Then** địa chỉ lần lượt là `/portfolio/?tech=php`,
   `/portfolio/?tech=wordpress`; Back trả về lọc PHP, Back nữa về không lọc; Forward đi lại đúng thứ tự; trang không tải lại.
4. **Given** link `/portfolio/?tech=php` mở ở tab mới, **When** trang tải, **Then** hiển thị sẵn trạng thái lọc PHP (chip
   chọn, dòng trạng thái, timeline đã lọc) mà không thấy nháy danh sách đầy đủ rồi mới lọc gây xô lệch bố cục.
5. **Given** đang lọc PHP, **When** mở hộp thoại một project rồi đóng, **Then** địa chỉ khi mở là `/project/<slug>/` (giữ
   spec 002) và khi đóng trở lại `/portfolio/?tech=php`, bộ lọc vẫn giữ.
6. **Given** trình duyệt tắt JavaScript, **When** bấm một chip công nghệ, **Then** đi tới trang `/technologies/<slug>/`
   (fallback, không lỗi, không chip "chết").
7. **Given** lọc đang bật, **When** số project thay đổi, **Then** trình đọc màn hình được thông báo kết quả (vd. "18
   projects") một lần, không lặp.
8. **Given** đã cuộn xuống giữa timeline trên desktop, **When** chọn chip khác ở cột trái dính, **Then** trang cuộn để dòng
   trạng thái lọc hiện trong tầm nhìn; bấm Back thì trả về bộ lọc trước **và** vị trí cuộn trước đó.

---

### User Story 3 - Tóm tắt project không lặp nội dung (Priority: P2)

Người đọc mở chi tiết project `itviecs-blog` và không còn thấy cùng một câu hai lần (tóm tắt rồi đoạn đầu nội dung). Chủ
site, khi thêm/sửa project, được công cụ kiểm tra cảnh báo nếu tóm tắt gần trùng đoạn mở đầu nội dung — để tự sửa, không
bị hệ thống tự ẩn hay tự sửa.

**Why this priority**: Lỗi nội dung nhỏ, ảnh hưởng một project; cảnh báo ngăn tái phát ở 25+ project sau này.

**Independent Test**: Chạy công cụ kiểm tra trên kho hiện tại (sau khi sửa: 0 cảnh báo) và trên một bản sao project cố ý
cho tóm tắt trùng đoạn đầu (1 cảnh báo, chỉ đúng project đó); mở chi tiết `itviecs-blog` đọc lại.

**Acceptance Scenarios**:

1. **Given** project `itviecs-blog` sau khi sửa, **When** mở hộp thoại hoặc trang `/project/itviecs-blog/`, **Then** tóm
   tắt và đoạn đầu nội dung không lặp ý/câu; nội dung mới chỉ dựa trên dữ liệu sẵn có (không bịa vai trò, khách hàng,
   số liệu — theo nguyên tắc soạn nháp của spec 002) và được chủ site duyệt.
2. **Given** một project có tóm tắt gần trùng (giống hệt hoặc chỉ khác hoa/thường, dấu câu, mạo từ đầu câu) với câu/đoạn
   đầu nội dung, **When** chạy công cụ kiểm tra project, **Then** in cảnh báo nêu slug và hai đoạn văn bị trùng; công cụ
   vẫn kết thúc thành công (cảnh báo, không chặn build).
3. **Given** tóm tắt chỉ chung vài từ với nội dung nhưng khác ý, **When** chạy kiểm tra, **Then** không cảnh báo.
4. **Given** project có tóm tắt trùng, **When** build site, **Then** site vẫn hiển thị cả tóm tắt lẫn nội dung như cũ
   (không tự ẩn).

---

### User Story 4 - Thanh điều hướng dính trên mobile (Priority: P3, backlog — ngoài phạm vi spec 005)

Trên điện thoại, khi cuộn sâu vào timeline, thanh năm và hàng chip công nghệ dính ngay dưới header trang, để đổi năm hay
đổi bộ lọc không phải cuộn ngược lên đầu.

**Why this priority**: Tiện ích thêm; US1 đã làm bộ lọc gọn nên phần lớn giá trị đã có. **Không làm trong spec 005** (Clarifications 2026-12-11) — giữ mô tả để đánh giá lại sau.

**Independent Test**: Ở 375×667 cuộn tới giữa trang, kiểm thanh năm + chip còn thấy và dùng được, không che tiêu đề nhóm
năm/card, không tràn ngang ở 320px.

**Acceptance Scenarios**:

1. **Given** mobile, **When** cuộn qua đầu timeline, **Then** thanh năm và hàng chip (cùng dòng trạng thái lọc nếu có) dính
   dưới header, tổng chiều cao phần dính ≤ ~25% chiều cao màn hình ở 375×667.
2. **Given** phần dính đang hiện, **When** nhảy tới một năm hoặc theo focus bàn phím tới một card, **Then** tiêu đề năm /
   card không bị phần dính che khuất.

---

### User Story 5 - Nút mở chi tiết ghi rõ số ảnh (Priority: P3)

Card có gallery thu gọn "+N" cho biết rõ còn bao nhiêu ảnh: nút/link mở chi tiết ghi "View 7 screenshots" thay vì chỉ có
ô "+N" mơ hồ.

**Why this priority**: Cải thiện nhỏ về khả năng khám phá; không ảnh hưởng luồng chính.

**Independent Test**: Kiểm các card có ≥ 2 ảnh và card 0–1 ảnh trên mobile + desktop, bằng chuột và trình đọc màn hình.

**Acceptance Scenarios**:

1. **Given** card có gallery thu gọn với ô "+N" (tổng T ảnh), **When** hiển thị, **Then** card có điều khiển mở chi tiết
   ghi "View T screenshots", mở hộp thoại tại ảnh đầu; nhãn truy cập có tên project.
2. **Given** card có 0 hoặc 1 ảnh, **When** hiển thị, **Then** không có nhãn đếm ảnh (không "View 1 screenshots").

---

### Edge Cases

- `?tech=` trỏ slug không tồn tại, rỗng, sai hoa/thường hoặc lặp (`?tech=a&tech=b`) ⇒ slug không tồn tại/rỗng: hiện danh
  sách đầy đủ, bỏ tham số khỏi địa chỉ (không thêm mục lịch sử), không lỗi; hoa/thường ⇒ khớp không phân biệt; lặp ⇒ dùng
  giá trị đầu.
- Tham số khác trên địa chỉ (vd. `utm_*`) ⇒ được giữ nguyên khi đổi bộ lọc.
- `/project/<slug>/?tech=php` (mở thẳng trang project) ⇒ trang project hiển thị bình thường; "Back to portfolio" không bắt
  buộc mang theo bộ lọc.
- Bộ lọc làm mọi nhóm năm ẩn: không thể xảy ra — chỉ slug có trong danh sách chip (mỗi công nghệ ≥ 1 project, term 0
  project bị loại lúc build) mới được áp, slug khác bị bỏ khỏi địa chỉ ⇒ không cần trạng thái rỗng.
- Số công nghệ ≤ 8 ⇒ không hiện nút "+N more".
- Tên công nghệ dài / chip có số 2 chữ số ở 320px ⇒ hàng chip vẫn cuộn ngang, không đẩy trang rộng ra.
- Hàng chip cuộn ngang khi chọn chip nằm ngoài khung (qua link `?tech=` hay bàn phím) ⇒ chip đó được cuộn vào tầm nhìn.
- Người dùng bật giảm chuyển động ⇒ cuộn/mở rộng không có hiệu ứng động.
- Tóm tắt rỗng hoặc nội dung rỗng ⇒ công cụ kiểm tra không cảnh báo trùng (trường thiếu đã có kiểm tra riêng nếu có).
- Tóm tắt trùng một câu nằm giữa nội dung (không phải đoạn đầu) ⇒ không bắt buộc cảnh báo.

## Requirements *(mandatory)*

### Functional Requirements

**Bộ lọc công nghệ gọn (US1)**

- **FR-001**: Danh sách công nghệ trong bộ lọc MUST sắp theo số project giảm dần, bằng nhau thì theo tên A–Z; mỗi chip
  MUST hiện số project của công nghệ đó. Thứ tự này dùng chung cho mobile và desktop.
- **FR-002**: Trên mobile (< 1024px), bộ lọc MUST là **một hàng** cuộn ngang (cùng kiểu với thanh năm của spec 002), không
  xuống dòng, cuộn được bằng chạm, bánh xe/trackpad và bàn phím (Tab qua từng chip); MUST không gây tràn ngang trang ở
  320px.
- **FR-003**: Trên desktop (≥ 1024px), bộ lọc MUST nằm trong cột trái dính, ngay dưới danh sách năm; khối chip phía trên
  timeline MUST bỏ. Mặc định hiện **8** công nghệ đứng đầu theo FR-001 cùng nút "+N more" (N = số còn lại); bấm nút mở đủ
  danh sách và nút thành "Show less". Nút MUST truy cập được bằng bàn phím và báo trạng thái mở/đóng cho công nghệ hỗ trợ.
- **FR-004**: Chip công nghệ đang được chọn MUST luôn hiện trong bộ lọc desktop thu gọn, kể cả khi không nằm trong 8 công
  nghệ đầu.
- **FR-005**: Cột trái desktop MUST không làm chip nào ngoài tầm với khi cao hơn màn hình (cột tự cuộn trong khung hoặc
  thôi dính) ở các viewport desktop phổ biến (1366×768 trở lên).

**Trạng thái lọc, URL, lịch sử (US2)**

- **FR-006**: Khi đang lọc, phía trên timeline MUST hiện dòng trạng thái "<Tên công nghệ> · N projects" (N theo bộ lọc;
  1 ⇒ "1 project") kèm nút ✕ có nhãn truy cập "Clear filter"; bỏ lọc được bằng nút ✕ hoặc bấm lại chip đang chọn. Bộ
  lọc không còn nút "All" (thay bằng hai cách trên).
- **FR-007**: Trạng thái lọc MUST phản ánh trên địa chỉ trang dạng `/portfolio/?tech=<slug>` (slug trùng slug trang
  `/technologies/<slug>/`); bỏ lọc ⇒ địa chỉ về `/portfolio/` (giữ các tham số khác nếu có). Đổi bộ lọc MUST không tải
  lại trang.
- **FR-008**: Mỗi lần người dùng đổi bộ lọc MUST tạo một mục lịch sử; Back/Forward MUST khôi phục đúng bộ lọc tương ứng
  (gồm cả trạng thái không lọc) mà không tải lại trang. Khôi phục do Back/Forward MUST không tạo thêm mục lịch sử.
- **FR-008a**: Khi người dùng chọn/bỏ lọc mà đầu timeline (dòng trạng thái lọc) đang khuất khỏi màn hình, trang MUST cuộn
  để dòng trạng thái (hoặc đầu timeline khi bỏ lọc) vào tầm nhìn, có tính phần header dính; nếu đã thấy thì MUST không
  cuộn. Back/Forward MUST khôi phục vị trí cuộn đã có ở bước lịch sử đó. Cuộn không có hiệu ứng động khi người dùng bật
  giảm chuyển động; focus bàn phím MUST giữ ở chip/nút vừa thao tác.
- **FR-009**: Mở `/portfolio/?tech=<slug>` hợp lệ MUST hiển thị ngay trạng thái lọc khi trang hiện ra, không gây xô lệch
  bố cục đáng kể (giữ ngưỡng CLS của constitution): ngay lần vẽ đầu, card/nhóm năm/link năm đã lọc, dòng trạng thái có
  tên + số, và số đếm trong tiêu đề năm đã theo bộ lọc. Slug không hợp lệ ⇒ theo mục Edge Cases.
- **FR-010**: Mở hộp thoại project khi đang lọc MUST giữ hành vi địa chỉ `/project/<slug>/` của spec 002; đóng hộp thoại
  MUST đưa địa chỉ về đúng `/portfolio/?tech=<slug>` đang lọc và giữ bộ lọc.
- **FR-011**: Mỗi chip công nghệ MUST là liên kết thật tới `/technologies/<slug>/` để hoạt động khi không có JavaScript
  (và khi mở bằng chuột giữa / mở tab mới); khi có JavaScript, bấm thường MUST lọc tại chỗ thay vì chuyển trang.
- **FR-012**: Chip đang chọn MUST được đánh dấu bằng thuộc tính truy cập (không chỉ màu); thay đổi số kết quả MUST được
  thông báo cho trình đọc màn hình một lần mỗi lần lọc.
- **FR-013**: Trang `/portfolio/` (không tham số) MUST giữ nguyên canonical `/portfolio/`; biến thể `?tech=` MUST có
  canonical trỏ `/portfolio/` và không được đưa vào sitemap (tránh trang trùng trong chỉ mục).

**Tóm tắt trùng nội dung (US3)**

- **FR-014**: Project `itviecs-blog` MUST giữ nguyên tóm tắt; đoạn nội dung MUST viết lại để không lặp tóm tắt, chỉ dùng
  dữ liệu sẵn có trong front matter (loại "WordPress theme", công nghệ PHP/WordPress/Webpack, năm 2020, trang live) — không
  thêm vai trò, khách hàng, số liệu; chủ site duyệt trước khi merge. Sau khi sửa, công cụ kiểm tra (FR-015) MUST không
  cảnh báo project này.
- **FR-015**: Công cụ kiểm tra project của site MUST cảnh báo khi tóm tắt của một project **gần trùng** câu/đoạn đầu nội
  dung. "Gần trùng" = sau khi chuẩn hoá (bỏ hoa/thường, dấu câu, khoảng trắng thừa, mạo từ đầu câu "a/an/the"), hai chuỗi
  bằng nhau, hoặc chuỗi này chứa trọn chuỗi kia, hoặc độ giống ≥ 80%. Cảnh báo MUST nêu slug và hai đoạn; MUST không làm
  công cụ thất bại và MUST không thay đổi hiển thị site.
- **FR-016**: Cảnh báo ở FR-015 MUST chạy được không cần mạng (để chạy cùng các kiểm tra build/verify thường lệ), không chỉ
  trong lần kiểm tra link trực tuyến.

**Số ảnh trên card (US5) và backlog (US4)**

- **FR-017**: (Backlog, ngoài phạm vi spec 005 — không kiểm khi nghiệm thu) Trên mobile, thanh năm + hàng chip (+ dòng trạng thái lọc) MUST dính dưới header khi cuộn qua đầu
  timeline, tổng cao ≤ ~25% chiều cao màn hình ở 375×667; điều hướng năm và focus bàn phím MUST không bị phần dính che.
- **FR-018**: Card có gallery thu gọn "+N" MUST có điều khiển mở chi tiết ghi "View T screenshots" (T = tổng số
  ảnh), nhãn truy cập kèm tên project; card 0–1 ảnh không hiện nhãn đếm.

**Ràng buộc chung**

- **FR-019**: Mọi thay đổi MUST: 0 lỗi axe mức critical (và không thêm lỗi serious) trên `/portfolio/` ở các trạng thái
  không lọc, đang lọc, desktop mở rộng bộ lọc; dùng trọn bằng bàn phím với focus thấy rõ; tương phản WCAG 2.1 AA ở sáng +
  tối; không tràn ngang ở 320px.
- **FR-020**: Điểm Lighthouse (Performance, Accessibility, Best Practices, SEO; mobile + desktop) của `/portfolio/` MUST
  không thấp hơn baseline đo trước khi thay đổi (đo cùng điều kiện, ghi số trước/sau); CLS < 0.1, INP < 200ms.
- **FR-021**: Hành vi spec 002 không thuộc phạm vi thay đổi MUST giữ: timeline theo năm, ẩn nhóm năm rỗng khi lọc, thanh
  năm đánh dấu năm đang xem, hộp thoại chi tiết, "More recent work", dữ liệu có cấu trúc trang portfolio. Ngoại lệ có chủ
  đích: trên mobile thanh năm nằm **trên** hàng bộ lọc (Clarifications 2026-12-11); bỏ nút "All" (FR-006).

### Key Entities

- **Công nghệ (Technology)**: tên, slug (dùng chung cho `/technologies/<slug>/` và `?tech=`), số project dùng nó — quyết
  định thứ tự hiển thị và nhóm "top 8".
- **Trạng thái lọc**: công nghệ đang chọn (hoặc không) — nguồn duy nhất cho chip được chọn, dòng trạng thái, timeline đã
  lọc, địa chỉ trang và mục lịch sử.
- **Project**: tóm tắt, nội dung (đoạn đầu), danh sách ảnh (tổng số ảnh cho nhãn "View T screenshots"), danh sách công nghệ.
- **Cảnh báo trùng tóm tắt**: slug project, đoạn tóm tắt, đoạn đầu nội dung, mức giống.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ở 375×667, chưa cuộn, thấy được tiêu đề của card project đầu tiên (hiện tại bị bộ lọc đẩy khỏi màn hình đầu).
- **SC-002**: Bộ lọc chiếm đúng 1 hàng trên mobile; trên desktop phía trên timeline có 0 hàng chip và cột trái hiện tối đa
  8 chip khi thu gọn (+ chip đang chọn nếu nằm ngoài top 8).
- **SC-003**: 100% trạng thái lọc tái tạo được từ link chia sẻ; chuỗi chọn A → B → Back → Back trả đúng B → A → không lọc
  ở 3/3 lần thử trên Chrome, Firefox, Safari.
- **SC-004**: Từ trạng thái đang lọc, bỏ lọc trong 1 thao tác (1 chạm/1 phím) từ vùng nhìn thấy ngay trên timeline.
- **SC-005**: Khi tắt JavaScript, 100% chip dẫn tới trang công nghệ tương ứng (trả 200).
- **SC-006**: Công cụ kiểm tra project: 0 cảnh báo trùng trên kho sau khi sửa; phát hiện 100% ca trùng cố ý trong bộ mẫu
  thử (giống hệt, khác dấu câu/hoa thường/mạo từ) và 0 cảnh báo sai trên các project hiện có.
- **SC-007**: axe 0 critical; điểm Lighthouse 4 hạng mục mobile + desktop ≥ baseline; không tràn ngang ở 320px; kiểm xong ở
  mobile + desktop, sáng + tối.

## Assumptions

- Ngưỡng desktop/mobile dùng lại breakpoint của spec 002 (1024px) cho cột trái và thanh năm.
- "~8" chốt là 8 công nghệ; với dữ liệu hiện tại, 8 đầu gồm các công nghệ có ≥ 2 project, phần còn lại (đa số 1 project)
  nằm sau "+N more".
- Mỗi lần đổi bộ lọc tạo mục lịch sử (đã chốt ở Clarifications); mở/đóng "+N more" không tạo mục lịch sử và không lưu lại.
- Chỉ lọc một công nghệ một lúc (giữ chức năng hiện có); lọc nhiều công nghệ ngoài phạm vi.
- Trang `/technologies/<slug>/` hiện có giữ nguyên, là fallback không JS; không thêm `?tech=` vào sitemap.
- Cảnh báo trùng tóm tắt đặt ở công cụ kiểm tra chạy offline (verify hoặc kiểm tra project); việc chọn công cụ nào để ở
  bước plan. Không tự ẩn, không tự sửa nội dung.
- Nội dung mới cho `itviecs-blog`: giữ tóm tắt, Claude soạn lại đoạn nội dung từ dữ liệu sẵn có, chủ site duyệt (đã chốt ở Clarifications).
- US5 nằm trong phạm vi (P3, độc lập). US4 ghi backlog, không có task trong spec 005.
- Baseline Lighthouse cho `/portfolio/` đo lại trước khi sửa (spec 002 chưa có số riêng cho trang này nếu thiếu).

## Đóng spec (2026-12-11)

### Đã giao (merge vào main)

- **PR #12** `feat/005-portfolio-filter-ux` — bộ lọc năm + công nghệ chung một aside (mobile: 2 hàng cuộn ngang; desktop:
  cột trái sticky, top 8 công nghệ + "+N more" / "Show less", link `/technologies/` khi không có JS); chip sắp theo số
  project rồi tên; trạng thái lọc một nguồn đồng bộ `?tech=<slug>` + lịch sử (Back/Forward khôi phục bộ lọc và vị trí
  cuộn, giữ query khác, `?tech=` sai bị bỏ bằng `replaceState`); CSS build-time + script inline để link chia sẻ không
  nháy; dòng trạng thái "PHP · 18 projects ✕" có live region; `verify` cảnh báo summary trùng đoạn đầu nội dung
  (`lib/summary-overlap.js`, FR-015); card > 4 ảnh có "View N screenshots"; sửa tương phản dark mode (shade `primary`
  không có trong theme). Nội dung: viết lại lead 10 project trùng summary (`itviecs-blog`, `dcorp-global-ltd`,
  `hb-electronics`, `kodo`, `mbookclub`, `my-pham-noi-tieng`, `pizza-bia`, `qtrans`, `tilray-ca`, `tittles-for-parents`).
- **Kiểm**: `npm test` 164/164; `npm run build` verify 0 lỗi, 0 cảnh báo summary; Lighthouse `/portfolio/` mobile
  98/100/100, desktop 100/100/100, CLS 0.000 (không đổi so với baseline); axe 0 vi phạm ở 7 trạng thái; không tràn
  ngang ở 320px.

### Chưa làm, theo dõi sau release (không chặn đóng spec)

`tasks.md` không còn task mở; các mục dưới lấy từ phần bỏ qua trong `quickstart.md` và backlog của spec. Cột "Khi" là
gợi ý.

| Task | Việc | Khi |
|------|------|-----|
| T012 | Kiểm quickstart §3 mục 1–10 trên Firefox và Safari (chuỗi A → B → Back → Back 3 lần mỗi trình duyệt, SC-003) — mới kiểm trên Chrome | khi rảnh |
| — | Soi bằng mắt vòng focus (`focus-visible:outline-*`) của chip và nút "+N more" | khi rảnh |
| US4 / FR-017 | Thanh năm + hàng chip dính dưới header trên mobile — đánh giá lại sau khi dùng bộ lọc 1 hàng | backlog |

### Tiếp theo

- Chưa có spec nào nối tiếp; US4 mở spec mới nếu cần.
