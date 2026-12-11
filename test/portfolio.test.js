import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { groupByYear } from "../lib/collections/portfolio.js";
import { validateData } from "../lib/validate-front-matter.js";

const proj = (slug, date) => ({ url: `/project/${slug}/`, date: new Date(date), data: { title: slug } });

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
