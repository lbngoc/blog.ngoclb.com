#!/usr/bin/env node
// Kiểm toàn bộ URL trong legacy/url-inventory.json trên một origin đang chạy.
//   node scripts/check-live.mjs --origin http://localhost:8788 [--expect-host blog.ngoclb.com]
import { readFileSync } from "node:fs";

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const origin = (opt("origin") ?? "").replace(/\/$/, "");
const expectHost = opt("expect-host");
if (!origin) {
  console.error("Usage: check-live.mjs --origin <url> [--expect-host <host>]");
  process.exit(1);
}
const inventory = JSON.parse(readFileSync("legacy/url-inventory.json", "utf8"));
const errors = [];
const get = (url) => fetch(url, { redirect: "manual" });
const isRedirect = (s) => s >= 300 && s < 400;

async function check(item) {
  const url = origin + item.path;
  let res = await get(url);
  if (item.expect === 200 && expectHost) {
    // domain cũ: mọi URL 200 của bản cũ phải 301 một bước tới cùng path trên host mới (hoặc URL chuẩn nếu là alias)
    const to = res.headers.get("location") ? new URL(res.headers.get("location"), url) : null;
    if (res.status !== 301 || !to) errors.push(`${item.path}: mong 301, nhận ${res.status}`);
    else if (to.host !== expectHost) errors.push(`${item.path}: đích ${to.href} không thuộc ${expectHost}`);
    else if (to.pathname !== item.path) errors.push(`${item.path}: đích đổi path thành ${to.pathname}`);
    return;
  }
  if (item.expect === 200) {
    if (res.status !== 200) errors.push(`${item.path}: mong 200, nhận ${res.status}`);
    return;
  }
  if (res.status !== item.expect) {
    errors.push(`${item.path}: mong ${item.expect}, nhận ${res.status}`);
    return;
  }
  const loc = res.headers.get("location");
  if (!loc) return errors.push(`${item.path}: ${res.status} nhưng thiếu Location`);
  const to = new URL(loc, url);
  if (item.kind === "legacy-redirect" && !item.target.startsWith("/")) {
    // affiliate: đích là đối tác, đúng một bước
    if (to.host === new URL(origin).host) errors.push(`${item.path}: affiliate phải trỏ thẳng đối tác, nhận ${to.href}`);
    return;
  }
  if (expectHost && to.host !== expectHost) {
    errors.push(`${item.path}: đích ${to.href} không thuộc ${expectHost}`);
    return;
  }
  // đích nội bộ phải trả 200 ngay (tối đa 1 bước); --no-follow bỏ bước này (vd. kiểm domain cũ khi blog chưa lên)
  if (argv.includes("--no-follow")) return;
  res = await get(to.href);
  if (res.status !== 200) errors.push(`${item.path} → ${to.pathname}: mong 200, nhận ${res.status} (thêm bước)`);
}

const queue = [...inventory];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (queue.length) {
      const item = queue.shift();
      try {
        await check(item);
      } catch (e) {
        errors.push(`${item.path}: ${e.message}`);
      }
    }
  }),
);
console.log(`check-live ${origin}: ${inventory.length} URL, ${errors.length} lỗi`);
for (const e of errors.slice(0, 50)) console.error("  - " + e);
process.exit(errors.length ? 1 : 0);
