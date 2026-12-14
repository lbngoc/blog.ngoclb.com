import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRedirects } from "../lib/redirects.js";
import { buildMoves, movesInput } from "../lib/sites/moves.js";

const legacy = [
  { from: "/sitemap_index.xml", to: "/sitemap.xml", status: 301, external: false, raw: "/sitemap_index.xml /sitemap.xml 301" },
  { from: "/vultr-vps", to: "https://www.vultr.com/?ref=1", status: 302, external: true, raw: "/vultr-vps https://www.vultr.com/?ref=1" },
];
const pages = new Set(["/", "/about/", "/portfolio/", "/sitemap.xml", "/index.xml", "/2016/11/x/"]);
const base = () => ({
  legacy,
  pages,
  aliases: [{ from: "/contact/", to: "/about/" }, { from: "/2016/11/old", to: "/2016/11/x/" }],
  sections: [{ from: "/post/", to: "/" }, { from: "/projects/", to: "/portfolio/" }],
  feeds: [{ from: "/:section/index.xml", to: "/index.xml" }],
});

test("thứ tự 4 nhóm: legacy → alias → section → feed", () => {
  const { lines } = buildRedirects(base());
  const idx = (s) => lines.findIndex((l) => l.startsWith(s));
  assert.ok(idx("/sitemap_index.xml") < idx("/contact/"));
  assert.ok(idx("/contact/") < idx("/post/"));
  assert.ok(idx("/post/") < idx("/:section/index.xml"));
});

test("alias sinh cả biến thể có và không có / cuối", () => {
  const { lines } = buildRedirects(base());
  assert.ok(lines.includes("/contact /about/ 301"));
  assert.ok(lines.includes("/contact/ /about/ 301"));
  assert.ok(lines.includes("/2016/11/old /2016/11/x/ 301"));
});

test("legacy in nguyên văn", () => {
  const { lines } = buildRedirects(base());
  assert.ok(lines.includes("/vultr-vps https://www.vultr.com/?ref=1"));
});

test("from trùng ⇒ throw", () => {
  const b = base();
  b.aliases.push({ from: "/contact/", to: "/about/" });
  assert.throws(() => buildRedirects(b), /duplicate|trùng/i);
});

test("đích nội bộ không tồn tại ⇒ throw", () => {
  const b = base();
  b.aliases.push({ from: "/zzz/", to: "/not-a-page/" });
  assert.throws(() => buildRedirects(b), /not-a-page/);
});

test("from trùng một trang 200 ⇒ throw", () => {
  const b = base();
  b.aliases.push({ from: "/about/", to: "/portfolio/" });
  assert.throws(() => buildRedirects(b), /\/about\//);
});

test("alias trỏ vào from của rule legacy thì đi thẳng tới đích cuối (không chain)", () => {
  const b = base();
  b.legacy = [...legacy, { from: "/categories/devtools", to: "/tags/devtools", status: 301, external: false, raw: "/categories/devtools /tags/devtools 301" }];
  b.pages = new Set([...pages, "/tags/devtools/"]);
  b.aliases.push({ from: "/categories/developer-tools/", to: "/categories/devtools/" });
  const { lines } = buildRedirects(b);
  assert.ok(lines.includes("/categories/developer-tools/ /tags/devtools/ 301"));
});

test("đếm static/dynamic và giới hạn", () => {
  const { stats } = buildRedirects(base());
  assert.equal(stats.dynamic, 1);
  assert.ok(stats.static >= 7);
  const b = base();
  for (let i = 0; i < 2000; i++) b.aliases.push({ from: `/a${i}/`, to: "/about/" });
  assert.throws(() => buildRedirects(b), /2000|static/i);
  const c = base();
  for (let i = 0; i < 100; i++) c.feeds.push({ from: `/:a${i}/x.xml`, to: "/index.xml" });
  assert.throws(() => buildRedirects(c), /100|dynamic/i);
});

test("section có cả biến thể không `/` cuối", () => {
  const { lines } = buildRedirects(base());
  assert.ok(lines.includes("/post / 301"));
  assert.ok(lines.includes("/projects /portfolio/ 301"));
});

test("moves: 301 tới đích tuyệt đối, có biến thể có/không /, đứng sau legacy và trước alias", () => {
  const b = base();
  b.moves = [{ from: "/project/auto-rater/", to: "https://work.ngoclb.com/auto-rater/", kind: "project" }];
  const { lines } = buildRedirects(b);
  assert.ok(lines.includes("/project/auto-rater/ https://work.ngoclb.com/auto-rater/ 301"));
  assert.ok(lines.includes("/project/auto-rater https://work.ngoclb.com/auto-rater/ 301"));
  const idx = (s) => lines.findIndex((l) => l.startsWith(s));
  assert.ok(idx("/sitemap_index.xml") < idx("/project/auto-rater/"));
  assert.ok(idx("/project/auto-rater/") < idx("/contact/"));
});

test("moves thắng alias trùng from; đích tương đối ⇒ throw; from trùng trang 200 ⇒ throw", () => {
  const b = base();
  b.moves = [{ from: "/contact/", to: "https://about.ngoclb.com/", kind: "page" }];
  assert.ok(buildRedirects(b).lines.includes("/contact/ https://about.ngoclb.com/ 301"));
  b.moves = [{ from: "/x/", to: "/about/" }];
  assert.throws(() => buildRedirects(b), /tuyệt đối/);
  b.moves = [{ from: "/about/", to: "https://about.ngoclb.com/" }];
  assert.throws(() => buildRedirects(b), /\/about\//); // pages test set vẫn có /about/ như trang 200
});

test("buildMoves: project, alias tương đối, technologies, section", () => {
  const { projects, technologies } = {
    projects: [
      { legacyPath: "/project/auto-rater/", workUrl: "https://work.ngoclb.com/auto-rater/" },
      { legacyPath: "/project/tilray-ca/", workUrl: "https://work.ngoclb.com/tilray-ca/", aliases: ["tilray-ca-landing-page"] },
    ],
    technologies: ["php", "php", "wordpress"],
  };
  const moves = buildMoves({ projects, technologies });
  const to = (from) => moves.find((m) => m.from === from)?.to;
  assert.equal(to("/portfolio/"), "https://work.ngoclb.com/");
  assert.equal(to("/project/"), "https://work.ngoclb.com/");
  assert.equal(to("/projects/"), "https://work.ngoclb.com/");
  assert.equal(to("/project/auto-rater/"), "https://work.ngoclb.com/auto-rater/");
  assert.equal(to("/project/tilray-ca-landing-page/"), "https://work.ngoclb.com/tilray-ca/");
  assert.equal(to("/technologies/"), "https://work.ngoclb.com/technologies/");
  assert.equal(to("/about/"), "https://about.ngoclb.com/");
  assert.equal(to("/contact/"), "https://about.ngoclb.com/");
  assert.equal(to("/technologies/php/"), "https://work.ngoclb.com/technologies/php/");
  assert.equal(moves.filter((m) => m.from === "/technologies/php/").length, 1);
  // bất biến: from duy nhất, to không là from khác
  const froms = new Set(moves.map((m) => m.from));
  assert.equal(froms.size, moves.length);
  assert.ok(moves.every((m) => /^https:\/\//.test(m.to) && !froms.has(m.to)));
  assert.throws(() => buildMoves({ projects: [{ legacyPath: "/project/a/", workUrl: "https://work.ngoclb.com/a/" }, { legacyPath: "/project/a/", workUrl: "https://work.ngoclb.com/a/" }] }), /trùng/);
});

test("moves thật từ content: 25 project + 3 alias + technologies, không chain", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const { splitFrontMatter } = await import("../lib/front-matter.js");
  const { legacyProjectPath } = await import("../lib/url/permalink.js");
  const { SITES } = await import("../src/_data/sites.js");
  const files = readdirSync("content/projects").filter((f) => f.endsWith(".md"));
  const items = files.map((f) => {
    const { data } = splitFrontMatter(readFileSync(`content/projects/${f}`, "utf8"));
    const legacyPath = legacyProjectPath({ slug: data.slug, title: data.title });
    return { data: { ...data, legacyPath, workUrl: SITES.work.origin + legacyPath.replace("/project", "") } };
  });
  const moves = buildMoves(movesInput(items));
  assert.equal(moves.filter((m) => m.kind === "project").length, files.length);
  assert.equal(moves.filter((m) => m.kind === "project-alias").length, 3);
  const to = (from) => moves.find((m) => m.from === from)?.to;
  assert.equal(to("/project/wp-please-wait/"), "https://work.ngoclb.com/wp-pleasewait/");
  assert.equal(to("/project/tilray-ca-landing-page/"), "https://work.ngoclb.com/tilray-ca/");
  assert.equal(to("/project/tittles-for-parents-landing-page/"), "https://work.ngoclb.com/tittles-for-parents/");
});

test("rule động xuống cuối file (Cloudflare tính rule sau rule động đầu tiên là động)", () => {
  const b = base();
  b.legacy = [...legacy, { from: "/namesilo/*", to: "https://www.namesilo.com/:splat", status: 302, external: true, raw: "/namesilo/* https://www.namesilo.com/:splat" }];
  const { lines } = buildRedirects(b);
  const firstDyn = lines.findIndex((l) => /^\S*(\*|\/:[a-z])/i.test(l));
  assert.ok(firstDyn > 0);
  assert.ok(lines.slice(firstDyn).every((l) => /^\S*(\*|\/:[a-z])/i.test(l)), lines.join("\n"));
  assert.ok(lines.indexOf("/namesilo/* https://www.namesilo.com/:splat") < lines.indexOf("/:section/index.xml /index.xml 301"));
});

test("rule tĩnh khớp pattern rule động đứng trước ⇒ throw", () => {
  const b = base();
  b.legacy = [...legacy, { from: "/go/*", to: "https://x.test/:splat", status: 302, external: true, raw: "/go/* https://x.test/:splat" }];
  b.aliases = [...b.aliases, { from: "/go/abc", to: "/2016/11/x/" }];
  assert.throws(() => buildRedirects(b), /rule động \/go\/\*/);
});
