# Implementation Plan: Vỏ giao diện terminal + arcade cho blog / work / about

**Branch**: `feat/006-arcade-theme-sites` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-arcade-theme-sites/spec.md`

## Summary

Đưa bộ component arcade của hub (spec 004: `arcade.css`, token `accent-400`, JetBrains Mono 700 tự host) vào `main.css`
của 3 site, cộng một file mở rộng `arcade-site.css` (chip, widget, nút icon, lưới, dòng lệnh) chỉ 3 site dùng — `arcade.css`
`hub.css` không đổi (output hub chỉ đổi `?v=` do sửa thứ tự fingerprint). Gắn class `arc-*` vào ~27 file template vỏ (18 partial, `base`, `profile`, 404, 6 template danh sách) (header, footer, 3 loại card, chip, phân
trang, view-toggle, nút theme, chia sẻ, widget sidebar, bộ lọc `/portfolio/`, nút CV about, 404). Màu nhấn theo site qua `<body class="arc-{site.key}">`. Trang danh sách có lưới nền
+ dòng lệnh trang trí `aria-hidden` gõ dần bằng CSS ngay trên h1 (h1 tĩnh). Vùng đọc không đụng. Kiểm tự động bằng nhóm
`arcade` trong `verify.mjs`, SEO bằng snapshot trước / sau. Chi tiết: [research.md](research.md).

## Technical Context

**Language/Version**: Node ≥ 24, Eleventy 3 + Nunjucks, Tailwind CSS 4 (CLI), Alpine.js (giữ, không thêm JS)

**Primary Dependencies**: không thêm dependency; dùng lại `arcade.css` (không sửa), `tokens.css`, `brand.css`, font +
`OFL.txt` từ 004

**Storage**: N/A (site tĩnh)

**Testing**: `node --test` (`test/verify-arcade.test.js`, `test/fingerprint.test.js`), `npm run build` (verify 3 site + hub +
`legacy:check`), `scripts/seo-snapshot.mjs` (dev), ảnh chụp headless Chrome, axe / Lighthouse thủ công

**Target Platform**: Cloudflare Pages — blog / work / about.ngoclb.com; trình duyệt evergreen (cần `:has()` — có fallback
hover thường nếu không hỗ trợ)

**Project Type**: website tĩnh nhiều site (một repo, `SITE=blog|work|about|hub`)

**Performance Goals**: CWV xanh mobile (CLS ≤ 0.1); Lighthouse mobile không thấp hơn mốc

**Constraints**: CSS +≤ 4 KB gzip / site (mốc tham khảo 2026-12-18: `main.css` 11 829 B gzip, đo lại trên `main` sau 004);
font 1 file ≤ 16 KB; 0 JS mới; WCAG 2.1 AA; reduced-motion; forced colors; không đổi URL / SEO / output hub

**Scale/Scope**: 3 site; ~27 file template + `main.css` + `arcade-site.css` (mới); 1 partial mới (`prompt.njk`);
1 lib + 1 script + 1 test mới

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Đánh giá |
|-----------|----------|
| I. Không mất nội dung, không gãy link | ✅ Không đổi URL / nội dung / redirect; SC-007 kiểm bằng snapshot |
| II. Mobile-first & hiệu năng | ✅ Thiết kế 360 px trước; font tự host `optional` + preload (không CLS, không font ngoài); h1 không animation (LCP); 0 JS mới; ngân sách kiểm tự động |
| III. DRY | ✅ Lõi `arcade.css` dùng chung hub + 3 site, phần mở rộng `arcade-site.css` không lặp quy tắc nào của lõi; màu theo site 1 chỗ (`body.arc-{key}`); 1 partial `prompt.njk`; 1 file font |
| IV. SEO-first | ✅ Title / meta / canonical / JSON-LD / sitemap / RSS không đổi; dòng lệnh `aria-hidden`, không phải heading |
| V. Đơn giản | ✅ CSS thuần, không dependency, không công cụ visual regression |
| Dark mode + WCAG 2.1 AA | ✅ `--c`/`--on-c`/`--arc-ink` light + dark; bảng tương phản ui-contract §3; forced colors + reduced-motion |
| Quy trình: kiểm mobile + desktop, light + dark | ✅ quickstart §3–§5 |

Không vi phạm ⇒ không cần Complexity Tracking. **Re-check sau Phase 1**: giữ nguyên ✅ (thiết kế không thêm dependency, JS
hay bản sao CSS).

## Project Structure

### Documentation (this feature)

```text
specs/006-arcade-theme-sites/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md
├── contracts/ui-contract.md · contracts/build-contract.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── assets/css/
│   ├── arcade.css            # (004) KHÔNG sửa
│   ├── arcade-site.css       # MỚI — .arc-card:has(:focus-visible|.arc-chip:active), --flat, .arc-chip, .arc-btn--icon,
│   │                         #   --solid, .arc-nav, .arc-widget, .arc-label, .arc-list-current, .arc-grid,
│   │                         #   .arc-prompt/.arc-typed/.arc-caret, reduced-motion, forced-colors, print
│   └── main.css              # + @import arcade.css + arcade-site.css layer(components), @font-face, --arc-mono
├── _includes/layouts/base.njk          # body arc-{site.key} [+ arc-grid]; preload font; back-to-top .arc-btn--icon
├── _includes/layouts/profile.njk       # chỉ nút tải CV → .arc-btn--solid
├── _includes/partials/
│   ├── header.njk · footer.njk · theme-toggle.njk · view-toggle.njk · pagination.njk
│   ├── post-card.njk · project-card.njk · project-feed-card.njk · share.njk · live-link.njk
│   ├── project-detail.njk    # chỉ chip công nghệ
│   ├── prompt.njk            # MỚI — dòng lệnh trang trí trên h1
│   └── sidebar/{categories,popular,post-rail,recent-work,series,top-tags}.njk   # post-rail: khối TOC giữ nguyên
├── shared/404.njk                      # chip "Popular tags"
└── sites/
    ├── blog/{index,taxonomy-list,taxonomy-term}.njk    # arcDecor: true + include prompt.njk
    └── work/{index,technologies,technology}.njk        # như trên; thanh năm + chip lọc → .arc-chip
eleventy.config.js            # passthrough font + OFL → assets/fonts/ (3 site)
lib/fingerprint.js            # + fingerprintSite(dir, prefix): CSS url() trước, HTML sau (dùng fingerprintCss của 004)
lib/verify-arcade.js          # MỚI — kiểm nhóm arcade (R8), mốc BASE
scripts/fingerprint-assets.mjs # gọi fingerprintSite cho mọi site (sửa thứ tự lỗi của 004)
legacy-domain/public/**       # sinh lại — chỉ đổi ?v= của hub.css
scripts/verify.mjs            # + nhóm arcade
scripts/seo-snapshot.mjs      # MỚI — dev, so SEO trước/sau
test/verify-arcade.test.js    # MỚI
test/fingerprint.test.js      # + ca /assets/ và thứ tự CSS → HTML
```

**Structure Decision**: giữ cấu trúc nhiều site của 003/004; mọi thay đổi trình bày nằm ở `arcade-site.css` + partial dùng
chung, không thêm thư mục site hay layout mới; không đụng file nào của hub.

## Phase 0 / Phase 1 output

- [research.md](research.md): R1 phụ thuộc 004 · R2 import CSS · R3 màu + mở rộng component · R4 font + fingerprint ·
  R5 card · R6 lưới + dòng lệnh · R7 thành phần còn lại · R8 kiểm tự động · R9 ngân sách. Không còn NEEDS CLARIFICATION.
- [data-model.md](data-model.md), [contracts/ui-contract.md](contracts/ui-contract.md),
  [contracts/build-contract.md](contracts/build-contract.md), [quickstart.md](quickstart.md).

## Rủi ro

| Rủi ro | Xử lý |
|-------|-------|
| 004 merge với tên khác / chưa làm Phase 11 | R1: kiểm điểm vào trước implement; theo bản đã merge |
| Tailwind không phát biến token chỉ dùng trong `arcade.css` | R2: kiểm `--color-accent-400` trong output; `@theme static` cho biến cần |
| Preload và `url()` lệch `?v=` ⇒ tải font 2 lần | build-contract §2 + verify R8.2 |
| Thay đổi lọt sang hub | phần mở rộng ở `arcade-site.css` (hub không import); output hub chỉ khác `?v=` (T045 kiểm `git diff`) |
| Sửa thứ tự fingerprint đổi output hub | quyết định analyze F2 (b): sinh lại + commit `legacy-domain/public/**` cùng commit sửa script; SC-009 cho phép đổi `?v=` |
| `.arc-card` 004 có padding / gap sẵn ⇒ ảnh bìa thụt vào | `.arc-card--media` (R3, R5) |
| Tài liệu `specs/006` bị Tailwind quét ⇒ class thừa | `@source not` trong `main.css` (T008) |
| Glyph ngoài subset font (`▸`) | chỉ dùng `▶` / ASCII cho trang trí (R4) |
| Utility Tailwind cũ đè style arcade (layer cao hơn) | ui-contract §2 quy tắc chung: bỏ utility trùng thuộc tính khi gắn `arc-*`; kiểm ảnh chụp |
| Bóng / lún bị cắt trong hàng cuộn ngang mobile | `pb-2` cho hàng năm + chip lọc (R7) |
| Card lún khi bấm chip bên trong | `.arc-card:has(.arc-chip:active)` không lún (R3) |
