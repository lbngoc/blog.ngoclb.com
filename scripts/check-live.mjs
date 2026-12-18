#!/usr/bin/env node
// Kiểm URL mẫu trên host thật (hoặc preview cục bộ), không theo redirect (đúng 1 bước).
//   node scripts/check-live.mjs --site blog|work|about|legacy|luongbaongoc --origin <url>
// Tương thích cũ: không --site + --expect-host ⇒ chế độ legacy; không --site ⇒ blog.
import { readFileSync } from "node:fs";
import { buildMoves, movesInput } from "../lib/sites/moves.js";
import { loadProjectItems } from "../lib/sites/project-items.js";
import { SITES } from "../src/_data/sites.js";

const argv = process.argv.slice(2);
const opt = (name) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const origin = (opt("origin") ?? "").replace(/\/$/, "");
const site = opt("site") ?? (opt("expect-host") ? "legacy" : "blog");
if (!origin || !["blog", "work", "about", "legacy", "luongbaongoc"].includes(site)) {
  console.error("Usage: check-live.mjs --site blog|work|about|legacy|luongbaongoc --origin <url>");
  process.exit(1);
}

const projects = loadProjectItems();
const moves = buildMoves(movesInput(projects));
const moveFor = (path) => moves.find((m) => m.from === path.split(/[?#]/)[0].replace(/\/?$/, "/"));
const inventory = () => JSON.parse(readFileSync("legacy/url-inventory.json", "utf8"));
const errors = [];
const get = (url) => fetch(url, { redirect: "manual" });
const same = (a, b) => a.replace(/\/$/, "") === b.replace(/\/$/, "");

async function expect(path, { status = 200, to, type, base = origin }) {
  const url = base + path;
  const res = await get(url);
  if (res.status !== status) return errors.push(`${path}: mong ${status}, nhận ${res.status}`);
  if (to !== undefined) {
    const loc = res.headers.get("location");
    if (!loc) return errors.push(`${path}: ${status} nhưng thiếu Location`);
    const got = new URL(loc, url).href;
    if (!same(got, to) && got !== to) errors.push(`${path}: đích ${got}, mong ${to}`);
  }
  if (type && !(res.headers.get("content-type") ?? "").includes(type)) errors.push(`${path}: content-type ${res.headers.get("content-type")}, mong ${type}`);
}

async function runAll(tasks) {
  const queue = [...tasks];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (queue.length) {
        const t = queue.shift();
        try {
          await t.run();
        } catch (e) {
          errors.push(`${t.label}: ${e.message}`);
        }
      }
    }),
  );
}
const task = (label, run) => ({ label, run });

const tasks = [];
if (site === "blog") {
  for (const item of inventory()) {
    const move = moveFor(item.path);
    if (move) tasks.push(task(item.path, () => expect(item.path, { status: 301, to: move.to })));
    else if (item.expect === 200) tasks.push(task(item.path, () => expect(item.path, { status: 200 })));
    else if (item.kind === "legacy-redirect" && !item.target.startsWith("/")) tasks.push(task(item.path, () => expect(item.path, { status: item.expect })));
    else tasks.push(task(item.path, () => expect(item.path, { status: item.expect })));
  }
  tasks.push(task("/portfolio/?tech=php", () => expect("/portfolio/?tech=php", { status: 301, to: `${SITES.work.origin}/?tech=php` })));
} else if (site === "work") {
  tasks.push(task("/", () => expect("/", {})), task("/technologies/", () => expect("/technologies/", {})));
  for (const p of projects) tasks.push(task(p.slugPath, () => expect(p.slugPath, {})));
} else if (site === "about") {
  tasks.push(task("/", () => expect("/", {})), task("/cv.pdf", () => expect("/cv.pdf", { type: "application/pdf" })));
} else if (site === "legacy") {
  const hosts = Object.values(SITES).map((s) => new URL(s.origin).host);
  // `/` của inventory là ngoại lệ hub (spec 004, routing-contract §5): 200 trang hub, không redirect.
  const hubHome = async () => {
    const res = await get(origin + "/");
    if (res.status !== 200) return errors.push(`/: hub phải 200, nhận ${res.status}`);
    if (res.headers.get("location")) errors.push("/: hub không được có Location");
    if (!(res.headers.get("content-type") ?? "").includes("text/html")) errors.push(`/: content-type ${res.headers.get("content-type")}, mong text/html`);
    const body = await res.text();
    for (const k of ["blog", "work", "about"]) {
      if (!body.includes(`href="${SITES[k].origin}/"`)) errors.push(`/: hub thiếu link tới ${SITES[k].origin}/`);
    }
  };
  const textAsset = (path, needle) => async () => {
    const res = await get(origin + path);
    if (res.status !== 200) return errors.push(`${path}: mong 200, nhận ${res.status}`);
    if (!(await res.text()).includes(needle)) errors.push(`${path}: thiếu "${needle}"`);
  };
  tasks.push(
    task("/robots.txt", textAsset("/robots.txt", "Sitemap: https://ngoclb.com/sitemap.xml")),
    task("/sitemap.xml", textAsset("/sitemap.xml", "<loc>https://ngoclb.com/</loc>")),
  );
  for (const item of inventory()) {
    if (item.path === "/") {
      tasks.push(task("/", hubHome));
      continue;
    }
    tasks.push(
      task(item.path, async () => {
        const res = await get(origin + item.path);
        const loc = res.headers.get("location");
        if (item.kind === "legacy-redirect" && !item.target.startsWith("/")) {
          if (res.status !== item.expect || !loc || new URL(loc, origin).host === new URL(origin).host) errors.push(`${item.path}: affiliate phải ${item.expect} thẳng đối tác (nhận ${res.status} ${loc})`);
          return;
        }
        if (res.status !== 301 || !loc) return errors.push(`${item.path}: mong 301, nhận ${res.status}`);
        const to = new URL(loc, origin);
        if (!hosts.includes(to.host)) return errors.push(`${item.path}: đích ${to.href} ngoài 3 site`);
        const move = moveFor(item.path);
        if (move) {
          if (!same(to.href.split("?")[0], move.to)) errors.push(`${item.path}: đích ${to.href}, mong ${move.to}`);
        } else if (item.expect === 200 && to.host !== new URL(SITES.blog.origin).host) errors.push(`${item.path}: bài/trang phải về blog, nhận ${to.href}`);
      }),
    );
  }
} else {
  const about = SITES.about.origin;
  const cases = [
    ["/", `${about}/`],
    ["/bat-ky-duong-dan", `${about}/`],
    ["/robots.txt", `${about}/`],
    ["/CV_NgocLB_202104.pdf", `${about}/cv.pdf`],
    ["/ionic-pos-app", "https://apps.ngoclb.com/ionic-pos-app/"],
    ["/ionic-pos-app/docs/", "https://apps.ngoclb.com/ionic-pos-app/docs/"],
  ];
  for (const [path, to] of cases) tasks.push(task(path, () => expect(path, { status: 301, to })));
  tasks.push(task("apps.ngoclb.com/ionic-pos-app/", () => expect("/ionic-pos-app/", { base: "https://apps.ngoclb.com" })));
}

await runAll(tasks);
console.log(`check-live [${site}] ${origin}: ${tasks.length} URL, ${errors.length} lỗi`);
for (const e of errors.slice(0, 50)) console.error("  - " + e);
process.exit(errors.length ? 1 : 0);
