# Contract — Nội dung (front matter + shortcode)

Tác giả viết bài mới theo contract này; không cần sửa code (Constitution V, SC-009).

## 1. Vị trí file

```text
content/
├── posts/<slug>.md                  # bài đơn
├── posts/<slug>/index.md (+ ảnh)    # bài dạng thư mục (bundle)
├── projects/<slug>.md
├── pages/about.md
├── terms/<taxonomy>/<slug>.md       # tuỳ chọn: mô tả/alias cho 1 term
├── images/YYYY/MM/*                 # ảnh dùng chung → /images/YYYY/MM/*
└── static/**                        # copy nguyên → / (ads.txt, favicon…)
```

## 2. Front matter bài (YAML `---`)

```yaml
title: "string"                 # bắt buộc
date: 2024-11-02T10:00:00+07:00 # bắt buộc; YYYY/MM của URL lấy từ chuỗi này
lastmod: 2024-12-01             # tuỳ chọn
slug: my-post                   # tuỳ chọn (thiếu ⇒ từ title); bài migrate luôn có
draft: false
description: "≤160 ký tự"       # tuỳ chọn
summary: "string"               # tuỳ chọn
images: [2024/11/cover.jpg]     # path dưới content/images/ hoặc file trong thư mục bài
showFeaturedImage: true
categories: [tutorials]
tags: [fish, vscode]
series: [Themes Guide]
authors: [ngoclb]
aliases: [/old-path]
toc: true
math: false
customCSS: [style.css]
source: https://…               # bài trích/dịch
lang: en                        # en | vi
```

Kiểu sai / thiếu trường bắt buộc / ảnh không tồn tại ⇒ build lỗi với tên file.

Front matter project: `title, date, slug, preview, images, technologies, aliases` (+ thân Markdown mô tả).

## 3. Shortcode (cú pháp Hugo, giữ tương thích bài cũ)

Dạng: `{{< name arg key="value" >}}`, cặp `{{< name >}}…{{< /name >}}`; `{{% … %}}` = nội dung bên trong được render
Markdown. Viết shortcode nguyên văn (ví dụ trong bài hướng dẫn): `{{</* name */>}}`.

| Shortcode | Tham số | Output |
|-----------|---------|--------|
| `codepen` | `id` (bắt buộc), `user`=ngoclb, `height`=500, `tab`=result, `theme`=8862 | iframe lazy + link "See the Pen" |
| `iframe` | `src` (bắt buộc), `width`=100%, `height`=auto, `title` | iframe lazy trong wrapper |
| `raw-html` (cặp) | — | HTML nguyên văn |
| `figure` | `src`, `alt`, `caption`/`title`, `link`, `class` | `<figure>` + ảnh tối ưu |
| `youtube` | `id` (vị trí 1) | facade thumbnail → iframe nocookie khi bấm |
| `vimeo_simple` | `id` | facade → iframe khi bấm |
| `twitter_simple` | `id` (vị trí 1), `user` | trích dẫn tĩnh + link |
| `instagram_simple` | `id`, `hidecaption` | thẻ tĩnh + link |
| `highlight` (cặp) | `lang`, `"linenos=table,hl_lines=…"` | code tô màu build-time |
| `math`, `math.inline` (cặp) | — | KaTeX build-time (cần `math: true`) |
| `css`, `css.inline` (cặp) | — | `<style>` gom vào `<head>` trang |

Shortcode ngoài bảng ⇒ build lỗi `Unknown shortcode "<name>" in <file>:<line>`.

## 4. Markdown

CommonMark + GFM tables, footnote (`^` làm link quay về), heading id tự sinh, code fence ```` ```lang ```` (Prism),
link `https://ngoclb.com/…` tự chuyển thành nội bộ, ảnh `![alt](path)` tương đối thư mục bài hoặc `/images/…`.
