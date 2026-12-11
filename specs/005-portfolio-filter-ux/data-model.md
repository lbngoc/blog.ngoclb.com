# Data model — 005 Portfolio filter UX

Không có lưu trữ mới. Dữ liệu tính lúc build từ `collections.taxonomies` + `collections.projects`; trạng thái client chỉ
nằm trên URL, `history.state` và `document.documentElement.dataset`.

## TechFilterTerm (build-time, `techFilterTerms`)

| Trường | Kiểu | Nguồn / quy tắc |
|--------|------|-----------------|
| `name` | string | tên hiển thị của term `technologies` |
| `slug` | string | `hugoUrlize(name)`; trùng slug trang `/technologies/<slug>/` và giá trị `?tech=` |
| `url` | string | `/technologies/<slug>/` (fallback không JS) |
| `count` | number ≥ 1 | số **project** trong `term.items` |
| `rank` | number | vị trí sau khi sắp; `rank ≥ 8` ⇒ chip "extra" (ẩn ở desktop khi thu gọn) |

Sắp xếp: `count` giảm dần, rồi `name` A–Z (không phân biệt hoa/thường). Term `count = 0` bị loại.

## YearGroup (mở rộng `groupByYear`)

| Trường | Kiểu | Quy tắc |
|--------|------|---------|
| `year` | number | như cũ |
| `items` | project[] | như cũ |
| `techs` | string | MỚI: hợp các slug công nghệ của project trong năm, cách nhau bằng khoảng trắng — gắn vào section năm và link năm (`data-techs`) |

## Card (DOM)

`li[data-card][data-techs="<slug> <slug> …"]` — thay `data-tech="a|b"` cũ (đổi dấu phân cách để dùng selector `~=`).

## FilterState (client)

| Khoá | Ở đâu | Giá trị |
|------|-------|---------|
| `active` | Alpine `portfolioFilter` | `""` (không lọc) hoặc slug hợp lệ — nguồn duy nhất |
| `data-tech-active` | `<html>` | phản chiếu `active`; vắng mặt khi không lọc (CSS dựa vào đây để ẩn/hiện) |
| `tech` | query string | phản chiếu `active`; vắng mặt khi không lọc |
| `history.state.tech` | mục lịch sử do bộ lọc tạo | slug \| `null` |
| `history.state.scroll` | mục lịch sử | `scrollY` lúc rời mục đó (ghi bằng `replaceState` trước khi `pushState`) |
| `expanded` | Alpine | bool, mặc định `false`; không lưu, không lên URL |

Chuyển trạng thái:

```text
(không lọc) --chọn chip X--> (lọc X)        pushState, live region "N projects", FR-008a cuộn nếu cần
(lọc X)     --chọn chip Y--> (lọc Y)        pushState
(lọc X)     --bấm lại X / ✕--> (không lọc)  pushState, focus về chip X (hoặc chip đầu)
(bất kỳ)    --Back/Forward--> trạng thái theo URL, khôi phục scroll, không pushState
tải trang ?tech=hợp lệ  --> (lọc X)  không thêm lịch sử, không phát live region
tải trang ?tech=sai/rỗng --> (không lọc) replaceState xoá `tech`
```

`history.state.project` (của `projectDialog`, spec 002) không bị bộ lọc đọc/ghi; bộ lọc bỏ qua `popstate` khi khoá này có mặt.

## SummaryOverlap (verify-time, `summaryOverlap`)

| Trường | Kiểu | Ghi chú |
|--------|------|---------|
| `match` | bool | true ⇒ in cảnh báo |
| `score` | number 0–1 | Dice bigram ký tự cao nhất giữa summary và (câu đầu, đoạn đầu) |
| `lead` | string | đoạn đầu (gốc, chưa chuẩn hoá) đã so khớp — để in cảnh báo |

Quy tắc `match` (sau chuẩn hoá): bằng nhau ∨ (chứa trọn ∧ ngắn/dài ≥ 0.6) ∨ `score ≥ 0.8`. Summary hoặc nội dung rỗng ⇒
`match = false`.
