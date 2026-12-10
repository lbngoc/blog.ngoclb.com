# Contract — `scripts/import-disqus.mjs`

## CLI

```text
npm run build:blog            # bắt buộc trước: script phân giải URL trên _site/
node scripts/import-disqus.mjs --export <path/to/disqus-export.xml> [--dry-run] [--limit N] [--allow-unmapped]
env (không cần khi --dry-run): GITHUB_TOKEN_BOT (classic PAT `public_repo` của tài khoản bot; fine-grained PAT không ghi được vào repo của người khác. Trong lúc import, tạm đổi category `Comments` sang Open-ended vì Announcement chỉ cho chủ repo tạo discussion)
cấu hình đọc từ src/_data/site.js → site.comments (repo, categoryId)
npm script: "import:disqus": "node scripts/import-disqus.mjs"
```

| Exit | Ý nghĩa |
|------|---------|
| 0 | xong; mọi thread có bình luận hợp lệ đều ánh xạ được (hoặc `--allow-unmapped`) |
| 1 | lỗi API/IO; phần đã đăng giữ nguyên, chạy lại sẽ tiếp tục (idempotent) |
| 2 | thiếu tham số/env, `_site` chưa build, `site.comments` thiếu |
| 3 | còn thread unmapped mà không có `--allow-unmapped` (dry-run cũng trả 3 để lộ vấn đề sớm) |

## Ánh xạ URL

`thread.link` → bỏ scheme/host (`ngoclb.com`, `www.ngoclb.com`, `blog.ngoclb.com`), query, hash → đảm bảo `/` cuối →
decode → nếu khớp rule 301 **nội bộ** trong `_site/_redirects` ⇒ đích → hợp lệ khi khớp `^/\d{4}/\d{2}/[^/]+/$` và tồn
tại `_site/<path>/index.html`. Nhiều thread cùng về một bài ⇒ gộp, sắp theo `createdAt`.

## Discussion (thread)

- Tìm: discussion trong category `site.comments.categoryId` có body chứa `sha1(term)` (term = path bài).
- Không có ⇒ `createDiscussion { title: term, body: "https://blog.ngoclb.com{term}\n\n<!-- sha1: {sha1hex(term)} -->" }`.

## Body bình luận

```markdown
**{author name}** · {YYYY-MM-DD} · _imported from Disqus_

{> replying to **{parent author}**   ← chỉ khi bình luận gốc ở cấp ≥ 3}

{message → Markdown; "@x" → "@​x"}

<!-- disqus-id: {dsq:id} -->
```

- Bình luận cấp 1 ⇒ `addDiscussionComment(discussionId)`; cấp ≥ 2 ⇒ `replyToId` = id GitHub của **tổ tiên cấp 1**.
- Trước khi đăng: đọc mọi comment + reply của discussion, gom tập `disqus-id` đã có ⇒ bỏ qua bản đã có.
- Nghỉ ≥ 1s giữa các mutation; gặp secondary rate limit ⇒ chờ theo `retry-after` rồi thử lại tối đa 3 lần.

## Báo cáo (stdout, cả dry-run)

```text
threads: 42 | with comments: 18 | mapped posts: 17 | unmapped: 1
comments: total 96 | skipped deleted/spam 7 | already imported 0 | to create 89 (top 61, replies 28)
UNMAPPED:
  https://ngoclb.com/old-page/  (3 comments)
```

Dry-run in thêm, mỗi bài, danh sách `[YYYY-MM-DD] author (reply→parent)` để chủ site soát trước khi ghi.

## Dữ liệu nhạy cảm

File export không commit (`.gitignore`: `*disqus*.xml`). Body không chứa email, IP, username Disqus.
