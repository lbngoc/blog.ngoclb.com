import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { groupByYear, techFilterTerms } from "../lib/collections/portfolio.js";
import { validateData, validateFile, RESERVED_WORK_SLUGS } from "../lib/validate-front-matter.js";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const proj = (slug, date) => ({ url: `/${slug}/`, date: new Date(date), data: { title: slug } });

describe("groupByYear", () => {
  const items = [proj("a", "2014-03-01"), proj("b", "2016-06-13"), proj("c", "2016-01-02"), proj("d", "2020-05-05"), proj("e", "2016-12-31T12:00:00Z")];
  const groups = groupByYear(items);

  test("năm giảm dần, không có nhóm rỗng", () => {
    assert.deepEqual(groups.map((g) => g.year), [2020, 2016, 2014]);
    assert.ok(groups.every((g) => g.items.length > 0));
  });

  test("trong mỗi năm sắp ngày giảm dần", () => {
    assert.deepEqual(groups.find((g) => g.year === 2016).items.map((i) => i.data.title), ["e", "b", "c"]);
  });

  test("danh sách rỗng ⇒ mảng rỗng", () => {
    assert.deepEqual(groupByYear([]), []);
  });
});

describe("techFilterTerms", () => {
  const term = (name, slug, urls) => ({ name, slug, url: `/technologies/${slug}/`, items: urls.map((url) => ({ url })) });
  const P = (n) => Array.from({ length: n }, (_, i) => `/p${i}/`);
  const terms = [
    term("Blogger", "blogger", P(2)),
    term("angular", "angular", P(2)),
    term("PHP", "php", P(5)),
    term("Empty", "empty", []),
    term("Mixed", "mixed", ["/a/"]),
  ];
  const out = techFilterTerms(terms);

  test("count = số project; term rỗng bị loại", () => {
    assert.ok(!out.some((t) => t.slug === "empty"));
    assert.equal(out.find((t) => t.slug === "mixed").count, 1);
    assert.equal(out.find((t) => t.slug === "php").count, 5);
  });
  test("sắp count giảm dần, bằng nhau theo tên A–Z không phân biệt hoa/thường", () => {
    assert.deepEqual(out.map((t) => t.slug), ["php", "angular", "blogger", "mixed"]);
  });
  test("rank = index 0-based; trả đủ name/slug/url", () => {
    assert.deepEqual(out.map((t) => t.rank), [0, 1, 2, 3]);
    assert.deepEqual(Object.keys(out[0]).sort(), ["count", "name", "rank", "slug", "url"]);
  });
  test("đầu vào rỗng ⇒ mảng rỗng", () => assert.deepEqual(techFilterTerms([]), []));
});

describe("groupByYear().techs", () => {
  const p = (date, technologies) => ({ url: "/x/", date: new Date(date), data: { technologies } });
  const g = groupByYear([p("2016-01-01", ["PHP", "Word Press"]), p("2016-02-01", ["php", "MySQL"]), p("2018-01-01", undefined), p("2019-01-01", [])]);
  test("slug không trùng, cách bằng khoảng trắng", () => {
    assert.deepEqual(g.find((x) => x.year === 2016).techs.split(" ").sort(), ["mysql", "php", "word-press"]);
  });
  test("năm không có công nghệ ⇒ chuỗi rỗng", () => {
    assert.equal(g.find((x) => x.year === 2018).techs, "");
    assert.equal(g.find((x) => x.year === 2019).techs, "");
  });
});

describe("slug dành riêng của work (FR-010)", () => {
  const withSite = (site, fn) => {
    const old = process.env.SITE;
    process.env.SITE = site;
    try {
      return fn();
    } finally {
      process.env.SITE = old;
    }
  };
  const dir = mkdtempSync(join(tmpdir(), "reserved-"));
  const file = (slug) => {
    const f = join(dir, `${slug}.md`);
    writeFileSync(f, `---\ntitle: T\ndate: 2020-01-01T00:00:00+07:00\nslug: ${slug}\n---\n`);
    return f;
  };
  test("work: slug trùng đường dẫn dành riêng ⇒ lỗi nêu file + slug", () => {
    for (const slug of RESERVED_WORK_SLUGS) {
      assert.throws(() => withSite("work", () => validateFile(file(slug), "project")), (e) => e.message.includes(slug) && e.message.includes(".md"));
    }
  });
  test("work: slug thường hợp lệ; blog không kiểm", () => {
    assert.doesNotThrow(() => withSite("work", () => validateFile(file("auto-rater"), "project")));
    assert.doesNotThrow(() => withSite("blog", () => validateFile(file("technologies"), "project")));
  });
});

describe("validateData (project, trường mới)", () => {
  const base = { title: "X", date: "2016-06-13T15:50:22+07:00" };
  const check = (extra) => () => validateData({ ...base, ...extra }, "x.md", "project");

  test("chấp nhận khi các trường mới vắng mặt", () => assert.doesNotThrow(check({})));
  test("chấp nhận bộ trường hợp lệ", () =>
    assert.doesNotThrow(check({ summary: "s", type: "Web app", role: "r", client: "c", industry: "i", status: "live", highlights: ["a", "b"] })));
  test("status ngoài enum ⇒ lỗi", () => assert.throws(check({ status: "dead" }), /status/));
  test("highlights không phải mảng chuỗi ⇒ lỗi", () => {
    assert.throws(check({ highlights: "a" }), /highlights/);
    assert.throws(check({ highlights: [{ a: 1 }] }), /highlights/);
  });
  test("type không phải chuỗi ⇒ lỗi", () => assert.throws(check({ type: 5 }), /type/));
});

test("carousel: vùng cuộn (track) focus được bằng bàn phím (axe scrollable-region-focusable)", () => {
  const tpl = readFileSync("src/_includes/partials/carousel.njk", "utf8");
  assert.match(tpl, /<div x-ref="track" tabindex="0" aria-label="[^"]+"/);
  assert.doesNotMatch(tpl, /x-data="carousel"[^>]*tabindex/);
});

test("project-feed-card: n > 4 ảnh có link 'View N screenshots'", () => {
  const tpl = readFileSync("src/_includes/partials/project-feed-card.njk", "utf8");
  assert.match(tpl, /\{%-?\s*if n > 4\s*%\}\s*<a href="\{\{ project\.url \}\}" data-project-open data-index="0" aria-label="View \{\{ n \}\} screenshots of \{\{ project\.data\.title \}\}"/);
  assert.match(tpl, /View \{\{ n \}\} screenshots\s*<\/a>/);
});

describe("portfolio.njk — markup bộ lọc (US1)", () => {
  const tpl = readFileSync("src/sites/work/index.njk", "utf8");
  test("aside chứa nav Years rồi nav Filter by technology", () => {
    const aside = /<aside[\s\S]*?<\/aside>/.exec(tpl)?.[0] ?? "";
    assert.ok(aside, "thiếu <aside");
    const y = aside.indexOf('aria-label="Years"');
    const f = aside.indexOf('aria-label="Filter by technology"');
    assert.ok(y >= 0 && f > y);
  });
  test("chip dùng techFilterTerms, không còn nút All", () => {
    assert.match(tpl, /\|\s*techFilterTerms/);
    assert.doesNotMatch(tpl, /active = 'all'/);
  });
  test("link '+N more' → /technologies/ với aria-expanded + aria-controls", () => {
    assert.match(tpl, /<a href="\/technologies\/"[^>]*aria-controls="tech-list"[^>]*aria-expanded="false"|<a href="\/technologies\/"[^>]*aria-expanded="false"[^>]*aria-controls="tech-list"/);
    assert.match(tpl, /id="tech-list"/);
  });
  test("'+N more' nhận cả phím Space (là thẻ <a>)", () => assert.match(tpl, /x-on:keydown\.space="toggleMore\(\$event\)"/));
});

describe("giscus trên trang project (FR-009, T074)", () => {
  const inv = JSON.parse(readFileSync("legacy/url-inventory.json", "utf8"));
  const terms = inv.map((i) => i.path).filter((p) => /^\/project\/[^/]+\/$/.test(p));

  test("data-term của mỗi trang project trên work = /project/<slug>/ của inventory", (t) => {
    let checked = 0;
    for (const term of terms) {
      const slug = term.split("/")[2];
      let html;
      try { html = readFileSync(`_site/work/${slug}/index.html`, "utf8"); } catch { continue; } // alias không có trang riêng
      checked++;
      assert.ok(html.includes(`data-term="${term}"`), `${slug}: data-term phải là ${term}`);
      assert.ok(html.includes('data-origins="https://work.ngoclb.com"'), `${slug}: data-origins`);
    }
    if (!checked) t.skip("chưa build work (_site/work)");
  });
});
