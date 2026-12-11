# Contract — URL, markup và component của bộ lọc portfolio (005)

Bổ sung cho `specs/002-listing-sidebar-portfolio-comments/contracts/ui-contract.md`; những gì không nêu ở đây giữ nguyên.

## URL

| Địa chỉ | Kết quả | Canonical | Sitemap |
|---------|---------|-----------|---------|
| `/portfolio/` | 200, không lọc | `/portfolio/` | có |
| `/portfolio/?tech=<slug>` (slug hợp lệ, không phân biệt hoa/thường) | 200, lọc sẵn khi hiện trang | `/portfolio/` | không |
| `/portfolio/?tech=<sai hoặc rỗng>` | 200, không lọc; `tech` bị xoá khỏi địa chỉ bằng `replaceState` | `/portfolio/` | — |
| `/portfolio/?tech=a&tech=b` | dùng `a` | `/portfolio/` | — |
| `/portfolio/?tech=<slug>&utm_x=…` | lọc; tham số khác giữ nguyên khi đổi lọc | `/portfolio/` | — |
| `/technologies/<slug>/` | 200 (không đổi) — đích của chip khi không có JS / mở tab mới | chính nó | có |
| `/technologies/` | 200 (không đổi) — đích của "+N more" khi không có JS | chính nó | có |
| `/project/<slug>/` | không đổi; mở từ trạng thái lọc ⇒ đóng hộp thoại quay về `/portfolio/?tech=<slug>` | chính nó | có |

## Markup `/portfolio/`

```text
<main x-data="portfolioFilter" …>
  <script> /* inline #1: ?tech hợp lệ ⇒ <html data-tech-active="slug"> */ </script>
  <style> /* 1 rule mỗi slug: [data-tech-active=S] :is([data-card],[data-year-sec],[data-year-link]):not([data-techs~=S]){display:none} */ </style>
  h1 + mô tả
  <div grid lg: [~12rem | minmax(0,42rem)]>
    <aside lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto>
      <nav aria-label="Years"> a[data-year-link][data-techs] … </nav>        mobile: 1 hàng cuộn ngang
      <nav aria-label="Filter by technology">                                 mobile: 1 hàng cuộn ngang; lg: wrap
        <ul id="tech-list">
          li > a[href=/technologies/S/][data-tech-chip=S][data-name][data-count]  (rank ≥ 8: class lg:hidden khi thu gọn & không active)
        </ul>
        <a href="/technologies/" aria-expanded aria-controls="tech-list" class="hidden lg:inline-flex">+N more | Show less</a>  (chỉ khi > 8 công nghệ)
      </nav>
    </aside>
    <div x-data="projectDialog" …>
      <p data-filter-status class="scroll-mt-20">  <Name> · N projects  <button aria-label="Clear filter">✕</button> </p>
      <script> /* inline #2: điền tên/số cho dòng trạng thái từ chip đang active */ </script>
      <p role="status" class="sr-only">  (live region, chỉ cập nhật khi người dùng đổi lọc)
      section[data-year-sec][data-techs] > h2 (số đếm x-text) > ol > li[data-card][data-techs] > project-feed-card
      "More recent work" …
      <script> /* inline #3: đang lọc ⇒ sửa số [data-year-count] của mỗi section theo data-techs */ </script>
      <dialog> (không đổi)
```

- Dòng trạng thái hiển thị chỉ khi `<html>` có `data-tech-active` (CSS), nên không phụ thuộc thời điểm Alpine nạp.
- Chip đang chọn: `aria-current="true"` + chỉ báo không chỉ màu (viền/✓); vùng chạm ≥ 44×44px ở mobile (chiều cao).
- Không còn nút "All".

## Card (`partials/project-feed-card.njk`)

- `n > 4` ảnh ⇒ thêm dưới gallery: `<a href="{{ project.url }}" data-project-open data-index="0"
  aria-label="View {{ n }} screenshots of {{ title }}">View {{ n }} screenshots</a>`. `n ≤ 4` ⇒ không có.

## Alpine `portfolioFilter` (`src/assets/js/main.js`)

| Thành viên | Hợp đồng |
|------------|----------|
| `active` | `""` \| slug; khởi tạo từ `document.documentElement.dataset.techActive` |
| `expanded` | bool, `false` |
| `select(slug, { push = true, announce = true })` | `slug === active` ⇒ bỏ lọc; ghi `active`, `<html data-tech-active>`, URL (`pushState` nếu `push`), live region nếu `announce`; FR-008a cuộn khi dòng trạng thái khuất |
| `clear()` | `select("")` + focus về chip vừa bỏ (nếu hiện) hoặc chip đầu |
| `onChipClick(e)` | chỉ chặn click trái không modifier trên `[data-tech-chip]` |
| `toggleMore(e)` | chặn điều hướng "+N more", đảo `expanded` |
| `init()` | `?tech` sai/rỗng ⇒ `replaceState` bỏ `tech`; đang lọc ⇒ cuộn riêng hàng chip (mobile) tới chip đang chọn |
| `onPop()` | bỏ qua khi `history.state?.project`; đọc `tech` từ `location.search`; khác `active` ⇒ `select(…, { push: false, announce: true })` + khôi phục `history.state?.scroll` |
| `count(scope)` | số `[data-card]` trong `scope` có `data-techs` chứa `active` (`""` ⇒ tất cả); không dựa vào layout. Dùng cho số đếm năm, dòng trạng thái, live region; `yearSpy` gọi cùng hàm `countCards` |

`yearSpy`: `count(year, active)` đọc `data-techs` (khoảng trắng) thay cho `data-tech` (`|`); `jump()` giữ nguyên.

## Công cụ kiểm tra (`npm run verify`)

- Nhóm cảnh báo mới, không làm `verify` thất bại:
  ```text
  cảnh báo: N project có summary trùng đoạn đầu nội dung
    - <slug>: summary "<…>" ≈ "<lead…>" (score 0.93)
  ```
- `lib/summary-overlap.js`: `summaryOverlap(summary, body) → { match, score, lead }`, `findSummaryOverlaps(dir) →
  [{ slug, summary, lead, score }]`, `formatSummaryWarnings(list) → string` (`""` khi rỗng). `verify` chỉ `console.warn`.
