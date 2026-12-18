#!/usr/bin/env node
// Gắn `?v=<hash>` vào tham chiếu `/assets/*` trong mọi trang HTML của _site. Chạy sau tailwind (build:<site>), vì
// main.css chỉ có sau bước đó. Xem lib/fingerprint.js.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { assetHasher, fingerprintHtml, fingerprintCss } from "../lib/fingerprint.js";

const SITE = process.argv[2];
const prefixAt = process.argv.indexOf("--prefix");
const PREFIX = prefixAt > 0 ? process.argv[prefixAt + 1] : "/assets/";
if (!PREFIX || !PREFIX.startsWith("/") || !PREFIX.endsWith("/")) {
  console.error('fingerprint: --prefix phải dạng "/xxx/"');
  process.exit(1);
}
if (!SITE) {
  console.error("fingerprint: cần đối số thư mục output (vd _site/blog)");
  process.exit(1);
}
if (!existsSync(SITE)) {
  console.error(`fingerprint: thiếu thư mục ${SITE}`);
  process.exit(1);
}
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const hashOf = assetHasher(SITE);
let changed = 0;
const files = walk(SITE).filter((f) => f.endsWith(".html"));
for (const f of files) {
  const html = readFileSync(f, "utf8");
  const out = fingerprintHtml(html, hashOf, PREFIX);
  if (out !== html) {
    writeFileSync(f, out);
    changed++;
  }
}
// CSS: chỉ khi có `--prefix` tường minh (hub) — main.css của 3 site không đổi.
if (prefixAt > 0) {
  for (const f of walk(SITE).filter((x) => x.endsWith(".css"))) {
    const css = readFileSync(f, "utf8");
    const out = fingerprintCss(css, hashOf, PREFIX);
    if (out !== css) {
      writeFileSync(f, out);
      changed++;
    }
  }
}
console.log(`fingerprint: ${changed}/${files.length} trang có tham chiếu ${PREFIX} được gắn ?v=`);
