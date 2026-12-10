# Research — 002 Listing list/grid, sidebar, portfolio feed, giscus

Khảo sát `main` @ 9618b3d (2026-12-09). Mỗi mục: Decision / Rationale / Alternatives.

## R1. Nhớ chế độ list/grid mà không nháy

**Decision**: Dùng thuộc tính `data-view="grid|list"` trên `<html>`. Script inline trong `<head>` đặt thuộc tính này trước
lần vẽ đầu (gộp vào `partials/theme-script.njk`, cùng chỗ với script theme), đọc từ `localStorage["view"]`. CSS chuyển
bố cục bằng một custom variant của Tailwind v4: `@custom-variant list-view (&:where([data-view=list] *));`. Mỗi card chỉ
có **một** markup, kèm class kiểu `grid … list-view:flex`. Alpine `viewToggle` chỉ ghi `localStorage` và đổi thuộc tính.
Lỗi `localStorage` (chế độ riêng tư) thì bắt lại và chỉ đổi thuộc tính.

**Rationale**: Đúng mô hình đã dùng cho dark mode (`.dark` + script inline), nên không nháy và không CLS. Một markup cho
hai chế độ đáp ứng FR-006 (DRY). Tắt JS thì không có thuộc tính và CSS mặc định là lưới (FR-003).

**Alternatives**: Render hai danh sách rồi ẩn một cái (nhân đôi DOM, phạm DRY). Dùng `x-bind:class` của Alpine (nháy cho
tới khi Alpine chạy, CLS). Dùng cookie với render phía server (site tĩnh, không làm được).

## R2. Số bài/trang

**Decision**: `site.postsPerPage = 12` và `pagination.size: 12` (test `site.test.js` giữ hai giá trị khớp nhau). 30 bài
cho ra 3 trang (12/12/6), nên `/page/2/` và `/page/3/` vẫn trả 200. Thêm `/page/2/` và `/page/3/` (`expect: 200`,
`kind: "pagination"`) vào `legacy/url-inventory.json` để `verify` chặn hồi quy về sau (FR-005).

**Rationale**: 12 là bội chung nhỏ nhất ≥ 10 của 1, 2 và 3 cột. Hàng cuối luôn đầy ở mọi breakpoint (SC-002).

**Alternatives**: 9 bài (ở 2 cột hàng cuối thiếu, ra 4 trang). 18 bài (trang dài, LCP kém trên mobile).

## R3. Bố cục có sidebar dùng chung

**Decision**: Tạo layout `src/_includes/layouts/with-sidebar.njk`, kế thừa `base.njk`. Layout này dựng lưới
`lg:grid-cols-[minmax(0,1fr)_18rem]`, có hai block `content` và `sidebar`. DOM đặt `<main>` trước `<aside>`.
- `layouts/listing.njk` kế thừa `with-sidebar`: `content` = `{{ content | safe }}`, `sidebar` gồm các widget listing.
  Dùng cho `index.njk` và `taxonomy-term.njk` qua `layout: layouts/listing.njk`.
- `layouts/post.njk` chuyển sang kế thừa `with-sidebar`. Block `sidebar` là vùng bám gồm mục lục, tiến độ series và chia
  sẻ.
- Mỗi widget là một partial trong `src/_includes/partials/sidebar/` (`categories.njk`, `series.njk`, `popular.njk`,
  `top-tags.njk`, `post-rail.njk`). Mỗi widget tự ẩn khi không có dữ liệu.
- Trên mobile (`< lg`), aside của listing nằm sau main. Chỉ categories và series hiện, mỗi cái trong một `<details>`; các
  widget khác có `hidden lg:block`. Aside của trang bài có `hidden lg:block` (FR-010): mục lục mobile giữ dạng `<details>`
  ở đầu bài, còn chia sẻ và bài liên quan ở cuối bài.
- Cột đọc của bài giữ `max-w-prose` (FR-011). Container tăng từ `max-w-5xl` lên `max-w-6xl` để chứa thêm sidebar 18rem.

**Rationale**: Dùng một khung lưới và một bộ widget cho mọi loại trang (Constitution III). Thứ tự DOM main → aside tốt cho
trình đọc màn hình và SEO.

**Alternatives**: Mỗi page tự dựng lưới riêng (lặp). Dùng `order` CSS để đưa aside lên trước (thứ tự đọc sai).

## R4. Dữ liệu sidebar listing

**Decision** (filter build-time trong `lib/collections/sidebar.js`, có unit test):
- `categories`: dùng `termsOf("categories")`, sắp theo số bài giảm dần rồi theo tên. Đánh dấu term đang xem bằng `term.slug`
  trên trang term.
- `seriesList`: series có ≥ 2 bài **công khai**, lấy từ `collections.taxonomies`. Hiện chỉ có "Themes Guide" thuộc bài
  nháp, nên danh sách rỗng và widget ẩn.
- `topTags(taxonomies, { min: 3, max: 10 })`: tái dùng `popularTerms` và lọc thêm `items.length >= 3`, kèm link `/tags/`.
- `popularPosts(posts, snapshot, aliasMap, { max: 5 })`: xem R5.

Tổng số link ước tính khoảng 10 + 0 + 5 + 10 + 1 = 26, dưới mức 30 (FR-008).

## R5. Bài phổ biến từ GA4 (snapshot)

**Decision**:
- Script `scripts/fetch-popular.mjs` không thêm dependency nào:
  - Tự ký JWT RS256 bằng `node:crypto` từ khoá service account (biến `GA4_SA_KEY`, chứa JSON), rồi đổi lấy access token
    với scope `https://www.googleapis.com/auth/analytics.readonly`.
  - Gọi `POST https://analyticsdata.googleapis.com/v1beta/properties/${GA4_PROPERTY_ID}:runReport` với: dimension
    `pagePath`, metric `screenPageViews`, khoảng `90daysAgo..today`, `dimensionFilter` `hostName EXACT blog.ngoclb.com`,
    `orderBys` theo metric giảm dần, `limit: "200"`.
  - Chuẩn hoá path: bỏ query và hash, thêm `/` cuối, giải mã percent. Gộp các path trùng.
  - Ghi `src/_data/popular.json` theo [contracts/popular-snapshot.md](contracts/popular-snapshot.md).
  - Hỗ trợ `--dry-run` (in ra, không ghi file) và `--out <file>`.
  - Script không lọc theo loại trang, vì việc ánh xạ sang bài chạy lúc build.
- Ánh xạ lúc build: filter `popularPosts` ghép path snapshot với `post.url`. Path cũ hoặc alias đi qua map 301 dựng từ
  `collectAliases()` (`lib/redirects-build.js`) và `parseLegacy()`. Path không khớp bài công khai nào thì
  bị bỏ. Bài ghim `featured: true` đứng đầu, không lặp lại. Snapshot thiếu hoặc hỏng thì chỉ còn bài ghim, và build in một
  cảnh báo (FR-008a).
- Job `.github/workflows/popular-posts.yml`:
  - Chạy theo `schedule: cron "0 2 * * 1"` (thứ Hai 09:00 giờ Việt Nam), và chạy tay được qua `workflow_dispatch`.
  - Lấy secret `GA4_SA_KEY` và `GA4_PROPERTY_ID`. Chạy script, rồi `git diff --quiet || commit + push` lên `main` với
    message `chore(data): refresh popular posts`. Push đó kích hoạt build của Cloudflare Pages.
  - Quyền `contents: write`.
  - So sánh bỏ qua trường `fetchedAt` (chỉ commit khi thứ hạng hoặc số liệu đổi): script giữ nguyên `fetchedAt` cũ khi
    `items` không đổi.
- Quota: mỗi lần chạy là một request, khoảng ≤ 10 token, trong khi hạn mức là 200.000 token/ngày cho mỗi property, nên
  luôn đủ.

**Rationale**: Build tất định, không cần secret ở Cloudflare Pages hay ở local. Lịch sử thứ hạng nằm trong git. Không thêm
package Google (`googleapis` nặng khoảng 80 MB).

**Alternatives**:
- Gọi GA lúc build (cần secret ở Pages, build hỏng khi API lỗi, số liệu chỉ mới khi có push).
- Cloudflare Web Analytics GraphQL (đã chọn GA4 từ spec 001).
- Package `@google-analytics/data` (tiện nhưng nặng, thêm dependency chỉ cho một request).

## R6. Bài liên quan

**Decision**: Filter `relatedPosts(posts, page, { max: 3 })` trong `lib/collections/sidebar.js`.
- Điểm = 3 × (số tag chung) + 1 × (số category chung).
- Sắp theo điểm giảm dần, rồi theo ngày mới nhất. Loại chính bài đó và các bài cùng series.
- Điểm 0 thì bù bằng bài mới nhất, để khi site có ≥ 4 bài luôn đủ 3 bài (FR-009a).
- Render bằng `post-card.njk` ở biến thể lưới cố định 1/3 cột, không theo `data-view`.
- Vị trí: sau hàng tag và chia sẻ, trước khu bình luận.

## R7. Icon chia sẻ

**Decision**:
- Macro `src/_includes/partials/icons.njk` với `icon(name, class)` trả về SVG nội tuyến, `aria-hidden="true"`,
  `fill="currentColor"`.
- Icon thương hiệu X, Facebook, LinkedIn lấy path từ Simple Icons (CC0). Icon `link`, `check`, `share` và `arrow-up` tự vẽ
  dạng nét (stroke).
- Partial `partials/share.njk` (dùng ở cuối bài và trong post-rail):
  - Mỗi kênh là một `<a>` hoặc `<button>` có `aria-label="Share on X"`, `title` làm tooltip gốc, kích thước `h-11 w-11`.
  - Copy dùng `copyLink` có sẵn, đổi icon `link` → `check` và nhãn thành "Copied".
  - Nút "Share…" dùng `navigator.share` và chỉ hiện khi API này tồn tại (`x-show="canShare"`, `x-cloak`).

**Alternatives**: Font icon hoặc script share bên thứ ba (vi phạm SC-006 và Constitution II).

## R8. Portfolio dạng feed + hộp thoại

**Decision**:
- **Card feed** (`partials/project-feed-card.njk`):
  - `<article>` chứa tiêu đề là `<a href="/project/<slug>/" data-project-open>`, kèm năm, công nghệ và tóm tắt
    `line-clamp-3` (dùng filter `excerpt` trên `templateContent` nếu không có `summary`).
  - Gallery xem trước: 1 ảnh thì `aspect-video`; ≥ 2 ảnh thì lưới 2×2, tối đa 4 ô, ô cuối có lớp phủ "+N".
  - Mỗi ô là một link tới `/project/<slug>/` kèm `data-index="i"`, để mở trình xem đúng ảnh.
  - Chỉ ảnh của card đầu là eager.
- **Một nguồn chi tiết**: partial `partials/project-detail.njk` render header, công nghệ, nút live preview, carousel và mô
  tả, gói trong `<div data-project-detail>`.
  - `layouts/project.njk` dùng partial này làm trang riêng (FR-016).
  - Hộp thoại **fetch** `/project/<slug>/` khi mở, rồi lấy `[data-project-detail]` bằng `DOMParser`. Trang bị mở trước
    khi người dùng bấm (`pointerenter`/`focus`), và kết quả được cache trong `Map`.
  - Lỗi mạng thì `location.assign(url)`, tức điều hướng thường.
  - Lý do không nhúng `<template>` cho cả 25 project: trang portfolio sẽ nặng hơn, ảnh trong template không qua eleventy-img
    giống trang riêng, và nội dung bị lặp.
- **Hộp thoại**: dùng `<dialog>` gốc với `showModal()`. Trình duyệt tự lo bẫy focus, phím Esc và làm `inert` phần nền.
  - Bấm nền thì đóng (so `event.target === dialog`).
  - Khoá cuộn nền bằng `document.documentElement.style.overflow = "hidden"`. Đóng xong thì focus về card.
  - Trên mobile hộp thoại chiếm toàn màn hình (`max-sm:h-dvh max-sm:w-screen max-sm:max-w-none`). Nút đóng nằm trong
    header dính đầu.
- **URL**: mở thì `history.pushState({ project: slug }, "", "/project/<slug>/")` và đổi `document.title`. Đóng (Esc, nút
  đóng, bấm nền) thì `history.back()` nếu state do mình đẩy, ngược lại `replaceState("/portfolio/")`. `popstate` sang
  state không có `project` thì đóng hộp thoại. Tải lại khi đang ở `/project/<slug>/` sẽ ra trang riêng có sẵn (FR-015,
  FR-016).
- **Carousel** (`Alpine.data("carousel")`, dùng chung cho trang riêng và hộp thoại):
  - Track `flex snap-x snap-mandatory overflow-x-auto`, vuốt bằng cuộn gốc.
  - Có nút trước/sau, phím ← → khi carousel có focus hoặc khi hộp thoại mở, và chỉ số `i/n` (`aria-live="polite"`) tính
    bằng `IntersectionObserver`.
  - Chỉ 1 ảnh thì ẩn nút và chỉ số.
  - Ảnh khung `aspect-[16/10] object-contain` để không nhảy khi lật. Ảnh sau ảnh đầu `loading="lazy"`.
- **Bộ lọc technology**: giữ `x-data="{ active }"` hiện có. Hộp thoại modal làm nền `inert` nên không xảy ra mâu thuẫn.
- **Không JS**: link card là link thật tới trang riêng (US3-7).
- **JSON-LD**: trang portfolio giữ `CollectionPage` và thêm `mainEntity: ItemList` gồm 25 `ListItem` (url, name, position)
  trong `lib/filters/json-ld.js`. Trang riêng giữ `CreativeWork`.
- **Route**: `/portfolio/` vẫn 200. `/project/` vẫn 301 → `/portfolio/`. Không đổi URL nào, nên inventory không đổi.

**Alternatives**: Hash `#slug` (bị loại ở clarify). Thư viện carousel hoặc lightbox như Swiper, PhotoSwipe (nặng, thêm
dependency). Tự viết bẫy focus (`<dialog>` đã có sẵn).

## R9. giscus

**Decision**:
- **Repo**: dùng chính repo site `lbngoc/blog.ngoclb.com`. Chủ site đã chuyển repo này sang **public** và bật
  Discussions ngày 2026-12-09, sau khi rà soát toàn bộ lịch sử không có secret; `repoId = R_kgDOWLeCnA`. Phải tạo
  category `Comments` kiểu **Announcement** trên web (GitHub API không tạo được category) để chỉ maintainer và bot giscus
  tạo được discussion. Phải cài GitHub App giscus cho repo.
- **Cấu hình trong `site.js`**:
  ```
  comments: {
    provider: "giscus",
    repo, repoId, category, categoryId,
    mapping: "specific",
    strict: true,
    reactions: true,
    inputPosition: "top",
    lang: "en"
  }
  ```
  Thiếu `repoId` thì không render khu bình luận (FR-023).
- **Term = `page.url`**, ví dụ `/2022/07/fish-shell-abbr/`, với `data-strict="1"`. giscus tìm discussion có body chứa
  `sha1(term)`. Strict tránh khớp chuỗi con (`/a/` ⊂ `/a-b/`). Term không chứa domain, nên local và production dùng **cùng** thread.
- **`giscus.json` ở gốc repo site** (Eleventy không render file `.json` ở gốc vì `templateFormats` chỉ gồm md, njk,
  11ty.js):
  ```
  {
    "origins": ["https://blog.ngoclb.com"],
    "originsRegex": ["^http://localhost:\\d+$"],
    "defaultCommentOrder": "oldest"
  }
  ```
  Preview `*.pages.dev` không nằm trong danh sách: giscus từ chối tải ở đó, nên không thể có bình luận hay thread phát
  sinh từ preview. Khu bình luận preview hiện thông báo kèm link GitHub (FR-022).
- **Lazy load**: Alpine `commentsLoader` (thay `disqusLoader`) quan sát khu bình luận bằng `IntersectionObserver` với
  `rootMargin: "400px"`, và có nút "Show comments". Chỉ khi đó mới chèn `<script src="https://giscus.app/client.js">` cùng
  các `data-*`. Khung có `min-h-[16rem]` để không CLS (FR-020).
- **Theme**:
  - Lúc tải: `data-theme` = `noborder_light` hoặc `noborder_dark`, tuỳ `html.dark`.
  - Khi đổi theme: `themeToggle.apply()` phát `window` event `themechange`. `commentsLoader` nghe event đó và gửi
    `iframe.contentWindow.postMessage({ giscus: { setConfig: { theme } } }, "https://giscus.app")` (FR-021).
  - Thêm `mq` change cũng đi qua `apply()` nên được phủ luôn.
- **Lỗi tải** (script `onerror` hoặc timeout 10 giây mà chưa có iframe): hiện "Comments couldn't load", kèm link tới
  discussion search của repo (US4-6).
- **Gỡ Disqus**: xoá `partials/disqus.njk`, `disqusLoader`, `site.disqus`. Test mới đảm bảo `_site` không còn chuỗi
  `disqus` (SC-008).
- **Độ sâu trả lời**: GitHub Discussions chỉ hỗ trợ 2 cấp (comment → reply). giscus hiển thị đúng như vậy.

**Alternatives**: utterances (Issues, không có trả lời lồng, ít được bảo trì). Tự host bằng Pages Functions + D1 (phải tự
chống spam và kiểm duyệt). Repo public riêng `lbngoc/blog-comments` (phương án ban đầu, bỏ vì chủ site chọn public hoá repo site).

## R10. Nhập bình luận Disqus

**Decision**: Script `scripts/import-disqus.mjs --export <disqus.xml> [--dry-run] [--limit N]`.
- **Parse XML export của Disqus**:
  - Các `<thread dsq:id>` có `<link>`.
  - Các `<post dsq:id>` có `<thread dsq:id>`, `<parent dsq:id>`, `<author><name>`, `<createdAt>`, `<message>` (HTML),
    `<isDeleted>`, `<isSpam>`.
  - Parser regex hoặc tokenizer tối giản, vì định dạng XML của Disqus cố định. Thêm devDependency `fast-xml-parser` (nhỏ,
    0 dependency) để chắc chắn.
- **Ánh xạ thread → bài**: lấy pathname của `<link>` (bỏ host `ngoclb.com` / `www` / `blog.`, query, hash, thêm `/` cuối),
  rồi phân giải trên **bản build** `_site/`. Path
  khớp rule 301 nội bộ trong `_site/_redirects` thì đi theo đích. Đích phải là trang bài (`/YYYY/MM/slug/` có
  `_site/<path>/index.html`). Script yêu cầu chạy `npm run build:blog` trước, để dùng đúng logic redirect của site mà không
  dựng lại. Không khớp thì đưa vào báo cáo `unmapped`.
- **Lọc**: bỏ `isDeleted` hoặc `isSpam`. Sắp theo `createdAt` tăng dần.
- **HTML → Markdown**: thêm devDependency `turndown`. Link giữ nguyên, ảnh thành link. Escape `@` thành `@​` để không
  ping người dùng GitHub thật.
- **Định dạng body** (xem [contracts/disqus-import.md](contracts/disqus-import.md)):
  ```
  **{author}** · {YYYY-MM-DD} · _imported from Disqus_

  {markdown}

  <!-- disqus-id: {id} -->
  ```
  Không có email, không có link hồ sơ.
- **Ghi lên GitHub** (GraphQL, token `GITHUB_TOKEN_BOT` của tài khoản bot, fine-grained PAT với quyền Discussions RW trên
  `lbngoc/blog.ngoclb.com`):
  1. Tìm discussion trong category theo strict hash: query `search(type: DISCUSSION, query: "repo:… in:body <sha1>")`, hoặc
     liệt kê `repository.discussions(categoryId)` rồi so title. Nếu chưa có thì `createDiscussion` với title = term
     (`page.url`) và body = link bài + `<!-- sha1: {sha1(term)} -->`, đúng định dạng giscus tự tạo.
  2. Lấy marker `disqus-id` đã có trong comment và reply, để chạy lại không tạo bản trùng (idempotent).
  3. Bình luận gốc dùng `addDiscussionComment`. Trả lời dùng `addDiscussionComment(replyToId: <id comment cấp 1 của tổ
     tiên>)`. Cấp ≥ 3 thì body thêm dòng `> replying to **{parent author}**`.
  4. Nghỉ 1 giây giữa các mutation để tránh secondary rate limit.
- **Báo cáo cuối**: số thread, số bài khớp, số bình luận đã có (bỏ qua), mới tạo, bị bỏ (deleted/spam), danh sách
  unmapped. Exit code ≠ 0 nếu có unmapped mà không có `--allow-unmapped` (FR-024).
- **Dữ liệu và bảo mật**: file export nằm ngoài repo (hoặc trong `.gitignore`: `*.disqus.xml`, `disqus-export*`). Token
  chỉ đọc từ biến môi trường.

**Alternatives**:
- Đăng bằng tài khoản cá nhân của chủ site (lẫn danh tính).
- Gắn một bình luận gộp mỗi bài (mất quan hệ trả lời).
- Khối "Archived comments" tĩnh (bị loại ở clarify).
