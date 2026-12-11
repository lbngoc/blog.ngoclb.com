# Contract — UI components & routes (002)

## Routes (không đổi so với `specs/001-hugo-to-eleventy/contracts/url-contract.md`)

| Path | Mã | Ghi chú |
|------|----|---------|
| `/`, `/page/2/`, `/page/3/` | 200 | 12 bài/trang; `/page/2/`, `/page/3/` thêm vào inventory (`kind: pagination`) |
| `/<taxonomy>/<term>/` | 200 | layout listing + sidebar |
| `/portfolio/` | 200 | timeline theo năm (anchor `#y-YYYY`); JSON-LD `CollectionPage` + `ItemList` |
| `/project/` | 301 → `/portfolio/` | giữ |
| `/project/<slug>/` | 200 | trang riêng, canonical chính nó, trong sitemap; cũng là URL trên thanh địa chỉ khi hộp thoại mở |

## Layouts & partials

| File | Vai trò |
|------|---------|
| `layouts/with-sidebar.njk` | extends `base`; blocks `content`, `sidebar`; DOM `<main id="main">` trước `<aside>` |
| `layouts/listing.njk` | extends `with-sidebar`; sidebar = categories, series, popular, top-tags; có `view-toggle` |
| `layouts/post.njk` | extends `with-sidebar`; sidebar = `sidebar/post-rail.njk` (sticky); cuối bài: share, related |
| `layouts/project.njk` | trang riêng = `partials/project-detail.njk` |
| `partials/post-card.njk` | một markup, hai biến thể qua `list-view:` variant |
| `partials/project-card.njk` | như trên (dùng trong trang term) |
| `partials/project-feed-card.njk` | card feed portfolio; hàng meta = năm + `live-link.njk` (link phụ, R11); không còn nút ở chân card |
| `partials/project-detail.njk` | root `[data-project-detail]`; lưới 2 cột ≥ lg (media 3fr / info 2fr, R12); info = title, năm, chips, summary, `<dl>` Project info, highlights, nội dung, live link dạng nút viền; không ảnh ⇒ 1 cột |
| `partials/carousel.njk` | `x-data="carousel"`; khung chiều cao cố định (`h-[45dvh] lg:h-full`), ảnh `object-contain`; thumbnail strip ≥ 2 ảnh (lg); nút "Open full image" khi tỉ lệ cao/rộng > 1.6 |
| `partials/live-link.njk` | MỚI; biến `preview`, `status`, `title`, `variant` (`"meta"` link chữ nhỏ \| `"button"` nút viền `rounded-full`); ẩn khi rỗng hoặc `status` offline/archived |
| `partials/view-toggle.njk` | nút `aria-pressed`, icon grid/list |
| `partials/share.njk` | icon share (X, Facebook, LinkedIn, Copy, Share… khi có `navigator.share`) |
| `partials/related.njk` | 3 card bài liên quan |
| `partials/comments.njk` | thay `disqus.njk`; render chỉ khi `site.commentsEnabled` |
| `partials/icons.njk` | macro `icon(name, cls)` — SVG inline |
| `partials/sidebar/{categories,series,popular,top-tags,post-rail}.njk` | widget; tự ẩn khi rỗng |

## Alpine components (`src/assets/js/main.js`)

Xem bổ sung 005: `specs/005-portfolio-filter-ux/contracts/ui-contract.md` (`portfolioFilter`; `yearSpy` không còn `count`, ẩn/hiện theo `data-techs` bằng CSS).

| Tên | Hợp đồng |
|-----|----------|
| `viewToggle` | `mode` ∈ grid/list từ `document.documentElement.dataset.view`; `toggle()` đổi attribute + `localStorage["view"]` (try/catch) |
| `themeToggle` | như cũ + `window.dispatchEvent(new CustomEvent("themechange", { detail: { dark } }))` trong `apply()` |
| `carousel` | `index`, `total`, `tall` (ảnh hiện tại có tỉ lệ > 1.6); `prev()`, `next()`, `go(i)` (cũng gọi từ thumbnail); phím ←/→; cập nhật `index` bằng IntersectionObserver; `aria-live` chỉ số |
| `yearSpy` | trên `/portfolio/`; IntersectionObserver các `section[data-year]` ⇒ `aria-current` cho link năm tương ứng |
| `projectDialog` | trên `/portfolio/`; chặn click `[data-project-open]` (không chặn Ctrl/Cmd/Shift/middle click); prefetch khi `pointerenter`/`focusin`; `open(url, index)`: fetch → `DOMParser` → `[data-project-detail]` → `dialog.showModal()` → `pushState`; `close()`; `popstate` ⇒ đóng; lỗi ⇒ `location.assign(url)` |
| `commentsLoader` | thay `disqusLoader`; IO `rootMargin: 400px` hoặc nút; chèn `giscus.app/client.js` với `data-*` từ dataset; nghe `themechange` ⇒ postMessage `setConfig.theme`; timeout 10s ⇒ trạng thái lỗi |
| `copyLink` | như cũ (icon `link` ↔ `check`) |
| `shareNative` | `canShare = !!navigator.share`; `share()` ⇒ `navigator.share({ title, url })` |

## Head script (no-flash)

`partials/theme-script.njk` thêm: `try { if (localStorage.getItem("view") === "list") document.documentElement.dataset.view = "list" } catch {}`.

## Tailwind

`src/assets/css/main.css`: `@custom-variant list-view (&:where([data-view=list] *));` + `line-clamp` sẵn có của v4.

## Comments markup

```html
<section id="comments" x-data="commentsLoader" data-repo data-repo-id data-category data-category-id
  data-term="{{ page.url }}" class="mt-12 min-h-64" aria-labelledby="comments-title">
  <h2 id="comments-title">Comments</h2>
  <button x-show="!loaded">Show comments</button>
  <div class="giscus"></div>
  <p x-show="failed" x-cloak>Comments couldn't load. <a href="https://github.com/{repo}/discussions">Open on GitHub</a></p>
  <noscript>…link discussions…</noscript>
</section>
```

## Dữ liệu site (`src/_data/site.js`)

- `postsPerPage: 12`
- xoá `disqus`; thêm `comments` (data-model §6)
- `share`: danh sách kênh `[{ id: "x", label: "X", url: "https://twitter.com/intent/tweet?url={url}&text={title}" }, …]` — partial lặp, không hardcode từng kênh.
