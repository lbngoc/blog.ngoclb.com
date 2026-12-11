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
- **Ghi lên GitHub** (GraphQL, token `GITHUB_TOKEN_BOT` của tài khoản bot, classic PAT `public_repo` (fine-grained PAT
  không ghi được vào repo của người khác; category Announcement chỉ chủ repo tạo được discussion ⇒ tạm đổi Open-ended khi import)):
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

## R11. Link live site trên card (góp ý 2026-12-10)

**Hiện trạng**: nút "Live preview" là khối `bg-primary-600` có chữ trắng ở chân card. Đây là phần tử nổi bật nhất card,
nên kéo người đọc rời trang. Bo góc `rounded-md` lệch với chip `rounded` và nút share `rounded-full`.

**Decision**:
- Bỏ chân card. Link chuyển lên **hàng meta** cạnh năm, dạng `Live site ↗` với `icon("external", "h-3.5 w-3.5")`.
- Class: `inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-sm text-neutral-600 hover:bg-neutral-100
  hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100`. Cùng bo `rounded`
  với chip công nghệ, không có nền màu.
- Thuộc tính `target="_blank" rel="noopener"` và `aria-label="Open {title} live site (new tab)"`.
- Vùng bấm trên mobile ≥ 44px nhờ `min-h-11` và `items-center` của hàng meta. Riêng link dùng `py-0.5`, cộng thêm
  `-my-2 py-2` trên mobile.
- `project-card.njk` (card trong trang term) áp cùng quy ước: một partial `partials/live-link.njk` dùng chung. Partial
  này ẩn link khi `preview` rỗng hoặc `status` là `offline`/`archived`.
- Trong chi tiết project, link ở cột phải là nút viền (`rounded-full border px-4 min-h-11`), vẫn không có nền primary.

**Alternatives**: giữ nút nhưng đổi sang kiểu outline (vẫn chiếm một hàng riêng). Bỏ hẳn link trên card (mất thông tin
hữu ích với nhà tuyển dụng).

## R12. Chi tiết project gọn trong một màn hình

**Dữ liệu thực tế** (đo 2026-12-10):
- Nội dung mỗi project dài 6–64 từ.
- Mỗi project có 1–7 ảnh, tổng 51 ảnh: 38 ngang (tỉ lệ cao/rộng < 0.8), 11 dọc (1.3–3), 1 chụp cả trang (tỉ lệ 5.0,
  768×3848), 1 vuông.

Như vậy cột chữ luôn ngắn. Ảnh mới là thứ cần không gian, nhưng không được đẩy chữ xuống dưới màn hình đầu.

**Decision** (`partials/project-detail.njk`, dùng chung cho hộp thoại và trang riêng):

```text
≥ lg:  ┌──────────── media (3fr) ────────────┬──── info (2fr) ────┐
       │ carousel: ảnh object-contain,        │ h1/h2 title · year │
       │ khung h = min(70dvh, 40rem);         │ chips công nghệ    │
       │ nút ‹ ›, chỉ số, thumbnail strip     │ summary (lead)     │
       │ (khi ≥ 2 ảnh)                        │ Project info (dl)  │
       │                                      │ highlights (ul)    │
       │                                      │ nội dung (prose-sm)│
       │                                      │ [Live site ↗]      │
       └──────────────────────────────────────┴─ overflow-y-auto ──┘
< lg:  media (khung h = 45dvh) → info (luồng bình thường, dialog cuộn)
```

- **Lưới**: `grid lg:grid-cols-[3fr_2fr] lg:gap-0`. Hộp thoại desktop dùng `lg:h-[min(90dvh,48rem)] lg:max-w-6xl` và
  `overflow-hidden`. Cột info dùng `lg:overflow-y-auto lg:p-6`, cột media dùng `bg-neutral-100 dark:bg-neutral-950` với
  ảnh căn giữa.
- **Trang riêng `/project/<slug>/`**: cùng lưới nhưng không cố định chiều cao. Ảnh có
  `lg:max-h-[calc(100dvh-10rem)]`, cột info dùng `lg:sticky lg:top-20`. Cả trang vẫn cuộn tự nhiên, giữ thân thiện SEO và
  không có scroll lồng nhau ngoài hộp thoại.
- **Carousel**: giữ scroll-snap. Đổi `aspect-[16/10]` thành chiều cao khung cố định (`h-[45dvh] lg:h-full`) với
  `object-contain`, để ảnh dọc không cắt và không nhảy. Ảnh có tỉ lệ cao/rộng > 1.6 (tính lúc build từ metadata
  eleventy-img, hoặc bằng `naturalHeight/naturalWidth` khi `load`) hiện nút "Open full image ↗" trỏ tới file gốc.
- **Thumbnail strip** (≥ 2 ảnh, chỉ từ lg): hàng ảnh nhỏ `h-14` dưới ảnh lớn, bấm để `go(i)`, ảnh hiện tại có
  `aria-current`. Nhờ đó thấy được số ảnh mà không cần lật.
- **Không ảnh**: chỉ render cột info, `max-w-2xl`. Hộp thoại không ép chiều cao (`lg:h-auto`).
- **Nội dung ngắn**: cột info `flex flex-col justify-start`, không thêm khoảng trống. Nút live site đặt ngay sau nội
  dung, không dính đáy.
- **Heading**: trên trang riêng là `h1`. Trong hộp thoại vẫn là `h1#project-title`, đúng vì hộp thoại modal là ngữ cảnh
  riêng (`aria-labelledby`). Giữ nguyên markup để JS trích được.
- **Nút đóng**: nổi ở góc trên phải của khung (`absolute right-2 top-2 z-10`, nền `bg-black/50 text-white` trên ảnh).
  Bỏ thanh header sticky để không tốn chiều cao.

**Rationale**: Bố cục kiểu "ảnh trái, chữ phải" của Facebook phù hợp vì chữ ngắn. Ảnh ngang (75% số ảnh) chiếm trọn cột
trái 60%. Cả hai cột vừa trong 768px chiều cao.

**Alternatives**:
- Ảnh trên, chữ dưới, giới hạn ảnh 50vh: chữ vẫn sát mép dưới ở màn 768px, không tận dụng chiều ngang.
- Lightbox tách riêng: thêm một lớp tương tác, bị người dùng chê "phải cuộn mới thấy detail".

## R13. Làm dày nội dung project

**Vấn đề**: mô tả dài 6–64 từ (ví dụ "Itviec's Blog": *"New modern theme for Itviec's blog"*), nên cột info gần như
trống. Không dữ liệu nào cho biết vai trò của tác giả, khách hàng hay kết quả.

**Decision**:
1. **Thêm trường có cấu trúc** (FR-014b): `summary`, `type`, `role`, `client`, `industry`, `status`, `highlights[]`.
   Render thành:
   - **Lead**: `summary`, `text-base`.
   - **Project info**: `<dl class="grid grid-cols-[auto_1fr]">` gồm Year, Type, Role, Client/Industry, Stack (công nghệ),
     Status.
   - **Highlights**: `<ul>` có dấu ✓.
   - Trường trống thì ẩn cả dòng.

   Validate trong `lib/validate-front-matter.js`: `status` ∈ {live, offline, archived}, `highlights` là mảng chuỗi.
2. **Bản nháp do Claude soạn**, chỉ dựa vào dữ liệu có sẵn trong repo:
   - `summary`: viết lại mô tả gốc thành 1–2 câu tiếng Anh rõ ràng. Không thêm thông tin mới.
   - `type`: suy từ công nghệ và mô tả (ví dụ có WordPress mà mô tả nói "theme" thì là "WordPress theme"; Ionic/Android
     thì là "Mobile app").
   - `highlights`: tách từ chính các câu trong mô tả (tính năng đã nêu). Mô tả quá ngắn để tách thì để trống.
   - `status`: dựa trên kiểm tra link `preview` (HEAD/GET, timeout 10s). Trả 2xx/3xx về đúng domain thì là `live`; lỗi,
     domain hết hạn hoặc trang parked thì là `offline`. Đây là gợi ý để chủ site xác nhận, vì link 2016 có thể đã chết.
     Nếu không có `preview` thì không đặt.
   - `role`, `client`, `industry`: **để trống**. Chỉ chủ site biết, Claude không suy đoán.
   - Ghi bản nháp trực tiếp vào front matter `content/projects/*.md`. Thêm dòng
     `# draft: generated from existing description — review` ngay trên các trường mới để chủ site soát qua diff của PR.
     Khi duyệt xong thì xoá dòng comment.
3. **Không** sinh thêm đoạn văn mô tả dài, kết quả, số liệu hay khách hàng. Portfolio là hồ sơ năng lực thật; nội dung
   bịa gây rủi ro uy tín.

**Script hỗ trợ**: `scripts/check-project-links.mjs` (chỉ đọc) in bảng `slug | preview | HTTP | final host | gợi ý status`
để điền `status`. Không ghi file.

**Alternatives**:
- AI viết dài mô tả mỗi project (rủi ro bịa sự kiện, giọng văn không phải của tác giả).
- Lấy meta description từ website live (nhiều site đã chết, nội dung là marketing của khách hàng chứ không phải vai trò
  của tác giả).
- Để nguyên (cột info trống, bị chê ở góp ý).

## R14. Bỏ khối giới thiệu ở trang chủ (góp ý 2026-12-10)

**Decision**: Xoá `<section>` avatar, `h1` tên site và tagline khỏi `src/pages/index.njk`.
- Hàng tiêu đề "Latest posts" đổi thành `h1` (`text-2xl font-bold`), vẫn nằm cạnh nút list/grid, áp dụng cho mọi trang
  `/page/N/`. `<title>` của các trang `/page/N/` giữ nguyên "Page N".
- Card dưới `h1` giữ `headingLevel = 2`. Mức `3` của T061 chỉ còn dùng cho khối Related posts.
- LCP chuyển sang ảnh card đầu, vốn đã có `eager` và `fetchpriority="high"`. Đo lại Lighthouse ở T056.
- `site.homepageImage` vẫn giữ làm ảnh OG mặc định (`lib/images/og.js`).

**Rationale**: Khối này lặp với logo ở header, đẩy bài viết xuống dưới màn hình đầu trên mobile và không mang thông tin
mới. Tín hiệu SEO (title, description, `WebSite`) không đổi.

**Alternatives**: Giữ `h1` tên site dạng `sr-only` (heading ẩn không khớp với tiêu đề hiển thị). Thu nhỏ khối (vẫn lặp
với header).

## R15. Portfolio dạng timeline theo năm

**Dữ liệu**: 25 project trong giai đoạn 2014–2020, số project mỗi năm: 6 · 2 · 8 · 2 · 4 · 2 · 1. Project mới nhất là
năm 2020.

**Decision**:
- **Build**: filter `groupByYear(projects)` trong `lib/collections/sidebar.js` (hoặc file mới `lib/collections/portfolio.js`)
  trả về `[{ year, items }]`, năm giảm dần, trong mỗi năm giữ thứ tự ngày giảm dần. Có unit test.
- **Markup** (`src/pages/portfolio.njk`):
  - `<section data-year="2016" aria-labelledby="y-2016">` chứa `h2#y-2016` dạng `2016 · 8 projects`, với
    `sticky top-16 z-10 bg-white/90 backdrop-blur`.
  - Danh sách card nằm trong `<ol class="relative border-l border-neutral-200 pl-6 dark:border-neutral-800">`. Mỗi `<li>`
    có một chấm mốc `before:` nằm trên đường kẻ.
  - Card dùng `project-feed-card.njk` với `headingLevel = 3` và `showYear = false`.
- **Thanh nhảy năm**:
  - Desktop (≥ lg): `<nav aria-label="Years">` ở cột trái (`lg:grid-cols-[8rem_minmax(0,42rem)]`, `sticky top-20`).
  - Mobile: hàng `overflow-x-auto` dưới bộ lọc.
  - Mỗi mục là link `#y-2016` (cuộn mượt, tôn trọng `prefers-reduced-motion`).
  - Năm đang xem đặt `aria-current="true"`, tính bằng IntersectionObserver trên các `section[data-year]`. Tái dùng mô
    hình của `tocSpy` qua Alpine `yearSpy`.
- **Bộ lọc công nghệ**: state `active` hiện có được chuyển lên tổ tiên chung của thanh nhảy năm và feed.
  - Mỗi section tính `visibleCount` bằng biểu thức Alpine đếm các card có `data-tech` khớp, rồi
    `x-show="visibleCount > 0"`.
  - Mục năm trên thanh nhảy dùng cùng biểu thức. Số đếm trong `h2` cập nhật theo `x-text`.
  - Không JS: mọi nhóm đều hiện, số đếm tĩnh render sẵn lúc build.
- **"More recent work"**: dòng cuối timeline ngoài các nhóm năm (không bị bộ lọc ẩn). Nội dung "More recent work is on
  [LinkedIn] and [GitHub]." lấy từ `site.social.linkedin` và `site.social.github`, có `rel="me noopener"`.
- **Không đổi**: hộp thoại, URL `/project/<slug>/`, JSON-LD `ItemList` (thứ tự mới nhất trước) và anchor `#y-YYYY` mới
  (không ảnh hưởng tới SEO).

**Alternatives**: Tab theo năm (ẩn phần lớn nội dung, phải bấm nhiều). Gom theo giai đoạn 2014–2016 / 2017–2020 (mất thông
tin). Timeline ngang (khó dùng trên mobile).
