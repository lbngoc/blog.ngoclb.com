# Research — 005 Portfolio filter UX

Hiện trạng đã đọc: `src/pages/portfolio.njk` (Alpine `x-data="{ active: 'all' }"`, `<ul>` 27 chip + nút "All", `li[data-tech="a|b"]`
với `x-show`, section năm `x-show="visible > 0"`), `src/assets/js/main.js` (`projectDialog` pushState `{project}` +
`onPop`; `yearSpy` `count()` / `jump()` dùng `replaceState(history.state, "", "#y-YYYY")`), `scripts/verify.mjs`
(offline, chạy trong `npm run build`, đã có nhóm `warnings`), `scripts/check-project-links.mjs` (gọi mạng).

## R1. Bố cục: một danh sách chip duy nhất cho mobile + desktop

- **Decision**: Gộp thanh năm và bộ lọc vào một cột `<aside>` duy nhất (cột trái của grid hiện có). Thứ tự DOM = thứ tự
  hiển thị ở mọi breakpoint: **thanh năm → bộ lọc**. Mobile (< `lg`): hai hàng cuộn ngang (`flex overflow-x-auto`, không
  wrap). Desktop (`lg`): cột dính `lg:sticky lg:top-20 lg:self-start`, `lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto`
  (FR-005), chip xếp `flex-wrap`. Cột trái nới từ `8rem` lên ~`12rem` để chip "Yii Framework 3" không vỡ.
- **Rationale**: Một nguồn markup (Constitution III), không nhân đôi 27 link. Không dùng `order` CSS để tránh lệch thứ tự
  focus/đọc so với hiển thị (WCAG 1.3.2 / 2.4.3). Thanh năm phản ứng theo bộ lọc nhưng là hàng ngắn (≤ 7 mục) nên đặt
  trên vẫn rõ.
- **Alternatives**: (a) Giữ bộ lọc trên thanh năm ở mobile như spec 002 bằng `order` ⇒ lệch focus order; (b) hai bản markup
  (mobile/desktop) ⇒ trùng lặp, gấp đôi link trong DOM. Đổi thứ tự mobile so với spec 002 (thanh năm lên trên) đã ghi vào
  spec (Clarifications 2026-12-11, ngoại lệ FR-021).

## R2. Thứ tự và số đếm công nghệ

- **Decision**: Filter mới `techFilterTerms(terms, projects)` trong `lib/collections/portfolio.js`: mỗi term →
  `{ name, slug, url, count }` với `count` = số **project** trong `items`; sắp `count` giảm dần, bằng nhau
  `name.localeCompare(…, "en", { sensitivity: "base" })`. Thêm `rank` (index) để template đánh dấu `index ≥ 8` là "extra".
- **Rationale**: Hàm thuần, test được bằng `node --test`; `termsOf` hiện sắp theo slug và đếm cả bài viết (hiện chưa có bài
  nào dùng `technologies`, nhưng spec nói "N projects").
- **Alternatives**: Sắp trong Nunjucks (`sort` lồng) — khó đọc, không test được.

## R3. Thu gọn desktop "+N more" có fallback không JS

- **Decision**: Chip hạng ≥ 8 render sẵn class ẩn ở desktop (`lg:hidden`) — không cần JS để thu gọn ⇒ không nhảy cột trái
  khi Alpine khởi động. Nút "+N more" là **link thật** `<a href="/technologies/">` (trang danh sách technology có sẵn);
  có JS ⇒ chặn điều hướng, bật `expanded`, đổi chữ "Show less", `aria-expanded` + `aria-controls` trỏ danh sách. Chip
  đang chọn luôn bỏ `lg:hidden` (FR-004). Mobile luôn hiện đủ (class chỉ áp ở `lg`).
- **Rationale**: Không JS vẫn tới mọi công nghệ (qua `/technologies/`); không CLS; trạng thái mở không lưu (spec Assumptions).
- **Alternatives**: `x-show` trên chip extra ⇒ ẩn cả ở mobile, nháy khi khởi động; `<details>` ⇒ không ép được "chip đang
  chọn luôn hiện" và khó dùng chung với hàng mobile.

## R4. Trạng thái lọc khi tải `?tech=` không nháy, không CLS (FR-009)

- **Decision**: Visibility do **CSS theo thuộc tính** điều khiển, không do `x-show`:
  - Card `li`, section năm và link năm mang `data-techs="php wordpress webpack"` (slug cách nhau bằng khoảng trắng; với
    section/link năm là hợp các công nghệ của năm đó).
  - Trang portfolio sinh một khối `<style>` lúc build, mỗi slug một rule:
    `[data-tech-active="php"] :is([data-card],[data-year-sec],[data-year-link]):not([data-techs~="php"]){display:none}`
    (27 rule, ~3 KB, chỉ trên `/portfolio/`).
  - Một `<script>` inline nhỏ đặt **ngay đầu `<main>`** (trước timeline): đọc `?tech`, hạ chữ thường, đối chiếu danh sách
    slug hợp lệ nhúng sẵn, hợp lệ ⇒ `document.documentElement.dataset.techActive = slug`. Dòng trạng thái lọc render sẵn
    (ẩn bằng CSS khi không có `data-tech-active`) và được điền tên/số bởi script inline thứ hai đặt ngay sau nó (đọc
    `data-name`/`data-count` từ chip — chip đã parse trước đó vì aside đứng trước cột chính trong DOM). Script inline thứ
    ba ngay trước `</main>` sửa số đếm trong tiêu đề năm theo bộ lọc (đếm `data-techs`), để số đúng ngay lần vẽ đầu.
  - Mọi số đếm (năm, dòng trạng thái, live region) dùng **một** quy tắc: số `[data-card]` có `data-techs` chứa `active`
    (rỗng ⇒ tất cả) — không dựa vào layout (`offsetParent`), test được trong sandbox.
  - Alpine `portfolioFilter` khởi tạo `active` từ `dataset.techActive` và mỗi lần đổi chỉ ghi lại thuộc tính đó ⇒ một nguồn
    trạng thái duy nhất; bỏ `x-show` trên card/section/link năm. Số đếm theo năm vẫn `x-text` (không đổi chiều cao).
- **Rationale**: Script inline đồng bộ chạy trước lần vẽ đầu ⇒ trang hiện thẳng trạng thái đã lọc; CSS thuần không phụ
  thuộc thời điểm Alpine nạp (`defer`). Không cần `:has()`.
- **Alternatives**: (a) `x-show` + `x-cloak` toàn bộ feed ⇒ trống trang tới khi Alpine chạy, xấu LCP; (b) để Alpine lọc sau
  khi nạp ⇒ nháy danh sách đầy đủ + CLS; (c) Pages Function lọc ở edge ⇒ thêm hạ tầng cho một trang tĩnh (trái Constitution V).

## R5. URL và lịch sử (FR-007, FR-008, FR-008a, FR-010)

- **Decision**:
  - Đổi lọc do người dùng: `replaceState` mục hiện tại để lưu `scroll: scrollY` (giữ nguyên các khoá khác của
    `history.state`), rồi `pushState({ tech: slug|null }, "", url)` với `url` dựng bằng `URL`/`URLSearchParams` (set/xoá
    `tech`, giữ tham số khác, bỏ hash `#y-…`).
  - `popstate` (handler trong `portfolioFilter`): bỏ qua nếu `history.state?.project` (đó là việc của `projectDialog`); đọc
    `tech` từ `location.search`, nếu khác `active` ⇒ áp và khôi phục `history.state?.scroll` trong `requestAnimationFrame`.
  - Slug không hợp lệ/rỗng lúc tải ⇒ `replaceState` xoá `tech` (không thêm mục lịch sử).
  - Hộp thoại: `projectDialog` đã `pushState` từ URL hiện tại và đóng bằng `history.back()` ⇒ tự quay về
    `/portfolio/?tech=…`; chỉ cần kiểm, không sửa. `yearSpy.jump` dùng `"#y-YYYY"` tương đối ⇒ giữ query; giữ nguyên.
  - FR-008a: sau khi áp lọc mới, nếu `statusLine.getBoundingClientRect().top` < chiều cao header (64px) hoặc ngoài màn
    hình ⇒ `scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" })` với `scroll-mt-20`; không đổi focus.
- **Rationale**: `state.project` vs `state.tech` tách bạch nên hai component cùng nghe `popstate` không giẫm nhau. Lưu scroll
  thủ công vì trình duyệt khôi phục scroll **trước** khi feed đổi chiều cao ⇒ sai vị trí.
- **Alternatives**: `scrollRestoration = "manual"` toàn trang — ảnh hưởng cả reload; không cần.

## R6. Tương tác chip, dòng trạng thái, a11y

- **Decision**: Chip = `<a href="/technologies/<slug>/">` (FR-011); handler chỉ chặn click chuột trái không modifier (giống
  `projectDialog.onClick`). Chip đang chọn có `aria-current="true"` (đúng ngữ nghĩa link) + style rõ không chỉ màu (viền/✓).
  Bấm lại chip đang chọn ⇒ bỏ lọc. Bỏ nút "All" (dòng trạng thái ✕ thay thế). Dòng trạng thái: "<Name> · N project(s)" +
  `<button aria-label="Clear filter">✕</button>`, cao ≥ 44px vùng chạm. Live region riêng `role="status"` (sr-only, luôn có
  trong DOM) cập nhật "N projects" khi người dùng đổi lọc — không phát khi tải trang. Bỏ lọc bằng ✕ ⇒ focus về chip vừa bỏ
  nếu còn hiện, không thì chip đầu danh sách. Mobile: chip được chọn ngoài khung ⇒ cuộn **riêng hàng chip**
  (`row.scrollTo({ left })`, không dùng `scrollIntoView` để khỏi cuộn trang).
- **Rationale**: Link thật cho fallback + mở tab mới; `aria-current` hợp với link hơn `aria-pressed`.
- **Alternatives**: `<button aria-pressed>` + `<noscript>` link — hai bản markup.

## R7. Cảnh báo summary gần trùng (FR-015, FR-016)

- **Decision**: Hàm thuần `summaryOverlap(summary, markdownBody)` ở `lib/summary-overlap.js`:
  - Chuẩn hoá: bỏ cú pháp markdown/HTML, hạ chữ thường, bỏ dấu câu, gộp khoảng trắng, bỏ mạo từ đầu `a|an|the`.
  - "Đoạn đầu" = câu đầu và đoạn văn đầu của nội dung (thử cả hai).
  - Trùng khi: bằng nhau; hoặc chuỗi ngắn nằm trọn trong chuỗi dài **và** dài ≥ 60% chuỗi dài; hoặc hệ số Dice trên
    bigram ký tự ≥ 0.8 (ngưỡng FR-015; chủ site chốt 2026-12-11: các ca ở ngưỡng này là trùng thật nên viết lại summary/đoạn đầu, không phải báo nhầm). Trả `{ match, score, lead }`.
  - `findSummaryOverlaps(dir)` (đọc `*.md` qua `splitFrontMatter`) và `formatSummaryWarnings(list)` cùng file, để test
    bằng thư mục tạm thay vì thêm file vào `content/projects/` (sẽ lệch inventory). `scripts/verify.mjs` chỉ gọi hai hàm
    này và `console.warn`, **không** đẩy vào `errors`.
- **Rationale**: `verify` offline và chạy ở mọi `npm run build` (FR-016); `check:projects` gọi mạng nên không hợp. Ngưỡng 60%
  cho containment chặn báo nhầm kiểu summary ngắn "Web app" nằm trong đoạn dài. Kiểm 0 báo nhầm trên 25 project hiện có
  bằng test.
- **Alternatives**: Levenshtein (tốn hơn, nhạy độ dài); Jaccard theo từ (yếu với câu ngắn); cảnh báo trong
  `validate-front-matter` (chỉ thấy front matter, không thấy nội dung).

## R8. "View T screenshots" (FR-018)

- **Decision**: Card có `n > 4` ảnh: thêm link `data-project-open data-index="0"` dưới gallery, chữ "View {{n}} screenshots",
  `aria-label="View {{n}} screenshots of {{title}}"`; tận dụng `projectDialog.onClick` sẵn có. Card 0–4 ảnh: không thêm.
- **Rationale**: Không cần JS mới; không JS ⇒ link tới `/project/<slug>/`.

## R9. SEO, hiệu năng, đo đạc

- **Canonical**: `/portfolio/?tech=` là cùng file `/portfolio/index.html` ⇒ canonical đã là `/portfolio/`, sitemap chỉ có
  `/portfolio/` (FR-013 đạt sẵn, chỉ kiểm).
- **Lighthouse baseline**: đo **trước** khi sửa trên `npm run preview` (build production), `/portfolio/`, mobile + desktop,
  3 lần lấy trung vị; ghi vào `quickstart.md` §0. Đo lại sau cùng điều kiện (FR-020).
- **JS thêm**: ~2–3 KB chưa nén trong `main.js` + ~0.5 KB inline; CSS ~3 KB inline chỉ ở trang portfolio.

## R10. Nội dung `itviecs-blog` (FR-014)

- **Decision**: Giữ `summary`; thay đoạn nội dung bằng 1–2 câu chỉ từ front matter: theme WordPress cho blog của Itviec
  (2020), dựng với PHP, WordPress, Webpack, đang chạy tại itviec.com/blog. Chủ site duyệt trong PR.
