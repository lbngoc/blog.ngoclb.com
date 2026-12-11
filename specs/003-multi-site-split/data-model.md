# Data model — 003 multi-site-split

Không có cơ sở dữ liệu; "dữ liệu" là module JS trong repo + front matter + output build. Nguồn sự thật đánh dấu ★.

## Site ★ `src/_data/sites.js` (export default = registry, + `resolveSite`, `currentSite`)

| Field | Kiểu | Ghi chú |
|-------|------|---------|
| `key` | `"blog" \| "work" \| "about"` | Giá trị hợp lệ của `SITE` |
| `origin` | string | `https://blog.ngoclb.com`, `https://work.ngoclb.com`, `https://about.ngoclb.com` (không `/` cuối) |
| `name` | string | `Blog`, `Work`, `About` — dùng trong title trang chủ, menu, `og:site_name` |
| `description` | string | Mô tả mặc định của site (R11) |
| `feed` | boolean | chỉ blog `true` |
| `comments` | boolean | blog, work `true`; about `false` |
| `outDir` | string | `_site/<key>` |
| `templates` | string | `src/sites/<key>/` |
| `content` | string[] | glob content thuộc site (blog: posts, terms, pages; work: projects; about: about) |
| `taxonomies` | string[] | blog: categories, tags, series, authors; work: technologies; about: [] |

Quy tắc: `resolveSite(undefined | "x")` ném lỗi liệt kê giá trị hợp lệ. `indexing` theo biến môi trường của từng Pages
project (`SITE_INDEXING`), không nằm trong registry.

## Menu item (suy ra từ registry)

`{ name: site.name, url: site.origin + "/", key }` cho cả 3 site theo thứ tự Blog, Work, About; `current = key === SITE`.

## Profile ★ `src/_data/profile.js`

| Field | Kiểu | Bắt buộc | Ghi chú |
|-------|------|----------|---------|
| `name` | string | ✓ | "Ngoc Luong" |
| `brand` | string | ✓ | "ngoclb" (hậu tố title) |
| `role` | string | ✓ | "Fullstack Developer" |
| `tagline` | string | ✓ | "Developer. Mostly vibe-coding at home these days." |
| `avatar` | path | ✓ | ảnh trong `content/images/` |
| `location` | string | | "Ho Chi Minh City, Vietnam" (nguồn: CV cũ) |
| `email` | string | ✓ | `hi@ngoclb.com` |
| `social` | `{ key, label, url }[]` | ✓ | GitHub, LinkedIn, Stack Overflow (+ khác nếu chủ site muốn); dùng cho footer, about, `sameAs` |
| `now` | string (Markdown ngắn) | ✓ | "Hiện đang làm gì" — có chuyện Claude Code Max |
| `skills` | `{ group, items: string[] }[]` | ✓ | ≥ 1 nhóm; nguồn: danh sách phẳng trên CV cũ, nhóm lại (Frontend, Backend, Mobile, Data, DevOps & tools…) |
| `experience` | `{ start, end?, role, org, summary?, projects?: slug[] }[]` | ✓ | sắp mới → cũ; `end` rỗng = hiện tại; `projects` là slug project trên work (link `work/<slug>/`) — build lỗi nếu slug không tồn tại |
| `education` | `{ start, end, school, degree? }[]` | | |
| `uses` | `{ group, items: { name, note? }[] }[]` | ✓ | công cụ / setup (để trống cho chủ site điền nếu không suy ra được) |
| `cvFile` | string | ✓ | `/cv.pdf` |

Nội dung văn xuôi của about (giới thiệu) ở `content/about/index.md` (front matter `title`, `description`). Không chứa chữ
"freelancer". Mục không suy ra được từ nguồn (about cũ, CV `luongbaongoc.com` 2021, thông tin đã chốt) để giá trị rỗng +
`TODO(owner)` trong comment, và khối tương ứng ẩn khi rỗng — chủ site điền trước merge.

## Project (front matter hiện có + computed mới) `content/projects/*.md`

Giữ nguyên field hiện có (`title`, `date`, `slug`, `preview`, `images`, `technologies`, `summary`, `type`, `role`, `client`,
`status`, `highlights`, `aliases`). Computed thêm trong `projects.11tydata.js`:

| Field | Giá trị | Dùng ở |
|-------|---------|--------|
| `permalink` | work: `/<slug>/`; site khác: `false` | |
| `legacyPath` | `/project/<slug>/` | moves, alias cũ, `commentTerm` |
| `workUrl` | `https://work.ngoclb.com/<slug>/` | "Recent work", about `experience.projects` |
| `commentTerm` | `= legacyPath` | giscus `data-term` (giữ thread) |

Validation: slug ∉ danh sách path dành riêng của work (research R4) — build work dừng.

## Taxonomy term (theo site)

Như hiện tại (`taxonomy`, `name`, `slug`, `url`, `items`, `aliases`, `description`) nhưng chỉ dựng cho taxonomy của site
hiện tại. Work: `url = /technologies/<slug>/`, `items` = project.

## Move rule ★ `lib/sites/moves.js`

| Field | Kiểu | Ghi chú |
|-------|------|---------|
| `from` | path trên blog/ngoclb.com | dạng có `/` cuối; builder sinh thêm biến thể không `/` |
| `to` | URL tuyệt đối | thuộc work hoặc about |
| `kind` | `section \| project \| project-alias \| taxonomy \| term \| page \| page-alias` | để verify báo lỗi dễ đọc |

Tính từ: projects (slug + aliases), term `technologies` (từ project), danh sách tĩnh (`/portfolio/`, `/project/`, `/projects/`,
`/technologies/`, `/about/`, `/contact/`). Bất biến: `from` duy nhất; `to` không là `from` của rule nào (không chain); `to`
tồn tại trong output site đích khi output đó có mặt.

## Redirect rule (output)

| Nơi | Định dạng |
|-----|-----------|
| `_site/<s>/_redirects` | `from to status` (Cloudflare Pages); blog = legacy + moves + alias + section + feed; work/about: chỉ rule nội bộ của chính site (hiện không có — file có thể rỗng) |
| `legacy-domain/functions/_rules.js` (sinh) | `legacy` (affiliate + 2 rule nội bộ) và `aliases: { from, to (URL tuyệt đối) }[]` |
| `legacy-domain/lib/resolve.js` | host `luongbaongoc.com`/`www.` ⇒ repo app → `apps.ngoclb.com` + path, CV cũ → `about/cv.pdf`, còn lại → about; host khác ⇒ legacy → aliases → fallback `blog + path` |
| `legacy-domain/app-repos.js` ★ | `string[]` tên repo GitHub Pages project site (dữ liệu) |

## Theme preference (client)

Cookie `theme` ∈ {`light`, `dark`}; vắng = system. Thuộc tính ở [contracts/ui-contract.md](contracts/ui-contract.md) §4.
Di trú: `localStorage.theme` (blog cũ) → cookie một lần rồi xoá key.

## Trạng thái ra mắt

`preview` (nhánh, `*.pages.dev`, `noindex`) → `merged` (3 project build từ `main`) → `live-checked` (check:live 4 host đạt) →
`indexed` (bật `SITE_INDEXING=true` cho work/about; blog vẫn như hiện tại).
