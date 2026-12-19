#!/usr/bin/env node
// Gắn `?v=<hash>` vào tham chiếu `<prefix>*` (mặc định /assets/) trong output: `url()` của mọi CSS trước, rồi `href|src`
// của mọi HTML. Chạy sau tailwind (build:<site>), vì CSS chỉ có sau bước đó. Xem lib/fingerprint.js (fingerprintSite).
import { existsSync } from "node:fs";
import { fingerprintSite } from "../lib/fingerprint.js";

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
const r = fingerprintSite(SITE, PREFIX);
console.log(`fingerprint: ${r.pagesChanged}/${r.pages} trang + ${r.cssChanged} CSS có tham chiếu ${PREFIX} được gắn ?v=`);
