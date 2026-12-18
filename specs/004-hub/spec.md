# Feature Specification: Trang hub tối giản tại ngoclb.com

**Feature Branch**: `feat/004-hub`

**Created**: 2026-12-11 (cập nhật 2026-12-14 sau khi rebase lên `main` có spec 003)

**Status**: Implemented (đóng 2026-12-18, xem "Đóng spec" ở cuối)

**Input**: User description: "Spec 004 hub — trang hub tối giản tại ngoclb.com. `/` của ngoclb.com (và www) trả trang hub
tĩnh (không qua Function redirect), mọi path khác giữ nguyên redirect 1 bước hiện tại. Hub là target build thứ 4 của cùng
codebase (SITE=hub), dùng chung design token, dark mode, dữ liệu social/menu; output gộp vào bản build của project
`ngoclb-legacy`; không dùng GitHub Pages. Tối giản, hình khối + CSS + canvas trang trí nhẹ, link nổi bật tới blog / work /
about, link social (GitHub, Stack Overflow, LinkedIn, email), tên + tagline mới. Mobile-first, dark/light, WCAG 2.1 AA,
reduced-motion, progressive enhancement (không JS / canvas lỗi vẫn đủ link), canvas không chặn LCP, JS rất nhỏ (ngoại lệ
vanilla JS cho canvas hoặc sửa constitution). SEO: canonical https://ngoclb.com/, title/description/OG, JSON-LD
WebSite/Person sameAs, robots/sitemap tối thiểu. US1 hub + redirect cũ không hồi quy (P1), US2 build/deploy từ cùng repo,
thử cục bộ (P1), US3 hiệu ứng hình khối/canvas, reduced-motion, fallback tĩnh (P2), US4 dark mode đồng bộ subdomain (P3).
Phụ thuộc spec 003." — bổ sung 2026-12-14: "trang này duy trì ở mức nhỏ gọn nhất có thể nên có thể dùng vanilla JS thay vì
áp đặt dùng Alpine.js và các dependency bên ngoài, sửa constitution nếu cần."

## Bối cảnh hiện tại (khảo sát `main` @ `2a579f0` ngày 2026-12-14, spec 003 đã đóng)

| Hạng mục | Hiện trạng |
|----------|-----------|
| 3 site | `blog.ngoclb.com`, `work.ngoclb.com`, `about.ngoclb.com` đã live, cùng codebase, chọn bằng `SITE=blog\|work\|about` (registry site dùng chung), output `_site/<site>/`; indexing bật cả 3 |
| Project `ngoclb-legacy` | Gắn 4 domain: `ngoclb.com`, `www.ngoclb.com`, `luongbaongoc.com`, `www.luongbaongoc.com`. Một Function trả **mọi** request bằng đúng 1 bước redirect, chọn theo host: `ngoclb.com`/`www` → đích cuối trên blog/work/about (301) hoặc đối tác (302 affiliate); `luongbaongoc.com`/`www` → `apps.ngoclb.com/<repo>/`, CV cũ → `about.ngoclb.com/cv.pdf`, còn lại (kể cả `/`) → `about.ngoclb.com/` |
| Deploy `ngoclb-legacy` | Cloudflare **không build**: chỉ upload `legacy-domain/public/` + `functions/`. Bảng rule được sinh sẵn bằng lệnh trong repo và **commit**; CI có bước kiểm tra báo lệch khi nguồn đổi mà chưa sinh lại. Trang tĩnh duy nhất là `public/index.html` meta-refresh về blog (thực tế không bao giờ được phục vụ vì Function nhận mọi path) |
| Dữ liệu dùng chung | Hồ sơ tác giả (tên "Ngoc Luong", brand "ngoclb", role "Fullstack Developer", tagline, email, social GitHub/LinkedIn/Stack Overflow), menu Blog/Work/About sinh từ registry site |
| Theme | Lựa chọn dark/light dùng chung mọi subdomain qua cookie phạm vi `.ngoclb.com`, áp dụng trước khi hiển thị |
| Kiểm tra live | Công cụ kiểm tra live theo site; lần chạy sau ra mắt 003: `ngoclb.com` 424 URL, `www.ngoclb.com` 424, `luongbaongoc.com` 6, `www.luongbaongoc.com` 6 — 0 lỗi |
| Constitution | 1.2.0 (sửa trong spec này, xem FR-023): trên `ngoclb.com`/`www`, `/` (+ `/index.html`) là hub, `/robots.txt`, `/sitemap.xml` riêng của hub; hub dùng vanilla JS, không dependency runtime ngoài |

## Clarifications

### Session 2026-12-11 (quyết định đã chốt khi tạo spec — phương án 1C)

- Q: Hub host ở đâu? → A: Trong chính Pages project `ngoclb-legacy`; không dùng GitHub Pages hay project/host khác.
- Q: Hub được làm từ đâu? → A: Là site thứ 4 của cùng codebase (`SITE=hub`), dùng chung design token, dark mode, dữ liệu
  tác giả/social/menu với 3 site — không copy biến thể riêng.
- Q: `/` có đi qua cơ chế redirect không? → A: Không redirect; `/` trả trang hub tĩnh. (Được tinh chỉnh ở phiên 2026-12-14
  vì project nay phục vụ thêm `luongbaongoc.com`.)

### Session 2026-12-14 (sau khi rebase lên spec 003)

- Q: Project `ngoclb-legacy` phục vụ cả `luongbaongoc.com` (`/` đang 301 → `about.ngoclb.com/`), mà file tĩnh không phân
  biệt host — xử lý thế nào? → A: **Chọn theo host.** Chỉ `/`, `/robots.txt`, `/sitemap.xml` đi qua cơ chế định tuyến hiện
  có: host `ngoclb.com`/`www` nhận **nguyên văn file tĩnh của hub** (200, không redirect, không render động); host
  `luongbaongoc.com`/`www` giữ redirect như cũ. Các file còn lại của hub (style, script, ảnh, icon) được phục vụ tĩnh hoàn
  toàn dưới một tiền tố path riêng.
- Q: JS của hub? → A: Hub giữ nhỏ gọn nhất có thể: **vanilla JS, không Alpine.js, không dependency runtime bên ngoài**
  (thư viện, CDN, font ngoài). Constitution sửa nguyên tắc II cho phép điều này (thay vì ghi ngoại lệ lẻ trong spec).
- Q: Spec 003 đã xong chưa? → A: Đã merge và đóng (2026-12-14); work/about đã live ⇒ hub không còn bị chặn bởi 003.

### Session 2026-12-18

- Q: Hub có gắn GA4 (property dùng chung với 3 site) không? → A: Không. Hub không có GA4 hay script đo lường nào; 0 yêu cầu
  tới domain ngoài. Lượt đi từ hub được đo bằng referrer `ngoclb.com` trên GA4 của blog/work/about, tổng lượt xem bằng thống
  kê có sẵn phía Cloudflare (không cần script).
- Q: Khi ra mắt, Google có được index `ngoclb.com/` ngay không? → A: Có, index ngay. Output hub commit luôn ở trạng thái cho
  phép index (không công tắc theo biến môi trường); verify báo lỗi nếu output có `noindex`; bản preview `*.pages.dev` vẫn bị
  chặn index.
- Q: Hub có nút đổi theme riêng không? → A: Có — một nút nhỏ ở góc trang, dùng được bằng bàn phím, ghi lựa chọn chung cho
  mọi subdomain; không có JS thì nút ẩn và hub theo hệ điều hành.
- Q: Hiệu ứng canvas theo hướng nào? → A: Hình khối hình học (tròn, vuông, tam giác, đường nét) theo màu design token,
  trôi/xoay rất chậm, cộng parallax nhẹ theo chuột / độ nghiêng máy; tắt hết khi bật giảm chuyển động.
- Q: Hub có hiển thị ảnh chân dung không? → A: Không — trên trang chỉ có chữ + hình khối (tên/tagline là phần tử chính);
  ảnh OG khi chia sẻ dùng ảnh chân dung có sẵn.
- Q: Logo + favicon theo phương án nào (4 bản phác A–D, `assets/logo-proposals/`)? → A: **B · Prompt** — `>` cam + chữ
  `ngoclb` nét hình học + con trỏ khối `_` xanh; favicon `>_` trắng trên ô xanh primary.
- Q: Logo/favicon áp cho đâu? → A: **Cả 4 site trong spec này** (header blog/work/about thay `⌈ ngoclb ⌋`, favicon +
  manifest thay bộ của theme Hugo cũ, hub dùng cùng nguồn). FR-016 được nới cho riêng phần nhận diện thương hiệu.
- Q: Con trỏ `_` cuối logo có nhấp nháy không? → A: Có, chỉ bằng CSS, nháy tối đa ~4 s sau khi tải rồi đứng yên (≤ 5 s
  theo WCAG 2.2.2), không nháy khi bật giảm chuyển động; favicon không động.

### Session 2026-12-18 (sau converge — làm lại giao diện hub)

- Q: Dòng "Fullstack Developer" + tagline dưới tên đọc lặp ("Developer" hai lần) — đổi thế nào, ở đâu? → A: **Chỉ trên hub**,
  phương án C "prompt style": dòng 1 `> vibe-coder --fullstack` (dạng lệnh terminal, khớp logo), dòng 2 "Mostly remote,
  coding from the farm these days." Lưu thành trường riêng của hub trong hồ sơ tác giả; `role`/`tagline` dùng chung (about,
  footer, CV, JSON-LD `jobTitle`) giữ nguyên. Meta description/JSON-LD của hub vẫn nêu "Fullstack Developer" (SEO).
- Q: Title của hub có đổi theo dòng lệnh không? → A: Có — phương án C: `Ngoc Luong — vibe-coder --fullstack · ngoclb`
  (OG title bỏ `· ngoclb`); ghép từ `profile.name` + `profile.hub.command`. JSON-LD `jobTitle` và meta description giữ
  "Fullstack Developer".
- Q: Chủ đề hình ảnh của hub? → A: **Terminal + arcade** (bản 1 trong `assets/hub-proposals/`): card lối vào viền dày + bóng
  đổ cứng lệch màu theo site, nổi khi hover / lún khi bấm, nhãn `[ 01 ]` + lời gọi `READ ▶`; dòng lệnh gõ chữ + con trỏ;
  tên glitch một lần khi tải; nền lưới, scanline rất nhẹ, khung HUD 4 góc. Bản pixel/retro (bản 4) bị loại.
- Q: Font? → A: Tự host **một** font mono (JetBrains Mono, OFL, subset Latin, woff2) trong tiền tố asset của hub cho dòng
  lệnh, nhãn, nút; tên (h1, LCP) giữ font hệ thống. Không font từ CDN.
- Q: Block Blog cao lệch so với Work/About (blurb 2 dòng)? → A: 3 lối vào luôn cao bằng nhau trên cùng một hàng.
- Q: Áp phong cách này cho blog/work/about? → A: Không trong spec này (FR-016); làm ở **spec 006 (`feat/006-arcade-theme-sites`)**, mức "vỏ" (header,
  footer, card, nút, chip, phân trang), phần đọc bài giữ sạch. Spec 004 viết phần CSS component thành file dùng chung để
  006 dùng lại.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Người xem vào ngoclb.com thấy hub và đi tiếp trong 1 cú click (Priority: P1)

Người xem gõ `ngoclb.com` (hoặc `www.ngoclb.com`) thấy ngay một trang tối giản: tên, role "Fullstack Developer", tagline,
ba lối vào nổi bật Blog / Work / About và các link social (GitHub, Stack Overflow, LinkedIn, email). Một cú bấm là tới đúng
nơi. Mọi URL cũ khác trên `ngoclb.com`, và **mọi** URL của `luongbaongoc.com` (kể cả `/`), vẫn redirect đúng 1 bước như trước.

**Why this priority**: Giá trị cốt lõi của spec — domain gốc thành "danh thiếp" thay vì chỉ là cái redirect, nhưng không
được đánh đổi nguyên tắc không gãy link.

**Independent Test**: Mở `https://ngoclb.com/` và `https://www.ngoclb.com/` → 200, thấy đủ 3 lối vào + 4 link social, mỗi
link đúng đích; chạy kiểm tra live cho 4 domain → ngoài `/` (và robots/sitemap) của `ngoclb.com`/`www`, kết quả y hệt trước
khi có hub.

**Acceptance Scenarios**:

1. **Given** hub đã deploy, **When** mở `https://ngoclb.com/`, **Then** trang trả 200 (không redirect), hiển thị tên, dòng
   lệnh `> vibe-coder --fullstack` và dòng "Mostly remote, coding from the farm these days." (đọc được đầy đủ cả khi không
   chạy hiệu ứng), title là `Ngoc Luong — vibe-coder --fullstack · ngoclb`, meta description nêu "Fullstack Developer", và
   không có chữ "freelancer".
2. **Given** đang ở hub, **When** bấm Blog / Work / About, **Then** tới thẳng `https://blog.ngoclb.com/`,
   `https://work.ngoclb.com/`, `https://about.ngoclb.com/` (200, không qua redirect trung gian).
3. **Given** đang ở hub, **When** bấm GitHub / Stack Overflow / LinkedIn / email, **Then** mở đúng hồ sơ tương ứng hoặc trình
   soạn email tới địa chỉ liên hệ của tác giả; các giá trị lấy từ dữ liệu dùng chung (đổi một chỗ ⇒ hub đổi theo).
4. **Given** hub đã deploy, **When** mở `https://www.ngoclb.com/`, **Then** cũng thấy hub (200) với canonical trỏ
   `https://ngoclb.com/`.
5. **Given** hub đã deploy, **When** mở `https://luongbaongoc.com/` hoặc `https://www.luongbaongoc.com/`, **Then** vẫn 301 một
   bước tới `https://about.ngoclb.com/` như trước (không thấy hub).
6. **Given** URL cũ một bài viết `ngoclb.com/YYYY/MM/slug/`, alias cũ (vd `/contact/`, `/project/<slug>/`) hoặc link affiliate
   (vd `/vultr-vps`), **When** gọi, **Then** kết quả (mã + đích) giống hệt trước khi có hub — đúng 1 bước, giữ query.
7. **Given** người xem dùng bàn phím hoặc trình đọc màn hình, **When** duyệt hub, **Then** mọi link tới được bằng Tab theo thứ
   tự hợp lý, có focus thấy rõ, có tên truy cập được rõ nghĩa (link icon social có nhãn chữ; link email báo là email).

---

### User Story 2 - Tác giả build và deploy hub từ cùng repo, thử được cục bộ (Priority: P1)

Tác giả có một lệnh build hub và một lệnh verify. Như bảng rule redirect hiện nay, output hub được sinh vào thư mục deploy
của `ngoclb-legacy` và commit; Cloudflare tiếp tục không build. CI báo lỗi nếu nguồn hub (template, style, script, dữ liệu
dùng chung) đổi mà output commit chưa được sinh lại. Trước khi đẩy lên, tác giả chạy thử cục bộ toàn bộ project (hub ở `/`,
redirect ở mọi path khác, cả 2 nhóm host) trong môi trường giả lập Pages.

**Why this priority**: Không có đường build/deploy tái lập được thì US1 không lên production được; đồng thời đây là chốt chặn
để hub không làm hỏng redirect.

**Independent Test**: Trên repo sạch chạy lệnh build hub → output trong thư mục deploy khớp bản commit; chạy preview cục bộ →
`/` trả hub với host `ngoclb.com`, redirect với host `luongbaongoc.com`, các path cũ như production; chạy kiểm tra redirect
cục bộ → không hồi quy.

**Acceptance Scenarios**:

1. **Given** repo sạch, **When** chạy lệnh build hub, **Then** sinh trang hub hoàn chỉnh (HTML, style, script trang trí, ảnh
   OG/icon, robots, sitemap) vào thư mục deploy của `ngoclb-legacy`, dùng design token và dữ liệu chung, không phụ thuộc output
   của site khác.
2. **Given** nguồn hub hoặc dữ liệu dùng chung (vd tagline, social) đổi mà chưa sinh lại output, **When** CI chạy, **Then** bước
   kiểm tra báo lệch và CI đỏ.
3. **Given** output đã commit, **When** chạy preview cục bộ và gọi `/` với host `ngoclb.com`, `www.ngoclb.com`,
   `luongbaongoc.com`, cùng các path bài viết cũ, alias, affiliate, **Then** kết quả khớp kỳ vọng production (hub 200 cho 2 host
   ngoclb; còn lại 1 bước redirect như trước).
4. **Given** một path file tĩnh của hub trùng một URL cũ cần redirect (có trong danh sách URL cũ / bảng rule), **When** chạy
   verify, **Then** verify báo lỗi và build thất bại.
5. **Given** output hub, **When** chạy verify, **Then** kiểm tra: đủ 3 lối vào + 4 link social với URL tuyệt đối đúng, canonical
   `https://ngoclb.com/`, có title/description/OG, dữ liệu có cấu trúc hợp lệ, không có "freelancer", không tham chiếu tài
   nguyên ngoài domain, không có Alpine/thư viện, trang đọc được khi không chạy script, script trong ngân sách kích thước.

---

### User Story 3 - Hiệu ứng hình khối / canvas nhẹ, tôn trọng reduced-motion (Priority: P2)

Hub có lớp trang trí bằng hình khối và một hiệu ứng canvas nhẹ (chuyển động chậm, không gây xao nhãng) tạo cá tính. Người bật
"giảm chuyển động" thấy bản tĩnh; trình duyệt tắt script hoặc canvas lỗi vẫn thấy trang đẹp và đủ link.

**Why this priority**: Tạo ấn tượng và cá tính cho domain gốc, nhưng hub vẫn hữu dụng đầy đủ khi không có hiệu ứng.

**Independent Test**: Mở hub với: (a) bình thường, (b) bật giảm chuyển động, (c) tắt JavaScript, (d) giả lập canvas lỗi — cả 4
trường hợp đều đủ link, bố cục không vỡ, (b)(c)(d) không có chuyển động.

**Acceptance Scenarios**:

1. **Given** trình duyệt bình thường, **When** mở hub, **Then** nội dung chính (tên, tagline, các link) hiện ngay, hiệu ứng
   canvas xuất hiện sau mà không làm xê dịch bố cục và không trì hoãn hiển thị nội dung chính.
2. **Given** hệ điều hành bật giảm chuyển động, **When** mở hub, **Then** không có chuyển động liên tục (canvas không chạy
   animation, chỉ hình tĩnh hoặc ẩn); đổi cài đặt khi đang mở trang thì hiệu ứng dừng/chạy theo.
3. **Given** JavaScript bị tắt hoặc script/canvas lỗi, **When** mở hub, **Then** vẫn thấy nền trang trí tĩnh (hình khối bằng
   style) và đủ mọi link, không có thông báo lỗi hiển thị.
4. **Given** tab hub ở nền hoặc vùng canvas không hiển thị, **When** thời gian trôi, **Then** hiệu ứng tạm dừng, không tiêu tốn
   CPU/pin.
5. **Given** trình đọc màn hình, **When** duyệt hub, **Then** lớp trang trí bị bỏ qua (không đọc, không nhận focus).
6. **Given** máy có chuột (hoặc điện thoại cho đọc độ nghiêng không cần xin quyền), **When** di chuột / nghiêng máy, **Then**
   các hình khối dịch nhẹ theo (parallax), nội dung và link không xê dịch; không hiện hộp thoại xin quyền nào; bật giảm chuyển
   động thì không có parallax.

---

### User Story 4 - Theme đồng bộ với các subdomain (Priority: P3)

Người xem đã chọn dark (hoặc light) ở blog/work/about, vào `ngoclb.com` thấy hub cùng theme ngay từ khung hình đầu; đổi theme
trên hub thì sang subdomain vẫn giữ.

**Why this priority**: Tiện lợi và nhất quán, không ảnh hưởng nội dung hay SEO; cơ chế theme dùng chung đã có từ spec 003.

**Independent Test**: Chọn dark trên blog → mở `ngoclb.com` → hub dark ngay, không nháy; đổi sang light trên hub → mở about →
light.

**Acceptance Scenarios**:

1. **Given** người xem đã chọn dark ở một subdomain, **When** mở hub, **Then** hub hiện dark ngay, không nháy light.
2. **Given** người xem chưa từng chọn, **When** mở hub, **Then** theo cài đặt sáng/tối của hệ điều hành.
3. **Given** người xem đổi theme trên hub, **When** sang blog/work/about, **Then** theme mới được giữ.
4. **Given** trình duyệt chặn cookie/lưu trữ, **When** bấm nút đổi theme, **Then** theme vẫn đổi trong phiên, không lỗi.
5. **Given** JavaScript bị tắt, **When** mở hub, **Then** hub theo cài đặt sáng/tối của hệ điều hành (lựa chọn lưu ở cookie chỉ
   áp dụng khi có JS) và không hiện nút đổi theme.

---

### User Story 5 - Nhận diện thương hiệu thống nhất: logo + favicon (Priority: P2)

Người xem thấy cùng một logo `>ngoclb_` ở header blog/work/about và trên hub, cùng một favicon `>_` trên tab của cả 4
site; con trỏ cuối logo nháy vài nhịp khi trang tải rồi đứng yên.

**Why this priority**: Thay bộ favicon/manifest còn sót của theme Hugo cũ ("Chunky Poster") và làm 4 site nhận ra là một
thương hiệu; không ảnh hưởng nội dung hay link.

**Independent Test**: Build 4 site, mở trang chủ từng site: header có logo SVG (light/dark đúng màu), tab hiện favicon mới;
`/favicon.ico`, `/apple-touch-icon.png`, `/manifest.json` của blog trả file mới; bật giảm chuyển động ⇒ con trỏ không nháy.

**Acceptance Scenarios**:

1. **Given** mở bất kỳ trang nào của blog/work/about, **When** nhìn header, **Then** thấy logo `>ngoclb_` (không còn
   `⌈ ngoclb ⌋`), bấm vào về trang chủ site đó; trình đọc màn hình đọc tên "ngoclb".
2. **Given** trang vừa tải, **When** quan sát con trỏ cuối logo, **Then** nó nháy và dừng (hiện đứng yên) trong ≤ 5 s; với
   giảm chuyển động bật thì không nháy.
3. **Given** dark mode, **When** nhìn logo, **Then** chữ đổi sang màu sáng, `>` cam và con trỏ xanh vẫn đạt tương phản ≥ 3:1.
4. **Given** mở tab bất kỳ site nào (kể cả hub), **When** nhìn tab/bookmark/màn hình chính iOS-Android, **Then** thấy favicon
   `>_` mới; `manifest.json` có tên "ngoclb", không còn "Chunky Poster".
5. **Given** URL cũ `ngoclb.com/favicon.ico` (và các icon cũ trong danh sách URL cũ), **When** gọi, **Then** vẫn 301 sang blog
   như trước và blog trả icon mới (200).

---

### Edge Cases

- `ngoclb.com/` kèm query (vd `?utm_source=…`, `?p=123` từ thời WordPress) ⇒ vẫn trả hub 200 (query không làm đổi trang).
- `ngoclb.com/index.html` ⇒ tới hub trong tối đa 1 bước, không vòng lặp, không sang blog.
- `http://`, thiếu `/` cuối ⇒ hành vi chuẩn của nền tảng (HTTPS) rồi tới hub, không qua blog.
- `luongbaongoc.com/` và `www.luongbaongoc.com/` ⇒ giữ 301 → `about.ngoclb.com/`; `luongbaongoc.com/robots.txt`,
  `/sitemap.xml` ⇒ giữ hành vi hiện tại; đường dẫn dưới tiền tố asset của hub trên host luongbaongoc là path chưa từng tồn tại,
  phục vụ file tĩnh là chấp nhận được.
- `ngoclb.com/robots.txt`, `/sitemap.xml` (trước đây redirect sang blog) ⇒ từ nay là bản riêng của hub. Các URL feed/sitemap cũ
  khác (`/index.xml`, `/sitemap_index.xml`, `/:section/index.xml`…) vẫn redirect như cũ.
- Icon trình duyệt: icon của hub nằm dưới tiền tố asset riêng và được khai báo trong trang; `/favicon.ico`,
  `/favicon-*.png`, `/apple-touch-icon.png`, `/android-chrome-*.png` (có trong danh sách URL cũ) giữ 301 sang blog như trước.
  Mọi path tĩnh của hub phải được verify không trùng URL cũ.
- Path không tồn tại (`ngoclb.com/abc`) ⇒ giữ hành vi hiện tại (301 sang blog). Hub có `404.html` tối giản **chỉ** cho path
  tĩnh không tồn tại dưới tiền tố asset của hub (tránh nền tảng trả trang hub 200 cho URL rác); không ảnh hưởng path khác.
- `www.ngoclb.com/` ⇒ phục vụ hub (không thêm bước redirect), canonical về apex.
- Màn hình rất nhỏ (≤ 320px), zoom 200%, chữ phóng to ⇒ link không tràn, không bị canvas đè, vùng bấm ≥ 44×44px.
- Trình duyệt chỉ cho đọc độ nghiêng sau khi xin quyền (vd Safari iOS), máy cảm ứng không chuột ⇒ không parallax, hình
  khối vẫn trôi chậm; không xin quyền.
- Chế độ tương phản cao / forced colors ⇒ link và focus vẫn thấy rõ; lớp trang trí không che chữ.
- Font tự host chưa tải xong hoặc lỗi ⇒ dùng font mono hệ thống (không chữ vô hình, không xê dịch đáng kể); hiệu ứng gõ chữ
  vẫn đúng độ rộng vì tính theo ký tự.
- Logo nhấp nháy vô hạn sẽ vi phạm WCAG 2.2.2 ⇒ con trỏ chỉ nháy ≤ 5 s rồi đứng yên; tab nền/quay lại không nháy lại
  (animation chỉ chạy một lần mỗi lần tải trang).
- Trình duyệt cache favicon cũ lâu ⇒ chấp nhận (giữ nguyên path để URL cũ không gãy); file SVG favicon mới đặt path mới.
- Bot/crawler không chạy script ⇒ thấy đủ nội dung, link, dữ liệu có cấu trúc.
- Bản preview của `ngoclb-legacy` (`*.pages.dev`) phục vụ cùng file hub đã commit ⇒ phải bị chặn index ở tầng phản hồi (không
  sửa file hub), để không trùng nội dung với `ngoclb.com`.
- Thêm hub vào registry site không được làm menu chung của blog/work/about tự sinh thêm mục hub, hay làm verify/redirect của 3
  site đổi hành vi.
- Lần ra mắt: project `ngoclb-legacy` đã có deploy production và domain đã gắn ⇒ deploy hub là một bản deploy thường, không thao
  tác lại domain (tránh lặp sự cố 522 của spec 003).

## Requirements *(mandatory)*

### Functional Requirements

**Nội dung & điều hướng**

- **FR-001**: `https://ngoclb.com/` và `https://www.ngoclb.com/` trả trang hub 200, không redirect, với bất kỳ query nào. Nội
  dung trả về là nguyên văn file hub đã build (không render động).
- **FR-002**: Hub hiển thị tên tác giả, dòng lệnh `> vibe-coder --fullstack` và dòng "Mostly remote, coding from the farm
  these days." — lấy từ trường riêng của hub trong hồ sơ tác giả dùng chung (không sửa `role`/`tagline` của 3 site); title
  = `<tên> — <dòng lệnh> · ngoclb` (OG title bỏ `· ngoclb`); meta description và JSON-LD `jobTitle` vẫn dùng role
  "Fullstack Developer"; chữ "freelancer" không xuất hiện trong output hub. Trang không có ảnh
  (không chân dung, không ảnh nội dung): phần tử lớn nhất là chữ; mọi hình ảnh trang trí do style/canvas vẽ.
- **FR-003**: Hub có 3 lối vào nổi bật Blog, Work, About trỏ URL tuyệt đối tới trang chủ `blog.ngoclb.com`, `work.ngoclb.com`,
  `about.ngoclb.com` (đích trả 200 trực tiếp), mỗi lối vào có nhãn và một dòng mô tả ngắn; nhãn/URL/mô tả lấy từ registry site
  dùng chung.
- **FR-004**: Hub có link social GitHub, Stack Overflow, LinkedIn và email (liên kết gửi thư) lấy từ dữ liệu dùng chung; link
  icon có nhãn chữ cho công nghệ hỗ trợ.
- **FR-005**: Mọi link của hub dùng được bằng bàn phím (thứ tự Tab hợp lý, focus thấy rõ), có tên truy cập được, tương phản đạt
  WCAG 2.1 AA ở cả light và dark, vùng bấm tối thiểu 44×44px trên mobile.
- **FR-006**: Toàn bộ nội dung và link của hub hiển thị đầy đủ khi không chạy script và khi lớp trang trí lỗi (progressive
  enhancement).

**Hiệu ứng trang trí & ngân sách**

- **FR-007**: Hub có lớp trang trí bằng hình khối (style) luôn hiện, cộng một hiệu ứng canvas nhẹ được nạp sau nội dung chính:
  hình khối hình học (tròn, vuông, tam giác, đường nét) theo màu design token của theme hiện tại, trôi/xoay rất chậm. Lớp
  trang trí ẩn với công nghệ hỗ trợ, không nhận focus, không chặn bấm vào link.
- **FR-007a**: Hình khối có parallax nhẹ theo vị trí chuột (thiết bị có chuột) và theo độ nghiêng máy (chỉ khi trình duyệt cho
  đọc mà không cần hỏi quyền — hub không bao giờ hiện hộp thoại xin quyền cảm biến). Parallax chỉ dịch lớp trang trí, biên độ
  nhỏ, chuyển động mượt; nội dung và link đứng yên. Đổi theme thì màu hình khối đổi theo.
- **FR-008**: Khi người dùng bật giảm chuyển động, hub không có chuyển động liên tục và không parallax; thay đổi cài đặt trong lúc xem được áp dụng
  ngay.
- **FR-009**: Hiệu ứng tạm dừng khi tab ẩn hoặc vùng hiệu ứng ngoài màn hình; không làm xê dịch bố cục; không trì hoãn hiển thị
  nội dung lớn nhất.
- **FR-010**: Hub giữ nhỏ gọn nhất có thể: script viết bằng vanilla JS, không Alpine.js, không thư viện, không bắt buộc cho chức
  năng; không tải tài nguyên runtime từ domain ngoài (script, style, font, ảnh từ CDN, kể cả GA4/analytics); style chỉ
  gồm phần hub thực dùng (không nạp nguyên stylesheet của các site khác). Ngân sách: script ≤ 5 KB nén (gồm cả phần đổi theme).
  Font tự host được phép (một font mono, file trong tiền tố asset của hub), tính vào ngân sách tổng của SC-006.
- **FR-010a**: Giao diện hub theo chủ đề **terminal + arcade**: 3 lối vào là card viền dày, bóng đổ cứng lệch màu theo site
  (blog primary, work accent, about neutral), **cao bằng nhau** trên cùng hàng, nổi khi hover/focus, lún khi bấm, có nhãn
  trang trí (`[ 01 ]`, `READ ▶`) ẩn với công nghệ hỗ trợ; link social và nút theme cùng ngôn ngữ (viền + bóng cứng); dòng lệnh
  hiện dần kiểu gõ chữ bằng CSS (chữ đầy đủ có sẵn trong HTML), con trỏ nháy tối đa 4 nhịp rồi đứng yên; tên glitch một lần
  (≤ 1 s) khi tải, không nhân đôi chữ cho trình đọc màn hình; nền lưới + scanline nhẹ + khung HUD 4 góc (trang trí, `aria-hidden`,
  không chặn bấm). Mọi hiệu ứng tắt khi giảm chuyển động; forced colors bỏ bóng/nền trang trí; tương phản chữ (kể cả nhãn)
  đạt AA ở cả hai theme. Phần CSS card/nút/nhãn nằm trong một file component dùng chung để site khác dùng lại sau (spec 006 (`feat/006-arcade-theme-sites`)).

**Theme**

- **FR-011**: Hub có dark/light theo cùng design token với các site khác; áp dụng lựa chọn theme dùng chung của các subdomain
  trước khi hiển thị (không nháy); chưa chọn ⇒ theo hệ điều hành; lưu trữ bị chặn ⇒ không lỗi.
- **FR-012**: Hub có một nút đổi theme nhỏ ở góc trang (không cạnh tranh với 3 lối vào), dùng được bằng bàn phím, có tên
  truy cập được và báo trạng thái hiện tại cho công nghệ hỗ trợ; lựa chọn đổi trên hub được ghi chung cho các subdomain.
  Không có JS thì nút không hiển thị (không để lại nút chết).

**SEO**

- **FR-013**: Hub có canonical `https://ngoclb.com/` (cả khi mở qua `www`), title chứa brand + role, meta description, Open
  Graph/Twitter card (tiêu đề, mô tả, URL `https://ngoclb.com/`, ảnh = ảnh chân dung có sẵn trong hồ sơ tác giả, URL
  tuyệt đối truy cập được, có kích thước khai báo).
- **FR-014**: Hub có dữ liệu có cấu trúc `WebSite` (URL `https://ngoclb.com/`) và `Person` (tên, role, URL, `sameAs` gồm các hồ sơ
  social và 3 subdomain) hợp lệ theo trình kiểm tra dữ liệu có cấu trúc.
- **FR-015**: Trên host `ngoclb.com`/`www`, `/robots.txt` và `/sitemap.xml` là bản riêng của hub: sitemap chỉ chứa
  `https://ngoclb.com/`; robots cho phép index và trỏ sitemap đó. Hub được index ngay khi ra mắt: output commit không có
  công tắc indexing, không có `noindex`; verify báo lỗi nếu có. Bản preview `*.pages.dev` bị chặn index (vd header phản
  hồi), production thì không. Trên
  host `luongbaongoc.com`/`www`, hai path này giữ hành vi hiện tại.

**Build, deploy & redirect**

- **FR-016**: Hub là site thứ 4 của cùng codebase (`SITE=hub`) với lệnh build và verify riêng; dùng chung design token, hồ sơ tác
  giả, social, registry site và phần partial phù hợp (vd khởi tạo theme) — không copy biến thể song song. Thêm hub không làm
  thay đổi output, menu hay verify của blog/work/about, **trừ** phần nhận diện thương hiệu dùng chung (FR-024–FR-026).
- **FR-017**: Output hub được sinh vào thư mục deploy của `ngoclb-legacy` và commit cùng bảng rule (Cloudflare tiếp tục không
  build); CI kiểm tra output commit khớp với nguồn hiện tại và báo lỗi khi lệch.
- **FR-018**: Định tuyến của `ngoclb-legacy` chọn theo host: `/`, `/index.html` (và `/robots.txt`, `/sitemap.xml`) trên
  `ngoclb.com`/`www` trả
  nguyên file tĩnh của hub; trên `luongbaongoc.com`/`www` giữ redirect hiện tại. File tĩnh còn lại của hub nằm dưới một tiền
  tố path riêng, được phục vụ trực tiếp không qua cơ chế redirect.
- **FR-019**: Mọi path khác (ngoài FR-018) trên cả 4 domain giữ nguyên hành vi redirect hiện tại (mã, đích, giữ query, đúng 1
  bước). Hub không thêm, bớt hay đổi rule redirect nào.
- **FR-020**: Verify thất bại nếu một path file tĩnh của hub trùng một URL cũ cần redirect (theo danh sách URL cũ của site Hugo +
  bảng rule legacy), trừ ngoại lệ có chủ đích: `/`, `/index.html`, `/robots.txt`, `/sitemap.xml`.
- **FR-021**: Có cách chạy thử cục bộ project `ngoclb-legacy` (hub + redirect, giả lập được từng host) và công cụ kiểm tra
  redirect hiện có chạy được với nó: `/` của host ngoclb mong đợi 200 hub, mọi URL cũ còn lại (gồm host luongbaongoc) mong đợi
  như trước.
- **FR-022**: Công cụ kiểm tra live sau deploy xác nhận `ngoclb.com/` và `www.ngoclb.com/` trả hub 200, `luongbaongoc.com/` và
  `www.` vẫn 301 → about, và toàn bộ URL cũ còn lại của 4 domain không hồi quy. Tài liệu `ngoclb-legacy` được cập nhật (lệnh
  build hub, thư mục output, định tuyến theo host, thử cục bộ, kiểm tra sau deploy).

**Tài liệu nền**

- **FR-023**: Constitution 1.2.0 (đã sửa trong nhánh spec này): nguyên tắc I — trên host `ngoclb.com`/`www`, `/` và `/index.html`
  là trang hub 200, `/robots.txt` và `/sitemap.xml` là bản riêng của hub; mọi path khác của domain cũ (kể cả
  `luongbaongoc.com/`) vẫn redirect 1 bước; nguyên tắc II — hub dùng vanilla JS, không Alpine, không dependency runtime
  ngoài, script chỉ để trang trí/progressive enhancement, tôn trọng giảm chuyển động; nguyên tắc IV — canonical hub là
  `ngoclb.com`; ràng buộc kỹ thuật thêm hub vào mô hình nhiều site.

**Thương hiệu (logo + favicon)**

- **FR-024**: Logo phương án B (`>` accent + chữ `ngoclb` dựng bằng nét hình học + con trỏ khối primary) từ **một nguồn SVG
  duy nhất**, không phụ thuộc font. Ở header blog/work/about: thay chữ `⌈ ngoclb ⌋`, là link về trang chủ site hiện tại với
  tên truy cập được "ngoclb — <Tên site> home". Trên hub: logo nhỏ chỉ để trang trí (không link vì đang ở `/`, ẩn với công
  nghệ hỗ trợ vì h1 đã nêu tên). chữ theo màu chữ của theme (light/dark), `>` và con trỏ đạt tương
  phản ≥ 3:1 trên nền ở cả hai theme; không gây xê dịch bố cục (kích thước khai báo).
- **FR-025**: Con trỏ cuối logo nháy bằng CSS (không JS) tối đa ~4 s kể từ khi tải trang rồi đứng yên ở trạng thái hiện;
  không nháy khi `prefers-reduced-motion: reduce`; tổng phần thêm ≤ 1 KB CSS. Favicon không động.
- **FR-026**: Bộ favicon sinh từ cùng nguồn: SVG, ICO (16+32), PNG 16/32, `apple-touch-icon` 180, `android-chrome` 192/512,
  `manifest.json` (tên "ngoclb", `theme_color` primary) — thay bộ của theme cũ **tại cùng path** trên blog/work/about (URL cũ
  vẫn 200), khai báo `<link rel="icon">`/`apple-touch-icon`/`manifest` trong head 3 site. Hub dùng cùng icon dưới tiền tố
  asset của hub (không giành path gốc trên `ngoclb.com`). Footer 3 site đổi chữ `⌈ ngoclb ⌋` thành `ngoclb` (chữ đậm), không
  dùng logo hình ở footer. `theme-color` theo theme hệ điều hành (nền sáng / nền tối), không cố định một màu.

### Key Entities *(include if feature involves data)*

- **Hồ sơ tác giả** (đã có): tên, brand, role, tagline, email, social — nguồn duy nhất cho hub và 3 site.
- **Registry site** (đã có, thêm `hub`): khóa, origin, tên, mô tả; hub dùng 3 mục blog/work/about làm lối vào, còn bản thân
  hub không xuất hiện trong menu của 3 site.
- **Danh sách file tĩnh của hub**: các path được phục vụ trên `ngoclb.com` (`/`, robots, sitemap, icon và mọi file dưới tiền
  tố asset) — dùng cho định tuyến, cho verify không trùng URL cũ và cho kiểm tra lệch output.
- **Bộ nhận diện** (mới): nguồn SVG logo + icon (một chỗ), các file favicon/manifest sinh ra, màu token dùng trong logo.
- **Quy tắc redirect domain cũ** (đã có): nguồn (host + path), đích cuối, mã 301/302 — không đổi bởi spec này.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `ngoclb.com/` và `www.ngoclb.com/` trả 200 hub; 100% trong 3 lối vào + 4 link social đúng đích, đích trả 200
  (email mở trình soạn thư) — người xem tới bất kỳ đích nào trong đúng 1 cú bấm.
- **SC-002**: 100% URL cũ của 4 domain ngoài các path của hub trên host ngoclb cho kết quả (mã + đích) giống hệt trước khi có hub
  (mốc: 424 + 424 + 6 + 6 URL của lần kiểm tra live sau spec 003); 0 redirect chuỗi; `luongbaongoc.com/` vẫn 301 → about.
- **SC-003**: Hub đạt Core Web Vitals xanh trên mobile (LCP < 2.5s, CLS < 0.1, INP < 200ms) và điểm Performance, Accessibility,
  SEO, Best Practices ≥ 95 trên công cụ đo chuẩn, ở cả light và dark.
- **SC-004**: 0 lỗi truy cập mức nghiêm trọng/serious khi kiểm tra tự động; 100% link thao tác được chỉ bằng bàn phím.
- **SC-005**: Với giảm chuyển động bật, script tắt hoặc canvas lỗi: 100% link vẫn hiện và dùng được, 0 chuyển động liên tục.
- **SC-006**: Tổng dung lượng tải lần đầu của hub ≤ 50 KB nén (gồm font tự host, không tính ảnh OG), script ≤ 5 KB nén; 0 yêu
  cầu tới domain ngoài.
- **SC-007**: Dữ liệu có cấu trúc của hub 0 lỗi trên trình kiểm tra; canonical và `og:url` = `https://ngoclb.com/`.
- **SC-008**: Tác giả build + chạy thử cục bộ hub cùng redirect bằng tối đa 2 lệnh; kiểm tra live sau deploy đạt SC-001 và SC-002
  trong vòng 30 phút kể từ lúc merge.
- **SC-009**: Đổi một giá trị social/tagline ở dữ liệu dùng chung ⇒ CI báo hub cần sinh lại; sau khi sinh lại, hub và 3 site cùng
  đổi, không sửa template nào.
- **SC-010**: Theme đã chọn ở subdomain giữ nguyên khi mở hub và ngược lại, 0 lần nháy màu sai.
- **SC-011**: 100% trang của 4 site có logo + favicon mới từ cùng nguồn; 0 chỗ còn "Chunky Poster" hay `⌈ ngoclb ⌋` trong
  header; con trỏ ngừng nháy ≤ 5 s (0 lỗi WCAG 2.2.2); logo + CSS nháy thêm ≤ 3 KB mỗi trang (gzip).

## Assumptions

- Spec 003 đã merge và đóng; blog/work/about, cookie theme dùng chung, registry site, hồ sơ tác giả và bảng rule đích cuối có sẵn
  trên `main`. Hub có thể ra mắt ngay khi xong.
- Tên hiển thị là "Ngoc Luong" (hồ sơ tác giả), brand "ngoclb"; title dạng nhất quán với quy ước `· ngoclb` của 3 site (chốt cụ
  thể ở plan).
- Mô tả ngắn cho từng lối vào lấy từ mô tả site trong registry (hoặc bản rút gọn do Claude soạn, chủ site duyệt trước khi merge).
- Hub chỉ có một trang (`/`) bằng tiếng Anh (cộng `404.html` cho path asset không tồn tại, xem Edge Cases); không feed, không bình luận, không GA4/analytics
  phía trình duyệt (đo qua referrer ở 3 site và thống kê phía Cloudflare).
- `www.ngoclb.com/` phục vụ cùng trang hub thay vì redirect về apex; trùng lặp xử lý bằng canonical.
- Ảnh OG của hub là ảnh chân dung có sẵn (bản đã tối ưu, phục vụ từ `ngoclb.com` dưới tiền tố asset của hub hoặc URL tuyệt đối
  trên about); không sinh ảnh OG riêng trong spec này.
- Tiền tố path asset của hub là path chưa từng tồn tại trên site Hugo cũ hay trong bảng rule.
- Trả file hub qua cơ chế định tuyến theo host chỉ thêm độ trễ không đáng kể so với file tĩnh thuần; vẫn nằm trong ngân sách
  Core Web Vitals.
- Không cần đổi cấu hình Pages project `ngoclb-legacy` (không build, output `public`, watch paths `legacy-domain/*`) ngoài việc
  thư mục deploy có thêm file hub; không tạo project hay domain mới.
- Hiệu ứng canvas là trang trí trừu tượng (hình khối hình học trôi chậm + parallax nhẹ), không chứa thông tin; bố cục, số
  lượng hình, biên độ chốt ở plan.

## Đóng spec (2026-12-18)

### Đã giao (merge vào main)

- **PR #17** `feat/004-hub` — hub tĩnh ở `ngoclb.com/` + `www.ngoclb.com/` (`SITE=hub`, target build thứ 4): giao diện
  terminal + arcade (FR-010a, R15) — dòng lệnh `> vibe-coder --fullstack`, 3 card Blog / Work / About, nút social, canvas
  hình khối + parallax; mọi hiệu ứng tắt khi giảm chuyển động, tắt JS vẫn đủ link. Title
  `Ngoc Luong — vibe-coder --fullstack · ngoclb` (phương án C, T073); câu chữ ở `profile.hub`. Font JetBrains Mono 700 tự
  host (subset 4.6 KB); JS 2.79 KB gzip, tổng 15.5 KB, 0 host ngoài. Định tuyến theo host trong `legacy-domain/`
  (`_routes.json`, `functions/_rules.js` sinh từ `generate-rules.mjs`); redirect legacy còn lại giữ nguyên. Logo `>ngoclb_` +
  favicon/manifest chung 4 site (US5, R14a). Constitution 1.2.0 (ngoại lệ nguyên tắc I cho `/`, `/index.html`,
  `/robots.txt`, `/sitemap.xml` trên host `ngoclb.com`).
- **Sửa sau review/converge** (Phase 9–13): làm lại giao diện hub theo terminal + arcade, title theo dòng lệnh; output
  blog/work/about khớp `main` ngoài phần brand (FR-016, T057).
- **Kiểm**: `npm test` 244 pass; `npm run build` (brand:check + 4 site + `legacy:check`) xanh. Sau merge (T058, phần tự
  động, ~2026-12-18 08:27Z): `check-live` `ngoclb.com` 426 URL, `www.ngoclb.com` 426, `luongbaongoc.com` 7,
  `www.luongbaongoc.com` 7 — đều 0 lỗi; `ngoclb.com/` và `www.ngoclb.com/` trả 200 trang hub, không `X-Robots-Tag`;
  `ngoclb-legacy.pages.dev/` có `X-Robots-Tag: noindex`.

### Chưa làm, theo dõi sau release (không chặn đóng spec)

Cột "Khi" là gợi ý.

| Task | Việc | Khi |
|------|------|-----|
| T055 | Chủ site duyệt câu chữ hub (`profile.hub.*`, title, `HUB.description`, blurb 3 site, nhãn social, 404); sửa ⇒ sinh lại output | sớm |
| T056 | Kiểm thủ công trên production: mobile + desktop × sáng/tối, giảm chuyển động, tắt JS, forced colors; Lighthouse mobile ≥ 95 (SC-003), axe 0 serious/critical (SC-004), Network ≤ 50 KB gzip (SC-006), Schema/Rich Results 0 lỗi (SC-007) | sớm |
| T058 | Kiểm theme chéo subdomain (quickstart §5 bước 1–2, SC-010); Search Console: nộp `https://ngoclb.com/sitemap.xml` | sớm |

### Tiếp theo

- **Spec 006** (`feat/006-arcade-theme-sites`): áp vỏ terminal + arcade (`src/assets/css/arcade.css`) cho blog / work / about.
- Trang gốc `apps.ngoclb.com/` (danh sách app) — spec sau.
