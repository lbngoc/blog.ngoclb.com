# Contract — Popular snapshot (`src/_data/popular.json`) + `scripts/fetch-popular.mjs`

## File

```json
{
  "source": "ga4",
  "property": "properties/123456789",
  "host": "blog.ngoclb.com",
  "range": { "start": "90daysAgo", "end": "today" },
  "fetchedAt": "2026-12-14T02:00:05Z",
  "items": [
    { "path": "/2022/07/fish-shell-abbr/", "views": 412 },
    { "path": "/2021/03/command-failed-node-pre-gyp-install---fallback-to-build/", "views": 230 }
  ]
}
```

- `items`: ≤ 200, sắp `views` giảm dần, `path` duy nhất (đã chuẩn hoá: không query/hash, có `/` cuối, đã decode),
  `views` số nguyên ≥ 1.
- Không có trường nào chứa dữ liệu người dùng (chỉ path + tổng lượt xem).
- `fetchedAt` chỉ đổi khi `items` đổi (để job không commit vô ích).
- File vắng mặt / JSON hỏng / thiếu `items` ⇒ build coi như `items: []` + `console.warn`, không lỗi.
- Commit ban đầu: `{ "source": "ga4", "items": [] }` (khối Popular chỉ còn bài ghim cho tới lần chạy job đầu).

## CLI

```text
node scripts/fetch-popular.mjs [--dry-run] [--out src/_data/popular.json] [--days 90] [--host blog.ngoclb.com]
env: GA4_SA_KEY (JSON khoá service account, bắt buộc), GA4_PROPERTY_ID (số, bắt buộc)
npm script: "popular": "node scripts/fetch-popular.mjs"
```

| Trường hợp | Kết quả |
|------------|---------|
| thiếu env | exit 2, thông báo biến thiếu, không ghi file |
| API/token lỗi | exit 1, in mã + message của Google, không ghi file |
| `--dry-run` | in bảng top 20 + tổng số path, không ghi file, exit 0 |
| `items` không đổi so với file cũ | không ghi file (giữ `fetchedAt`), in "unchanged" |

## Workflow `.github/workflows/popular-posts.yml`

- `on: schedule (cron "0 2 * * 1") + workflow_dispatch`; `permissions: contents: write`; Node 24.
- Bước: checkout `main` → setup Node (không `npm ci`: script chỉ dùng built-in) → `node scripts/fetch-popular.mjs` →
  nếu `git status --porcelain src/_data/popular.json` có thay đổi ⇒ commit `chore(data): refresh popular posts` và push.
- Secrets: `GA4_SA_KEY`, `GA4_PROPERTY_ID`. Lỗi ⇒ job đỏ (GitHub gửi mail), snapshot cũ giữ nguyên.
