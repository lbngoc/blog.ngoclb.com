#!/usr/bin/env node
// Sinh bộ favicon + manifest cho cả 4 site từ MỘT nguồn `src/assets/brand/icon.svg` vào content/static/ (cùng tên file cũ).
//   npm run brand        — ghi file (chạy khi đổi icon, rồi commit kết quả)
//   npm run brand:check  — so byte với bản đã commit, lệch ⇒ exit 1 (trong `npm run build`)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import sharp from "sharp";
import { pngsToIco } from "../lib/brand/ico.js";

const SRC = "src/assets/brand/icon.svg";
const OUT = "content/static";
const BRAND = "#1d63d1";
const check = process.argv.includes("--check");

const svg = readFileSync(SRC, "utf8");
const render = (source, size) =>
  sharp(Buffer.from(source), { density: Math.max(72, Math.ceil((72 * size * 2) / 32)) })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();

const png16 = await render(svg, 16);
const png32 = await render(svg, 32);
// iOS tự bo góc ⇒ apple-touch-icon là ô vuông nền đặc.
const square = svg.replace('<rect width="32" height="32" rx="7"', '<rect width="32" height="32"');
if (square === svg) throw new Error(`brand: không tìm thấy ô bo góc trong ${SRC}`);

const manifest = {
  name: "ngoclb",
  short_name: "ngoclb",
  icons: [
    { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
    { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
  ],
  theme_color: BRAND,
  background_color: "#ffffff",
  display: "standalone",
};

const files = {
  "favicon-16x16.png": png16,
  "favicon-32x32.png": png32,
  "favicon.ico": pngsToIco([
    { size: 16, data: png16 },
    { size: 32, data: png32 },
  ]),
  "apple-touch-icon.png": await render(square, 180),
  "android-chrome-192x192.png": await render(svg, 192),
  "android-chrome-512x512.png": await render(svg, 512),
  "manifest.json": Buffer.from(JSON.stringify(manifest, null, 2) + "\n"),
};

if (check) {
  const stale = Object.entries(files).filter(([n, buf]) => !existsSync(join(OUT, n)) || !readFileSync(join(OUT, n)).equals(buf));
  if (stale.length) {
    console.error(`brand: lệch với ${SRC}: ${stale.map(([n]) => n).join(", ")} — chạy \`npm run brand\` rồi commit.`);
    process.exit(1);
  }
  console.log(`brand: khớp (${Object.keys(files).length} file)`);
} else {
  for (const [n, buf] of Object.entries(files)) {
    mkdirSync(dirname(join(OUT, n)), { recursive: true });
    writeFileSync(join(OUT, n), buf);
  }
  console.log(`brand: đã ghi ${Object.keys(files).length} file vào ${OUT}/`);
}
