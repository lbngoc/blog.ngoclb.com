# Quickstart — kiểm hub end-to-end

Hướng dẫn kiểm, không phải mã triển khai. Contract: [routing](contracts/routing-contract.md),
[ui](contracts/ui-contract.md), [build](contracts/build-contract.md).

## 0. Chuẩn bị

Node ≥ 24, `npm ci`, `npx wrangler` chạy được (không cần đăng nhập cho `pages dev`).

## 1. Build + verify + kiểm lệch

```sh
npm test                                   # unit: resolve theo host, Function, registry, đồng bộ, theme cookie
npm run build                              # blog, work, about, hub → verify 4 site → legacy:check
```

Mong đợi: tất cả xanh; `verify:hub` in ngân sách gzip (JS ≤ 5 KB, tổng ≤ 50 KB). Nếu `legacy:check` đỏ:
`npm run legacy:rules` rồi commit `legacy-domain/`.

Kiểm 3 site không đổi (FR-016): so `_site/{blog,work,about}` trước/sau nhánh (vd build `main` vào thư mục tạm,
`diff -r`) — chỉ chấp nhận khác biệt bằng 0.

Kiểm tất định: `npm run build:hub && npm run legacy:check` hai lần liên tiếp đều xanh.

## 2. Preview cục bộ (hub + Function)

```sh
npm run legacy:build                       # build blog + hub, sinh rules, đồng bộ hub vào legacy-domain/public/
npm run preview:legacy                     # http://localhost:8789
```

Ở terminal khác:

```sh
curl -sI http://localhost:8789/                       # 200 text/html, không Location
curl -sI "http://localhost:8789/?utm_source=x"        # 200
curl -sI http://localhost:8789/index.html             # 200
curl -s  http://localhost:8789/robots.txt             # Allow: / + Sitemap: https://ngoclb.com/sitemap.xml
curl -s  http://localhost:8789/sitemap.xml            # đúng 1 <loc>https://ngoclb.com/</loc>
curl -sI http://localhost:8789/hub-assets/nope.js     # 404
curl -sI http://localhost:8789/2020/10/tracking-redirects-with-curl/   # 301 → blog (như trước)
curl -sI http://localhost:8789/vultr-vps              # 302 → đối tác
curl -sI http://localhost:8789/favicon.ico            # 301 → blog
curl -sI -H "Host: luongbaongoc.com" http://localhost:8789/            # 301 → https://about.ngoclb.com/
curl -sI -H "Host: luongbaongoc.com" http://localhost:8789/robots.txt  # 301 → about (như trước)
node scripts/check-live.mjs --site legacy --origin http://localhost:8789   # 424 URL, 0 lỗi
```

## 3. Mở trình duyệt `http://localhost:8789/`

- Thấy tên, role, tagline, 3 lối vào, 4 link social; bấm từng link → đúng đích (Blog/Work/About là URL production).
- Bàn phím: Tab đi theo thứ tự ui-contract §2, focus thấy rõ; Enter mở link.

## 4. Trợ năng & tiến bộ dần (DevTools)

| Kiểm | Cách | Mong đợi |
|------|------|----------|
| Không JS | DevTools → Disable JavaScript, reload | đủ nội dung + link, hình khối CSS còn, không nút theme, không chuyển động |
| Reduced motion | Rendering → Emulate `prefers-reduced-motion: reduce` | canvas dừng/ẩn ngay (không reload), không parallax |
| Canvas lỗi | Console: `HTMLCanvasElement.prototype.getContext = () => null` trước khi script chạy (Local Overrides / snippet) | không lỗi hiển thị, trang nguyên vẹn |
| Tab ẩn | chuyển tab 10 s, Performance monitor | CPU ~0 khi ẩn |
| Parallax | di chuột; trên điện thoại Android nghiêng máy; iOS Safari | hình khối dịch nhẹ, chữ đứng yên; iOS không hỏi quyền |
| Forced colors | Rendering → `forced-colors: active` | lớp trang trí ẩn, link thấy rõ |
| 320 px, zoom 200 % | Device toolbar | không tràn ngang |
| Screen reader | VoiceOver rotor | 2 landmark nav có nhãn, không đọc canvas/hình khối, link email đọc rõ |
| axe | extension axe DevTools, light + dark | 0 lỗi serious/critical |

## 4b. Giao diện terminal + arcade (FR-010a, ui-contract §8)

1. Desktop ≥ 768 px: 3 card một hàng, **cao bằng nhau** (Blog blurb 2 dòng không làm lệch); hover nổi, bấm lún; bóng màu
   blog xanh / work cam / about xám ở cả light + dark.
2. Tải lại: tên glitch 1 lần; dòng `> vibe-coder --fullstack` gõ dần, con trỏ nháy rồi đứng yên trong ≤ 5 s; dòng 2 hiện.
3. Reduced motion bật: dòng lệnh hiện đủ ngay, không nháy, không glitch, không nổi/lún.
4. Network: `jbm-700.woff2` từ `/hub-assets/` (≤ 16 KB), 0 host ngoài; chặn font (DevTools block request) ⇒ chữ mono hệ
   thống, không chữ vô hình, CLS ≈ 0.
5. VoiceOver: đọc "Ngoc Luong", dòng lệnh đọc một lần (không lặp tên, không đọc `[ 01 ]`/`READ ▶`); link card đọc tên site +
   blurb. Forced colors: không nền lưới/HUD, card có viền.
6. 320 px + zoom 200 %: không tràn ngang, nhãn HUD ẩn, HUD không che chữ.

## 5. Theme

1. Mở `https://blog.ngoclb.com`, chọn dark → mở hub (production hoặc preview trên domain `*.ngoclb.com`) → dark ngay,
   không nháy.
2. Trên hub bấm nút theme tới light → mở about → light.
3. Chặn cookie (Settings) → bấm nút: theme đổi trong phiên, Console không lỗi.

Trên `localhost`/`*.pages.dev` cookie chỉ theo host hiện tại (không dùng chung được với subdomain) — kiểm bước 1–2 sau
deploy production.

## 5b. Logo + favicon (US5)

- `npm run brand:check` xanh; `npm run preview:blog` → header có logo `>ngoclb_`, con trỏ nháy ~4 nhịp rồi đứng yên; reload
  với Emulate `prefers-reduced-motion: reduce` ⇒ không nháy; dark mode ⇒ chữ sáng, `>` cam, con trỏ xanh nhạt.
- Tab trình duyệt hiện favicon `>_` (blog, work, about, hub); `curl -s http://localhost:8788/manifest.json` có `"name": "ngoclb"`.
- `curl -sI http://localhost:8789/favicon.ico` (legacy) ⇒ 301 → `https://blog.ngoclb.com/favicon.ico` (như trước).
- VoiceOver: link logo đọc "ngoclb — Blog home".

## 6. Hiệu năng & SEO

- Lighthouse mobile (`/`, light và dark): Performance, Accessibility, Best Practices, SEO ≥ 95; LCP là khối chữ; CLS 0.
- Network: 0 request tới host ngoài; tổng transfer (gzip) ≤ 50 KB, `hub.js` ≤ 5 KB.
- Rich Results Test / Schema validator với HTML của `/`: `WebSite` + `Person` 0 lỗi.

## 7. Sau deploy production (≤ 30 phút sau merge)

```sh
node scripts/check-live.mjs --site legacy --origin https://ngoclb.com
node scripts/check-live.mjs --site legacy --origin https://www.ngoclb.com
node scripts/check-live.mjs --site luongbaongoc --origin https://luongbaongoc.com
node scripts/check-live.mjs --site luongbaongoc --origin https://www.luongbaongoc.com
curl -sI https://ngoclb-legacy.pages.dev/ | grep -i x-robots-tag      # noindex
curl -sI https://ngoclb.com/ | grep -i x-robots-tag                    # (không có)
```

Mong đợi: 0 lỗi (mốc 424 / 424 / 6 / 6). Search Console: nộp `https://ngoclb.com/sitemap.xml`.
