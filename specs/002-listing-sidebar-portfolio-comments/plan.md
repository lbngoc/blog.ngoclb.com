# Implementation Plan: Listing list/grid, sidebar, portfolio dạng feed, bình luận giscus

**Branch**: `feat/002-listing-sidebar-portfolio-comments` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-listing-sidebar-portfolio-comments/spec.md`

## Summary

Spec này nâng cấp giao diện site 11ty đã ra mắt (spec 001) mà không đổi nền tảng hay URL nào. Chi tiết các quyết định
nằm ở [research.md](research.md).

1. **Listing list/grid** (R1, R2):
   - Mỗi card chỉ có một markup. Thuộc tính `data-view` trên `<html>` được đặt trước lần vẽ đầu bằng script inline
     (cùng chỗ với script dark mode).
   - Tailwind variant `list-view:` lo phần đổi bố cục. Alpine chỉ ghi `localStorage`.
   - Số bài/trang là 12.
2. **Layout có sidebar dùng chung** (R3, R4, R6, R7):
   - `with-sidebar.njk` là khung chung; `listing.njk` và `post.njk` kế thừa nó.
   - Các widget là partial riêng và tự ẩn khi rỗng.
   - Listing gồm categories, series, popular và top tags. Trang bài có rail sticky gồm TOC, tiến độ series và share.
   - Bài liên quan và share dạng icon nằm ở cuối bài.
3. **Popular từ GA4** (R5):
   - Một GitHub Action hằng tuần ghi `src/_data/popular.json`. Build chỉ đọc file này.
   - Alias và path cũ được gộp về bài lúc build. Bài có `featured: true` đứng đầu.
4. **Portfolio dạng feed + `<dialog>`** (R8):
   - Feed một cột, card có gallery "+N".
   - Bấm card thì fetch trang riêng `/project/<slug>/`, trích `[data-project-detail]` rồi `showModal()` và
     `pushState`.
   - Trang riêng và hộp thoại dùng cùng partial và cùng carousel Alpine (scroll-snap).
5. **giscus thay Disqus** (R9, R10):
   - Dùng Discussions của chính repo site `lbngoc/blog.ngoclb.com` (đã chuyển public và bật Discussions), category
     `Comments`.
   - Mapping là `specific`, term = `page.url`, strict sha1.
   - Lazy load bằng IntersectionObserver. Theme đồng bộ qua `postMessage`.
   - Script import Disqus XML chạy được nhiều lần mà không tạo trùng (đăng qua tài khoản bot), có dry-run.

### Bổ sung 2026-12-10 (góp ý sau PR #4, R11–R13)

6. **Link live site trên card**: không còn nút primary ở chân card. Thay bằng link chữ nhỏ "Live site ↗" ở hàng meta,
   qua partial dùng chung `live-link.njk` (biến thể `meta` / `button`), cùng bo góc với chip.
7. **Chi tiết project trong một màn hình**: `project-detail.njk` chia 2 cột từ `lg` (ảnh 3fr bên trái, info 2fr bên
   phải tự cuộn). Hộp thoại cao `min(90dvh, 48rem)`. Trên mobile xếp dọc, ảnh cao tối đa 45dvh. Carousel đổi sang khung
   chiều cao cố định với `object-contain`, thêm thumbnail strip và nút "Open full image" cho ảnh dọc. Trang riêng
   `/project/<slug>/` dùng cùng partial (cột info sticky, không cuộn lồng).
8. **Làm dày nội dung**: thêm các trường `type`, `role`, `client`/`industry`, `status`, `highlights`, hiển thị thành
   khối "Project info" và danh sách highlights. Claude soạn bản nháp `summary`, `type`, `highlights`, `status` cho 25
   project **chỉ từ dữ liệu có sẵn**, đánh dấu `# draft` để chủ site duyệt. `role`, `client`, `industry` để trống. Script
   chỉ đọc `check-project-links.mjs` gợi ý `status`.

9. **Trang chủ** (R14): bỏ khối avatar, tên và tagline. "Latest posts" thành `h1`.
10. **Portfolio timeline** (R15): nhóm theo năm có tiêu đề dính khi cuộn và đường kẻ dọc, thanh nhảy năm (`yearSpy`),
    bộ lọc công nghệ ẩn các năm rỗng. Cuối timeline có dòng "More recent work" trỏ LinkedIn và GitHub.

## Technical Context

**Language/Version**: JavaScript (ESM), Node.js 24 LTS

**Primary Dependencies**: Dùng lại toàn bộ stack của spec 001: @11ty/eleventy 3.1, eleventy-img 7, Tailwind 4.3 +
typography, alpinejs 3. **Mới**, chỉ là devDependency cho script import và không vào bundle client: `fast-xml-parser`,
`turndown`. Client: script `giscus.app/client.js`, tải lazy.

**Storage**:
- File trong repo: `content/`, `src/_data/popular.json`.
- `localStorage` của trình duyệt (`view`, `theme`).
- GitHub Discussions của repo `lbngoc/blog.ngoclb.com`, category `Comments` (bình luận).

**Testing**:
- `node --test`, unit cho các thành phần sau:
  - `lib/collections/sidebar.js`
  - chuẩn hoá path của `fetch-popular`
  - parse, ánh xạ và tạo body của `import-disqus`
  - test site (`postsPerPage`, không còn `disqus`, partial dùng chung)
- `npm run verify` trên `_site`, kèm inventory mới `/page/2/` và `/page/3/`.
- Lighthouse và axe kiểm tay theo [quickstart.md](quickstart.md).

**Target Platform**: Site tĩnh trên Cloudflare Pages. Trình duyệt evergreen (`<dialog>`, `scroll-snap`,
`IntersectionObserver`, `:where`). Không JS thì vẫn dùng được (đọc bài, link card tới trang riêng).

**Project Type**: Static website (Eleventy) kèm script Node chạy một lần hoặc định kỳ.

**Performance Goals**:
- LCP < 2.5s, CLS < 0.1, INP < 200ms trên mobile.
- Lighthouse Performance ≥ 90 và không thấp hơn trước thay đổi.
- Trước khi cuộn tới khu bình luận: 0 byte từ giscus.

**Constraints**:
- Không thêm framework UI và không thêm thư viện client. Mọi tương tác viết bằng Alpine, nằm trong `main.js`.
- Không đổi URL nào. Inventory phải đạt 0 lỗi.
- Không có secret nào trong repo hay trong build Pages.
- Mọi thành phần có giao diện sáng và tối, đạt WCAG 2.1 AA.

**Scale/Scope**: 30 bài, 25 project (mô tả 6–64 từ, 51 ảnh: 38 ngang, 11 dọc, 1 chụp cả trang), khoảng 10 category, khoảng 58 tag, 0 series công khai. Bình luận Disqus cũ chưa rõ
số lượng (dự kiến dưới vài trăm).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Đánh giá | Kết quả |
|------------|----------|---------|
| I. Không mất nội dung, không gãy link | Không đổi URL. `/project/<slug>/` giữ 200. `/page/2–3/` giữ 200 và được thêm vào inventory. Bình luận Disqus cũ được import chứ không bỏ. | ✅ |
| II. Mobile-first & hiệu năng | Script inline no-flash. giscus lazy. Ảnh feed lazy, ảnh hộp thoại chỉ tải khi mở. `<dialog>` và scroll-snap gốc. Chỉ dùng Alpine. Ảnh vẫn qua eleventy-img (trang riêng render sẵn, hộp thoại dùng lại HTML đó). | ✅ |
| III. Một nguồn (DRY) | Một markup card cho list và grid. Một partial chi tiết project cho trang riêng và hộp thoại. Một layout sidebar. Kênh share, cấu hình comments và số bài/trang nằm trong `site.js`. | ✅ |
| IV. SEO-first | Trang riêng project vẫn canonical và có trong sitemap. Portfolio thêm `ItemList`. Không redirect chain. Sidebar dưới 30 link. Main đứng trước aside trong DOM. | ✅ |
| V. Đơn giản & dễ viết bài | Viết bài không cần trường mới (`featured`, `summary` là tùy chọn). Không thêm dependency phía client. Hai devDependency nhỏ chỉ dùng cho script import một lần. | ✅ (ghi ở Complexity) |
| Ràng buộc: deploy Cloudflare Pages | Không dùng Pages Functions. Job GA chạy ở GitHub Actions, đẩy commit để kích hoạt build Pages. | ✅ |
| Quy trình: kiểm mobile + desktop, sáng + tối | Đã có trong quickstart §2. | ✅ |

**Sau Phase 1**: Thiết kế không vi phạm nguyên tắc nào. Gate đạt.

**Bổ sung 2026-12-10 (R11–R13)**: vẫn đạt.
- II: khung ảnh có chiều cao cố định nên không có CLS. Thumbnail vẫn qua eleventy-img. Không thêm JS ngoài Alpine.
- III: `live-link.njk` dùng chung cho card và chi tiết. `project-detail.njk` vẫn là nguồn duy nhất cho cả hộp thoại lẫn
  trang riêng.
- IV: không đổi URL, trang riêng giữ nguyên canonical.
- V: các trường mới đều tùy chọn. Nội dung nháp chỉ lấy từ dữ liệu có sẵn và phải được chủ site duyệt.

## Project Structure

### Documentation (this feature)

```text
specs/002-listing-sidebar-portfolio-comments/
├── spec.md
├── plan.md               # file này
├── research.md           # R1–R10
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── ui-contract.md
│   ├── popular-snapshot.md
│   └── disqus-import.md
├── checklists/requirements.md
└── tasks.md              # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── _data/
│   ├── site.js                     # postsPerPage 12, comments (giscus), share channels; bỏ disqus
│   └── popular.json                # MỚI — snapshot GA4 (job ghi)
├── _includes/
│   ├── layouts/
│   │   ├── with-sidebar.njk        # MỚI
│   │   ├── listing.njk             # MỚI
│   │   ├── post.njk                # extends with-sidebar; related + share cuối bài; comments
│   │   └── project.njk             # dùng project-detail
│   └── partials/
│       ├── post-card.njk           # thêm biến thể list-view:
│       ├── project-card.njk        # thêm biến thể list-view:
│       ├── project-feed-card.njk   # MỚI
│       ├── project-detail.njk      # MỚI; 2 cột ≥ lg (R12)
│       ├── live-link.njk           # MỚI (R11)
│       ├── carousel.njk            # MỚI
│       ├── view-toggle.njk         # MỚI
│       ├── share.njk               # MỚI (thay khối share chữ trong post.njk)
│       ├── related.njk             # MỚI
│       ├── icons.njk               # MỚI
│       ├── comments.njk            # MỚI (thay disqus.njk — xoá)
│       ├── theme-script.njk        # + data-view
│       └── sidebar/{categories,series,popular,top-tags,post-rail}.njk   # MỚI
├── pages/
│   ├── index.njk                   # layout listing, size 12
│   ├── taxonomy-term.njk           # layout listing
│   └── portfolio.njk               # feed + <dialog> projectDialog
└── assets/
    ├── css/main.css                # @custom-variant list-view
    └── js/main.js                  # viewToggle, carousel, projectDialog, commentsLoader, shareNative; themechange event; bỏ disqusLoader
lib/
├── collections/sidebar.js          # MỚI — categories, seriesList, topTags, popularPosts, relatedPosts, seriesProgress
├── filters/json-ld.js              # portfolio ItemList
└── validate-front-matter.js        # featured boolean; status enum, highlights mảng chuỗi (R13)
scripts/
├── fetch-popular.mjs               # MỚI
├── check-project-links.mjs         # MỚI (R13, chỉ đọc)
└── import-disqus.mjs               # MỚI
.github/workflows/popular-posts.yml # MỚI
legacy/url-inventory.json           # + /page/2/, /page/3/
eleventy.config.js                  # đăng ký filter sidebar
test/
├── sidebar.test.js                 # MỚI
├── fetch-popular.test.js           # MỚI
├── import-disqus.test.js           # MỚI
└── site.test.js                    # + postsPerPage 12, không còn disqus
```

**Structure Decision**: Giữ cấu trúc một project của spec 001. Logic thuần (tính toán sidebar, chuẩn hoá path, parse
Disqus) nằm trong `lib/` và `scripts/` dưới dạng hàm export để unit test được. Template chỉ gọi filter.

## Complexity Tracking

| Điểm vượt mức tối giản | Vì sao cần | Phương án đơn giản hơn bị loại vì |
|------------------------|-----------|-----------------------------------|
| devDependency `fast-xml-parser`, `turndown` | Parse XML Disqus và chuyển HTML sang Markdown cho đúng | Viết tay bằng regex dễ sai với HTML lồng nhau. Chỉ dùng trong script import, không vào client. |
| GitHub Action + commit tự động mỗi tuần | Số liệu Popular cần được làm mới mà build vẫn tất định, không cần secret | Gọi GA lúc build cần secret ở Pages và build hỏng khi API lỗi. |
