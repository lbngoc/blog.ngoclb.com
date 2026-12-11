# Quickstart — kiểm 005 Portfolio filter UX

Chuẩn bị: `npm ci`; build production `npm run build` (gồm `verify`); xem bằng `npm run preview` (http://localhost:8788).
Hợp đồng chi tiết: [contracts/ui-contract.md](contracts/ui-contract.md); trạng thái: [data-model.md](data-model.md).

## §0. Baseline (làm TRƯỚC khi sửa code)

Trên `main` (hoặc commit trước thay đổi), `npm run build && npm run preview`, Lighthouse `/portfolio/` mobile + desktop,
3 lần, lấy trung vị. Ghi:

| Hạng mục | Mobile trước | Mobile sau | Desktop trước | Desktop sau |
|----------|-------------|-----------|---------------|------------|
| Performance | 98 | 98 | 100 | 100 |
| Accessibility | 100 | 100 | 100 | 100 |
| Best Practices | 100 | 100 | 100 | 100 |
| SEO | 69 | 69 | 69 | 69 |
| CLS / LCP | 0.000 / 1506 ms | 0.000 / 1511 ms | 0.001 / 364 ms | 0.000 / 366 ms |

Điều kiện đo: Lighthouse 12 (CLI, Chrome headless), trung vị 3 lần, bản build production phục vụ cục bộ **có nén brotli**
(server tĩnh Node; server Python không nén làm lệch Performance mobile 95 → 92 vì HTML thô +24 KB). "Trước" = commit `63910dc`
(code chưa sửa); "sau" = cây làm việc spec 005. SEO 69 giống hệt ở cả hai (do localhost, không phải thay đổi của spec).
`/portfolio/?tech=php` mobile: Performance 98, CLS 0.000, LCP 1509 ms. Axe không chạy (bỏ qua theo yêu cầu), nên chưa có mốc axe.

## §1. Tự động

```sh
npm test          # techFilterTerms (thứ tự, count), groupByYear().techs, summaryOverlap (ca trùng / không trùng / 25 project thật), main.js portfolioFilter
npm run build     # verify: 0 lỗi; 0 cảnh báo "summary trùng đoạn đầu" sau khi sửa itviecs-blog
```

Kỳ vọng thêm (không thêm file vào `content/projects/` — sẽ lệch inventory): tạm đổi dòng đầu nội dung
`blog-itviec.md` thành `New modern theme for Itviec's blog` ⇒ `npm run build; echo $?` in đúng 1 cảnh báo `itviecs-blog`
và `0`; trả lại nội dung ⇒ 0 cảnh báo. Ca thư mục tạm đã có trong `test/summary-overlap.test.js`.

## §2. Bố cục (US1) — 320, 375×667, 1366×768, 1440×900; sáng + tối

1. 375×667 chưa cuộn: thấy h1, hàng năm (trên), hàng chip (dưới) (1 hàng, PHP 18 đứng đầu, WordPress 11, Bootstrap 7, MySQL 6 …), và
   tiêu đề card đầu tiên (SC-001).
2. 320px: không có thanh cuộn ngang của trang; hai hàng cuộn ngang bằng vuốt/trackpad; Tab đi qua từng chip.
3. 1440×900: không còn khối chip trên timeline; cột trái = năm rồi 8 chip + "+19 more". Bấm / Enter / Space ⇒ hiện đủ 27,
   chữ "Show less", `aria-expanded="true"`; focus còn ở nút.
4. 1366×768 mở rộng hết: cột trái tự cuộn, chip cuối với tới được bằng chuột và Tab.
5. Lọc một công nghệ chỉ có 1 project (ngoài top 8) rồi thu gọn: chip đó vẫn hiện ở desktop (FR-004).

## §3. Lọc, URL, lịch sử (US2) — Chrome, Firefox, Safari

1. Chọn PHP ⇒ URL `/portfolio/?tech=php`, dòng "PHP · 18 projects ✕", chip có `aria-current`, năm không có PHP ẩn ở cả
   timeline và thanh năm; trình đọc màn hình đọc "18 projects" một lần.
2. Chọn WordPress ⇒ `?tech=wordpress`. Back ⇒ PHP; Back ⇒ không lọc; Forward ×2 ⇒ WordPress. Không reload (Network sạch).
   Làm 3 lần mỗi trình duyệt (SC-003).
3. Cuộn xuống giữa timeline (desktop), chọn chip khác ở cột trái ⇒ dòng trạng thái cuộn vào tầm nhìn; Back ⇒ về bộ lọc cũ
   **và** vị trí cuộn cũ (FR-008a). Bật "reduce motion" ⇒ không có cuộn mượt.
4. ✕ hoặc bấm lại chip đang chọn ⇒ về `/portfolio/`, focus ở chip vừa bỏ (hoặc chip đầu nếu nó bị thu gọn).
5. Tab mới `/portfolio/?tech=php` (throttle Slow 4G): trang hiện thẳng trạng thái lọc, không nháy danh sách đầy đủ; số
   trong tiêu đề năm đúng theo PHP ngay từ đầu; trên mobile hàng chip đã cuộn tới chip PHP (nếu ngoài khung); CLS < 0.1.
6. `?tech=khong-co`, `?tech=`, `?tech=PHP`, `?tech=php&tech=mysql`, `?tech=php&utm_source=x` ⇒ theo bảng URL của contract.
7. Đang lọc PHP, mở hộp thoại một project ⇒ URL `/project/<slug>/`; đóng (Esc / ✕ / nền / Back) ⇒ `/portfolio/?tech=php`,
   bộ lọc giữ.
8. Nhảy năm khi đang lọc ⇒ URL `/portfolio/?tech=php#y-2016` (giữ query).
9. Tắt JavaScript: bấm chip ⇒ `/technologies/<slug>/` (200); "+N more" ⇒ `/technologies/`.
10. Xem nguồn `/portfolio/?tech=php`: `<link rel="canonical" href="https://blog.ngoclb.com/portfolio/">`; sitemap không có `?tech=`.

## §4. Nội dung (US3)

`/project/itviecs-blog/` và hộp thoại: tóm tắt "A new modern theme for Itviec's blog." + đoạn nội dung mới không lặp câu
đó, không có vai trò/khách hàng/số liệu mới. Chủ site duyệt.

## §5. Card nhiều ảnh (US5)

Card > 4 ảnh có "View N screenshots" mở hộp thoại tại ảnh 1 (chuột, Enter); trình đọc màn hình đọc kèm tên project. Card
0–4 ảnh không có nhãn này. Tắt JS ⇒ link tới `/project/<slug>/`.

## §6. A11y + hiệu năng

- axe DevTools `/portfolio/`: không lọc, đang lọc, desktop mở rộng — 0 critical, không thêm serious so với baseline.
- Toàn bộ §2–§3 làm được chỉ bằng bàn phím, focus thấy rõ sáng + tối; tương phản chip đang chọn ≥ 4.5:1.
- Lighthouse sau thay đổi: điền bảng §0, mọi ô ≥ "trước".

## Kết quả kiểm (implement, 2026-12-11)

Chrome headless (CDP) trên `_site` build production, phục vụ bằng server tĩnh:

- §2: 320×640 và 375×667 không tràn ngang (`scrollWidth == clientWidth`); tiêu đề card đầu tiên ở y≈430 < 667 khi chưa cuộn (SC-001);
  1366×768 mở rộng đủ 27 chip, cột trái tự cuộn, chip cuối thấy được. Chưa kiểm chế độ tối bằng mắt.
- §3 (Chrome): chọn PHP ⇒ `?tech=php`, "PHP · 18 projects", `aria-current`, 18 card hiện; WordPress ⇒ 11; Back ⇒ PHP; Back ⇒ không lọc;
  Forward ×2 ⇒ WordPress; ✕ ⇒ `/portfolio/`; "+19 more" ⇒ "Show less" + 27 chip; mở thẳng `?tech=PHP&utm=1` ⇒ lọc ngay, số
  năm đúng (2020 · 1, 2019 · 2, 2018 · 3, 2017 · 2, 2016 · 5, 2015 · 1, 2014 · 4); `?tech=nope` ⇒ không lọc, URL về `/portfolio/`;
  mở hộp thoại project từ `?tech=php` rồi Back ⇒ về `/portfolio/?tech=php`, bộ lọc giữ.
- §1/§4: `verify` in đúng 1 cảnh báo khi bản copy `blog-itviec.md` có dòng đầu trùng summary (exit 0); 0 cảnh báo với nội dung đã sửa.
- FR-013: sitemap 0 `?tech=`; canonical `https://blog.ngoclb.com/portfolio/`.
- Chế độ tối (375×667 và 1440×900, `?tech=php`/`?tech=wordpress`): chip chọn có ✓ + nền đậm, dòng trạng thái và cột trái đọc rõ (T007).
- Bàn phím (Chrome): Enter trên chip ⇒ lọc; Space trên "+N more" ⇒ `aria-expanded="true"`, focus giữ nguyên, không điều hướng
  (đã thêm `x-on:keydown.space` vì là thẻ `<a>`). Vòng focus dựa vào `focus-visible:outline-*`, chưa soi bằng mắt.
- **Bỏ qua theo yêu cầu**: Firefox, Safari, axe (T012 và T021 chỉ kiểm trên Chrome; T001 không có mốc axe).

## Kết quả axe (sau converge, 2026-12-11)

axe-core (Playwright + Chrome headless, tag wcag2a/aa, wcag21a/aa, best-practice) trên `_site`, 7 trạng thái: mobile 375
sáng không lọc; mobile 375 tối `?tech=php`; mobile 320 sáng `?tech=wordpress`; desktop 1440 sáng không lọc; desktop 1440
sáng bấm "+N more"; desktop 1440 tối click chip PHP; desktop 1440 tối `?tech=zend-framework` + mở rộng.

- Lần đầu: 0 critical; 2 serious — (1) `color-contrast` chế độ tối ở "+N more" và "View N screenshots" (2.3–2.55:1) do dùng
  `primary-300/200/800` không có trong theme ⇒ Tailwind không sinh class, chữ giữ `primary-700`; (2)
  `label-content-name-mismatch` ở ô ảnh "+N" (có từ spec 002).
- Đã sửa: đổi sang tông có sẵn (`dark:text-primary-400`, `hover:text-primary-900`, `dark:hover:text-primary-100`); nhãn ô
  "+N" thành "<title>, image 4, +N more".
- Lần hai: **0 critical, 0 serious, 0 moderate, 0 minor** ở cả 7 trạng thái; không tràn ngang. Firefox/Safari vẫn chưa kiểm.
