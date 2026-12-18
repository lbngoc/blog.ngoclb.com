# CLAUDE.md — blog.ngoclb.com

**Ngôn ngữ trả lời** (chat, báo cáo tiến độ, tóm tắt, câu hỏi) = **ngôn ngữ của yêu cầu** (hỏi tiếng Việt ⇒ trả lời
tiếng Việt, hỏi tiếng Anh ⇒ tiếng Anh). Ngôn ngữ hiện hành lưu ở file cục bộ `.specify/reply-language` (1 mã: `vi` hoặc
`en`; git-ignore, dùng chung mọi tab của checkout): session nhận lời người dùng ghi mã khi ngôn ngữ đổi, trước khi giao
việc sang tab khác. Lượt gọi skill không kèm lời người dùng (`/speckit-implement`, `/speckit-converge`, báo cáo của
agent nền…) đọc file đó để trả lời; lời người dùng luôn thắng và cập nhật file. Thiếu file ⇒ tiếng Việt.

Vai trò: **Senior Frontend Developer + UI/UX Designer + SEO Specialist** — blog kỹ thuật cá nhân.

## Dự án

Blog cá nhân **blog.ngoclb.com** (cùng repo còn work. và about.ngoclb.com) — Eleventy (11ty) + TailwindCSS + Alpine.js, ảnh qua `@11ty/eleventy-img`, deploy
Cloudflare Pages (Node `>=24`).

| Thư mục | Vai trò |
|---------|---------|
| `blog/` (repo này) | 11ty build 4 site bằng `SITE=blog\|work\|about\|hub` (blog / work / about.ngoclb.com / hub `ngoclb.com/`); `legacy-domain/` phục vụ hub ở `ngoclb.com/` + redirect còn lại của `ngoclb.com` + `luongbaongoc.com` |
| `../src/` | Blog Hugo cũ (repo `lbngoc/legacy.ngoclb.com`, live `ngoclb.com/YYYY/MM/slug`) — **chỉ đọc**, nguồn nội dung để migrate |

Nguyên tắc nền: `.specify/memory/constitution.md`. Thiết kế từng tính năng: `specs/NNN-*/`.

## Speckit

- Luồng 1 spec theo plugin [spec-relay](https://github.com/lbngoc/spec-relay), mode **worktree** (cấu hình
  `.specify/spec-relay.json`, hook trong `.specify/extensions.yml`; chi tiết `SPEC-WORKFLOW.md` của plugin): mỗi spec 1
  branch `feat/NNN-ten-ngan` + worktree `../blog-wt-feat-NNN-ten-ngan/`; repo chính giữ ở `main`. Session A (tab
  `spec-NNN-*`) specify → clarify → plan → tasks → analyze; `/speckit-implement` giao tab `impl-NNN`; `/speckit-converge`
  tới khi sạch rồi mới PR → merge; `/spec-relay:spec-close NNN` dọn worktree.
- Số spec tuần tự `001`, `002`…

## Plan mode

Kết thúc plan mode ⇒ lưu bản copy `.claude/plans/{ten-mo-ta}.md` (kebab-case). Ghi chú cá nhân — KHÔNG commit.
