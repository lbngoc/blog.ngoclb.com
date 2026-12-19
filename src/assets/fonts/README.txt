# Font tự host (hub, spec 004; spec 006 dùng cho blog/work/about)

`jetbrains-mono-700.woff2` — JetBrains Mono Bold (700), giấy phép SIL OFL 1.1 (`OFL.txt`), nguồn bản phát hành chính thức
https://github.com/JetBrains/JetBrainsMono/releases/tag/v2.304 (`fonts/ttf/JetBrainsMono-Bold.ttf`).

Subset Latin cơ bản + `· ▶ ◐` (chạy một lần, không phải dependency của dự án):

```sh
pip install fonttools brotli
pyftsubset JetBrainsMono-Bold.ttf --unicodes="U+0020-007E,U+00B7,U+25B6,U+25D0" --layout-features='' \
  --flavor=woff2 --no-hinting --desubroutinize --output-file=jetbrains-mono-700.woff2
```
