import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  sidebarCategories,
  seriesList,
  topTags,
  popularPosts,
  relatedPosts,
  seriesProgress,
  buildAliasMap,
} from "../lib/collections/sidebar.js";

const post = (slug, date, data = {}) => ({
  url: `/2024/01/${slug}/`,
  date: new Date(date),
  data: { title: slug, tags: [], categories: [], ...data },
});
const term = (name, items) => ({ name, slug: name.toLowerCase(), url: `/x/${name.toLowerCase()}/`, items });
const taxo = (key, terms) => [{ key, terms }];

describe("sidebarCategories", () => {
  test("sắp theo số bài giảm dần rồi theo tên", () => {
    const a = post("a", "2024-01-01");
    const cats = taxo("categories", [term("Zed", [a]), term("Beta", [a, a]), term("Alpha", [a, a]), term("Gamma", [a, a, a])]);
    assert.deepEqual(sidebarCategories(cats).map((t) => t.name), ["Gamma", "Alpha", "Beta", "Zed"]);
  });
  test("không có taxonomy ⇒ mảng rỗng", () => {
    assert.deepEqual(sidebarCategories([]), []);
  });
});

describe("seriesList", () => {
  test("chỉ giữ series có ≥ 2 bài; bài nháp không được đếm", () => {
    const a = post("a", "2024-01-01");
    const b = post("b", "2024-01-02");
    const draft = post("d", "2024-01-03", { draft: true });
    const list = seriesList(taxo("series", [term("One", [a]), term("Two", [a, b]), term("Three", [a, draft])]));
    assert.deepEqual(list.map((x) => [x.term.name, x.count]), [["Two", 2]]);
  });
});

describe("topTags", () => {
  test("lấy tag ≥ min, giảm dần, cắt max", () => {
    const p = post("a", "2024-01-01");
    const tags = taxo("tags", [
      term("a", [p, p]),
      term("b", [p, p, p]),
      term("c", [p, p, p, p]),
      ...Array.from({ length: 12 }, (_, i) => term(`t${String(i).padStart(2, "0")}`, [p, p, p])),
    ]);
    const out = topTags(tags, { min: 3, max: 10 });
    assert.equal(out.length, 10);
    assert.equal(out[0].name, "c");
    assert.ok(out.every((t) => t.items.length >= 3));
  });
});

describe("popularPosts", () => {
  const p1 = post("p1", "2024-01-01");
  const p2 = post("p2", "2024-02-01");
  const p3 = post("p3", "2024-03-01");
  const pinOld = post("pin-old", "2023-01-01", { featured: true });
  const pinNew = post("pin-new", "2023-06-01", { featured: true });
  const posts = [p3, p2, p1, pinNew, pinOld];
  const snap = (items) => ({ source: "ga4", items });

  test("bài ghim đứng đầu (mới nhất trước) rồi theo views", () => {
    const out = popularPosts(posts, snap([{ path: p1.url, views: 50 }, { path: p2.url, views: 90 }]), new Map(), { max: 5 });
    assert.deepEqual(out.map((p) => p.url), [pinNew.url, pinOld.url, p2.url, p1.url]);
  });
  test("alias gộp về đúng bài và cộng views", () => {
    const aliases = new Map([["/old/p1/", p1.url]]);
    const out = popularPosts(
      posts,
      snap([{ path: p2.url, views: 60 }, { path: "/old/p1/", views: 40 }, { path: p1.url, views: 30 }]),
      aliases,
      { max: 5 },
    );
    const rest = out.filter((p) => !p.data.featured);
    assert.deepEqual(rest.map((p) => p.url), [p1.url, p2.url]); // p1 = 70 > p2 = 60
  });
  test("path không phải bài bị bỏ, kết quả không trùng, tôn trọng max", () => {
    const out = popularPosts(posts, snap([{ path: "/about/", views: 999 }, { path: p1.url, views: 5 }, { path: p1.url, views: 5 }]), new Map(), { max: 3 });
    assert.deepEqual(out.map((p) => p.url), [pinNew.url, pinOld.url, p1.url]);
    assert.equal(new Set(out.map((p) => p.url)).size, out.length);
  });
  test("snapshot null, {} hoặc items không phải mảng ⇒ chỉ còn bài ghim", () => {
    for (const s of [null, undefined, {}, { items: "x" }, { items: null }]) {
      assert.deepEqual(popularPosts(posts, s, new Map(), { max: 5 }).map((p) => p.url), [pinNew.url, pinOld.url]);
    }
  });
});

describe("relatedPosts", () => {
  const cur = post("cur", "2024-05-01", { tags: ["a", "b"], categories: ["c1"], series: ["S"] });
  const strong = post("strong", "2024-01-01", { tags: ["a", "b"], categories: ["c1"] }); // 3+3+1
  const mid = post("mid", "2024-02-01", { tags: ["a"] }); // 3
  const midNewer = post("mid-newer", "2024-03-01", { tags: ["b"] }); // 3, mới hơn
  const weak = post("weak", "2024-04-01", { categories: ["c1"] }); // 1
  const sameSeries = post("same-series", "2024-04-15", { tags: ["a", "b"], series: ["S"] });
  const unrelated = post("unrelated", "2023-01-01");
  const posts = [cur, sameSeries, weak, midNewer, mid, strong, unrelated];

  test("điểm 3×tag + 1×category, hoà thì mới hơn trước, loại bài hiện tại và cùng series", () => {
    const out = relatedPosts(posts, cur, { max: 3 });
    assert.deepEqual(out.map((p) => p.url), [strong.url, midNewer.url, mid.url]);
  });
  test("bù bài mới nhất cho đủ 3", () => {
    const lonely = post("lonely", "2024-06-01", { tags: ["zzz"] });
    const out = relatedPosts([lonely, weak, unrelated, mid], lonely, { max: 3 });
    assert.equal(out.length, 3);
    assert.ok(!out.some((p) => p.url === lonely.url));
    assert.deepEqual(out.map((p) => p.url), [weak.url, mid.url, unrelated.url]);
  });
});

describe("seriesProgress", () => {
  const s1 = post("s1", "2024-01-01", { series: ["Intro"] });
  const s2 = post("s2", "2024-01-02", { series: ["Intro"] });
  const s3 = post("s3", "2024-01-03", { series: ["Intro"] });
  const solo = post("solo", "2024-01-04", { series: ["Solo"] });
  const plain = post("plain", "2024-01-05");
  const posts = [plain, solo, s3, s2, s1];

  test("null khi series < 2 bài hoặc không có series", () => {
    assert.equal(seriesProgress(posts, solo), null);
    assert.equal(seriesProgress(posts, plain), null);
  });
  test("trả về vị trí (từ 1), tổng, prev/next", () => {
    const r = seriesProgress(posts, s2);
    assert.equal(r.name, "Intro");
    assert.equal(r.index, 2);
    assert.equal(r.total, 3);
    assert.equal(r.prev.url, s1.url);
    assert.equal(r.next.url, s3.url);
    assert.equal(seriesProgress(posts, s1).prev, null);
    assert.equal(seriesProgress(posts, s3).next, null);
  });
});

describe("buildAliasMap", () => {
  test("gộp alias front matter + rule legacy nội bộ, bỏ rule ra ngoài", () => {
    const p = post("p", "2024-01-01", { aliases: ["/old-slug/"] });
    const map = buildAliasMap({ posts: [p], projects: [], pages: [], taxonomies: [] });
    assert.equal(map.get("/old-slug/"), p.url);
    assert.equal(map.get("/categories/devtools/"), "/tags/devtools/"); // legacy nội bộ
    assert.ok(![...map.keys()].some((k) => k.startsWith("/vultr-vps"))); // affiliate bên ngoài
  });
});

describe("recent-work widget (US4)", async () => {
  const { readFileSync } = await import("node:fs");
  const tpl = readFileSync("src/_includes/partials/sidebar/recent-work.njk", "utf8");
  test("3 project, link tuyệt đối sang work, không target, có chữ cho trình đọc màn hình", () => {
    assert.match(tpl, /collections\.projects \| head\(3\)/);
    assert.match(tpl, /data-widget="recent-work"/);
    assert.match(tpl, /href="\{\{ project\.data\.workUrl \}\}"/);
    assert.match(tpl, /href="\{\{ site\.sites\.work\.origin \}\}\/"/);
    assert.doesNotMatch(tpl, /target=/);
    assert.match(tpl, /\(opens work\.ngoclb\.com\)/);
    assert.match(tpl, /<img[^>]*alt=""/);
  });
  test("chỉ layout listing dùng widget (trang bài không)", () => {
    assert.match(readFileSync("src/_includes/layouts/listing.njk", "utf8"), /recent-work\.njk/);
    for (const f of ["post.njk", "page.njk", "project.njk"]) assert.doesNotMatch(readFileSync(`src/_includes/layouts/${f}`, "utf8"), /recent-work/);
  });
});
