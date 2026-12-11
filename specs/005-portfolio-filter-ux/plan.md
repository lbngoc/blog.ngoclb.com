# Implementation Plan: Cải tiến UX trang portfolio — bộ lọc gọn, lọc theo URL, summary không trùng

**Branch**: `feat/005-portfolio-filter-ux` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-portfolio-filter-ux/spec.md`

## Summary

Gom thanh năm và bộ lọc công nghệ vào một cột `<aside>` duy nhất: mobile thành hai hàng cuộn ngang, desktop thành cột trái
dính (8 chip đầu + "+N more"). Chip sắp theo số project giảm dần. Trạng thái lọc có một nguồn duy nhất (`active` trong
Alpine `portfolioFilter`), phản chiếu lên `<html data-tech-active>`, `?tech=` và lịch sử trình duyệt; ẩn/hiện card, năm và
link năm bằng CSS sinh lúc build theo `data-techs`, nên link `?tech=` hiện thẳng trạng thái đã lọc, không nháy. Dòng "Tech ·
N projects ✕" để bỏ lọc. Chip vẫn là link `/technologies/<slug>/` khi không có JS. Thêm cảnh báo "summary gần trùng đoạn
đầu" vào `verify` (offline), sửa nội dung `itviecs-blog`, thêm "View N screenshots" cho card > 4 ảnh. US4 (dính mobile)
ngoài phạm vi.

## Technical Context

**Language/Version**: JavaScript ESM, Node `>=24`; Nunjucks templates

**Primary Dependencies**: Eleventy 3.1, TailwindCSS 4.3, Alpine.js 3.17 (đã có — không thêm dependency)

**Storage**: N/A (Markdown front matter `content/projects/*.md`; trạng thái client ở URL/`history.state`)

**Testing**: `node --test` (`test/*.test.js`, có sandbox `vm` cho `main.js`); `npm run verify`; axe DevTools + Lighthouse thủ công

**Target Platform**: Trang tĩnh trên Cloudflare Pages; Chrome/Firefox/Safari hiện hành, mobile 320px trở lên

**Project Type**: Static site (11ty)

**Performance Goals**: Lighthouse `/portfolio/` mọi hạng mục ≥ baseline (đo trước, quickstart §0); CLS < 0.1, INP < 200ms

**Constraints**: Không framework mới; JS thêm ≲ 3 KB; CSS inline thêm ≲ 3 KB chỉ trên `/portfolio/`; hoạt động không JS
(link fallback); WCAG 2.1 AA; dark mode

**Scale/Scope**: 25 project, 27 công nghệ, 7 năm; 1 trang (`/portfolio/`) + 1 partial card + verify

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Đánh giá | Ghi chú |
|-----------|----------|---------|
| I. Không mất nội dung, không gãy link | PASS | Không đổi route; `/technologies/*`, `/project/*`, alias giữ; chỉ thêm query `?tech=` trên trang có sẵn |
| II. Mobile-first & hiệu năng | PASS | Thiết kế từ hàng cuộn mobile; chỉ Alpine; trạng thái lọc áp trước lần vẽ đầu (CLS); đo Lighthouse trước/sau |
| III. DRY | PASS | Một danh sách chip cho mọi breakpoint; một nguồn trạng thái; hàm thuần trong `lib/` dùng chung cho template + test |
| IV. SEO-first | PASS | Canonical `/portfolio/` cho mọi biến thể `?tech=`; sitemap không đổi; JSON-LD giữ |
| V. Đơn giản | PASS | Không thêm dependency/hạ tầng; tác giả không phải làm gì thêm khi thêm project (cảnh báo tự chạy trong build) |
| Dark mode, WCAG AA | PASS (kiểm ở quickstart §6) | Chỉ báo chip đang chọn không chỉ bằng màu |

Sau Phase 1: vẫn PASS. Có 3 `<script>` inline nhỏ + 1 `<style>` inline trên `/portfolio/` — site không có CSP chặn inline
(theme-script cũng inline), không vi phạm nguyên tắc nào.

## Project Structure

### Documentation (this feature)

```text
specs/005-portfolio-filter-ux/
├── plan.md
├── research.md          # R1–R10
├── data-model.md        # TechFilterTerm, YearGroup.techs, FilterState, SummaryOverlap
├── quickstart.md        # §0 baseline Lighthouse → §6 a11y
├── contracts/
│   └── ui-contract.md   # URL, markup, portfolioFilter, cảnh báo verify
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
lib/
├── collections/portfolio.js     # + techFilterTerms(); groupByYear() thêm `techs`
└── summary-overlap.js           # MỚI: summaryOverlap(), findSummaryOverlaps(dir), formatSummaryWarnings()
eleventy.config.js               # đăng ký filter techFilterTerms (groupByYear đã có)
src/
├── pages/portfolio.njk          # aside (năm + bộ lọc), inline script/style, dòng trạng thái, live region, data-techs
├── _includes/partials/
│   └── project-feed-card.njk    # "View N screenshots" (n > 4)
└── assets/js/main.js            # + Alpine.data("portfolioFilter"); yearSpy.count đọc data-techs
scripts/verify.mjs               # nhóm cảnh báo summary trùng (không chặn)
content/projects/blog-itviec.md  # viết lại đoạn nội dung
test/
├── portfolio.test.js            # techFilterTerms, groupByYear().techs, markup portfolio.njk
├── summary-overlap.test.js      # MỚI: ca trùng/không trùng + 25 project thật ⇒ 0 cảnh báo (sau khi sửa)
└── main-js.test.js              # portfolioFilter: select/clear/onPop với history giả
```

**Structure Decision**: Giữ cấu trúc 11ty hiện có; logic thuần ở `lib/` (test được), template ở `src/`, hành vi client ở
`main.js` (script thường, không bundler).

## Thứ tự triển khai đề xuất

1. Baseline Lighthouse (quickstart §0) — trước mọi thay đổi.
2. `lib/` + test: `techFilterTerms`, `groupByYear().techs`, `summaryOverlap`.
3. US1 markup/CSS: aside, hai hàng mobile, cột trái desktop, "+N more" (chưa cần URL).
4. US2: `portfolioFilter`, inline script/style, dòng trạng thái, live region, history/scroll; cập nhật `yearSpy`; test sandbox.
5. US3: cảnh báo trong `verify`, sửa `blog-itviec.md`.
6. US5: "View N screenshots".
7. Quickstart §1–§6, điền bảng Lighthouse sau.

## Complexity Tracking

Không có vi phạm Constitution. Ghi chú để rõ (Nguyên tắc II "chỉ Alpine.js cho tương tác"):

| Điểm | Vì sao cần | Phương án đơn giản hơn bị loại vì |
|------|-----------|-----------------------------------|
| 3 `<script>` inline JS thường (≲ 1 KB) trên `/portfolio/` | Áp trạng thái `?tech=` trước lần vẽ đầu (FR-009); không phải tương tác — tương tác vẫn hoàn toàn ở Alpine | Để Alpine (`defer`) áp ⇒ nháy danh sách đầy đủ + số đếm sai; tiền lệ: `partials/theme-script.njk` cũng inline vì cùng lý do |
