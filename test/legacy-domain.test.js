import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "../legacy-domain/lib/resolve.js";
import { parseLegacy } from "../src/_data/legacyRedirects.js";

const legacy = parseLegacy();
const BLOG = "https://blog.ngoclb.com";
const WORK = "https://work.ngoclb.com";
const ABOUT = "https://about.ngoclb.com";
// Đích tuyệt đối như legacy-domain/generate-rules.mjs sinh từ _site/blog/_redirects.
const aliases = [
  { from: "/contact", to: `${ABOUT}/` },
  { from: "/about", to: `${ABOUT}/` },
  { from: "/portfolio", to: `${WORK}/` },
  { from: "/project/auto-rater", to: `${WORK}/auto-rater/` },
  { from: "/technologies/wordpress", to: `${WORK}/technologies/wordpress/` },
  { from: "/post", to: `${BLOG}/` },
  { from: "/page/1", to: `${BLOG}/` },
  { from: "/:section/index.xml", to: `${BLOG}/index.xml` },
  { from: "/:tax/:term/index.xml", to: `${BLOG}/index.xml` },
];
const appRepos = ["ionic-pos-app", "releases-catalog", "simple-layout-app-release-packages", "website-templates"];
const r = (u, host) => resolve(u, { legacy, aliases, appRepos }, host);

test("affiliate → 302 thẳng đối tác", () => {
  assert.deepEqual(r("/vultr-vps"), { status: 302, location: "https://www.vultr.com/?ref=6922713-3B" });
});

test("splat thay :splat, query gốc nối thêm bằng &", () => {
  assert.deepEqual(r("/namesilo/domain/search?x=1"), {
    status: 302,
    location: "https://www.namesilo.com/domain/search?rid=fbba864gf&x=1",
  });
});

test("envato/* giữ nguyên đường dẫn đối tác", () => {
  assert.deepEqual(r("/envato/codecanyon.net/item/1"), {
    status: 302,
    location: "https://1.envato.market/c/5012974/275988/4415?u=https://codecanyon.net/item/1",
  });
});

test("URL bài giữ path + query → 301 blog", () => {
  assert.deepEqual(r("/2022/07/fish-shell-abbr/?a=1"), { status: 301, location: `${BLOG}/2022/07/fish-shell-abbr/?a=1` });
});

test("trang chủ ngoclb.com: phục vụ hub (ngoại lệ nguyên tắc I, spec 004), không còn 301 blog", () => {
  assert.deepEqual(r("/"), { serve: "/" });
});

test("alias đi thẳng đích cuối trên work/about (1 bước)", () => {
  assert.deepEqual(r("/contact/"), { status: 301, location: `${ABOUT}/` });
  assert.deepEqual(r("/contact"), { status: 301, location: `${ABOUT}/` });
  assert.deepEqual(r("/project/auto-rater/"), { status: 301, location: `${WORK}/auto-rater/` });
  assert.deepEqual(r("/technologies/wordpress/"), { status: 301, location: `${WORK}/technologies/wordpress/` });
  assert.deepEqual(r("/portfolio/?tech=php"), { status: 301, location: `${WORK}/?tech=php` });
});

test("host luongbaongoc.com: về about, CV cũ, repo app → apps.ngoclb.com", () => {
  for (const host of ["luongbaongoc.com", "www.luongbaongoc.com"]) {
    assert.deepEqual(r("/", host), { status: 301, location: `${ABOUT}/` });
    assert.deepEqual(r("/bat-ky/gi?x=1", host), { status: 301, location: `${ABOUT}/?x=1` });
    assert.deepEqual(r("/CV_NgocLB_202104.pdf", host), { status: 301, location: `${ABOUT}/cv.pdf` });
    assert.deepEqual(r("/ionic-pos-app/docs/?a=1", host), { status: 301, location: "https://apps.ngoclb.com/ionic-pos-app/docs/?a=1" });
    assert.deepEqual(r("/ionic-pos-app", host), { status: 301, location: "https://apps.ngoclb.com/ionic-pos-app/" });
    assert.deepEqual(r("/website-templates/x.html", host), { status: 301, location: "https://apps.ngoclb.com/website-templates/x.html" });
    assert.deepEqual(r("/ionic-pos-app-khac/", host), { status: 301, location: `${ABOUT}/` }); // chỉ khớp nguyên tên repo
  }
  assert.deepEqual(r("https://luongbaongoc.com/releases-catalog/"), { status: 301, location: "https://apps.ngoclb.com/releases-catalog/" });
});

test("không đích nào là URL blog đã chuyển (/project/, /about/, /portfolio/, /technologies/)", () => {
  const moved = /^https:\/\/blog\.ngoclb\.com\/(project|projects|about|contact|portfolio|technologies)(\/|$)/;
  for (const path of ["/contact", "/about", "/portfolio", "/project/auto-rater", "/technologies/wordpress"]) {
    assert.doesNotMatch(r(path).location, moved);
  }
  for (const host of ["luongbaongoc.com", "www.luongbaongoc.com"]) for (const path of ["/", "/x", "/ionic-pos-app"]) assert.doesNotMatch(r(path, host).location, moved);
});

test("rule legacy nội bộ → 301 blog", () => {
  assert.deepEqual(r("/sitemap_index.xml"), { status: 301, location: `${BLOG}/sitemap.xml` });
});

test("path không đuôi file, không `/` cuối ⇒ thêm `/` (1 bước)", () => {
  assert.deepEqual(r("/2016/11/flexbox-cheat-sheet"), { status: 301, location: `${BLOG}/2016/11/flexbox-cheat-sheet/` });
  assert.deepEqual(r("/2016/11/flexbox-cheat-sheet?a=1"), { status: 301, location: `${BLOG}/2016/11/flexbox-cheat-sheet/?a=1` });
});

test("file có đuôi giữ nguyên", () => {
  assert.deepEqual(r("/ads.txt"), { status: 301, location: `${BLOG}/ads.txt` });
});

test("feed placeholder ⇒ 301 thẳng /index.xml", () => {
  assert.deepEqual(r("/tags/css/index.xml"), { status: 301, location: `${BLOG}/index.xml` });
  assert.deepEqual(r("/posts/index.xml"), { status: 301, location: `${BLOG}/index.xml` });
});

test("/page/1 ⇒ /", () => {
  assert.deepEqual(r("/page/1"), { status: 301, location: `${BLOG}/` });
});

// ---- Hub (spec 004): ngoclb.com/ + robots + sitemap phục vụ file hub, mọi thứ khác giữ nguyên ----
const HUB_FILES = [
  ["/", "/"],
  ["/?utm_source=x", "/"],
  ["/index.html", "/"],
  ["/robots.txt", "/robots.txt"],
  ["/sitemap.xml", "/sitemap.xml"],
];

test("hub: host ngoclb / www / pages.dev / localhost ⇒ { serve }", () => {
  for (const host of ["ngoclb.com", "www.ngoclb.com", "ngoclb-legacy.pages.dev", "localhost"]) {
    for (const [url, serve] of HUB_FILES) assert.deepEqual(r(url, host), { serve }, `${host}${url}`);
  }
});

test("hub: luongbaongoc.com không đổi — 301 về about cho cả 4 path hub", () => {
  for (const host of ["luongbaongoc.com", "www.luongbaongoc.com"]) {
    for (const [url] of HUB_FILES) {
      const res = r(url, host);
      assert.equal(res.status, 301, `${host}${url}`);
      assert.equal(res.location, `${ABOUT}/${url.includes("?") ? "?utm_source=x" : ""}`.replace("//?", "/?"), `${host}${url}`);
      assert.equal(res.serve, undefined);
    }
  }
});

test("hub: path khác của ngoclb.com giữ kết quả cũ", () => {
  assert.deepEqual(r("/favicon.ico", "ngoclb.com"), { status: 301, location: `${BLOG}/favicon.ico` });
  assert.deepEqual(r("/index.xml", "ngoclb.com"), { status: 301, location: `${BLOG}/index.xml` });
  assert.deepEqual(r("/sitemap_index.xml", "ngoclb.com"), r("/sitemap_index.xml"));
  assert.deepEqual(r("/404.html", "ngoclb.com"), { status: 301, location: `${BLOG}/404.html` });
  assert.deepEqual(r("/2020/10/tracking-redirects-with-curl", "ngoclb.com"), {
    status: 301,
    location: `${BLOG}/2020/10/tracking-redirects-with-curl/`,
  });
  assert.deepEqual(r("/vultr-vps", "ngoclb.com"), { status: 302, location: "https://www.vultr.com/?ref=6922713-3B" });
});
