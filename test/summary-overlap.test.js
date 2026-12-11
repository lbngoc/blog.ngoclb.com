import { test, describe, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { summaryOverlap, findSummaryOverlaps, formatSummaryWarnings } from "../lib/summary-overlap.js";
import { splitFrontMatter } from "../lib/front-matter.js";

describe("summaryOverlap — trùng", () => {
  const S = "A new modern theme for Itviec's blog.";
  test("giống hệt", () => assert.equal(summaryOverlap(S, S).match, true));
  test("khác hoa/thường + dấu câu", () => assert.equal(summaryOverlap("hello, world!", "HELLO world").match, true));
  test("có/không mạo từ đầu", () => {
    const r = summaryOverlap(S, "New modern theme for Itviec's blog");
    assert.equal(r.match, true);
    assert.ok(r.score >= 0 && r.score <= 1);
    assert.equal(typeof r.lead, "string");
  });
  test("body có markdown/HTML quanh câu trùng", () => {
    assert.equal(summaryOverlap(S, "<p>**New** modern theme for [Itviec's](https://x.y) blog.</p>").match, true);
  });
});

describe("summaryOverlap — không trùng", () => {
  test("summary ngắn nằm trong đoạn đầu dài", () => {
    assert.equal(summaryOverlap("Web app", "A Web app built for a logistics company with many internal dashboards and reports for staff.").match, false);
  });
  test("khác ý, chung vài từ", () => {
    assert.equal(summaryOverlap("Online store for books", "Built with PHP and MySQL, shipped in six weeks for a small publisher.").match, false);
  });
  test("trùng câu giữa nội dung, không phải đầu", () => {
    assert.equal(summaryOverlap("A fast landing page", "Made for a startup in 2019, using Bootstrap.\n\nA fast landing page with animations.").match, false);
  });
  test("summary hoặc body rỗng", () => {
    assert.equal(summaryOverlap("", "text").match, false);
    assert.equal(summaryOverlap("text", "").match, false);
    assert.equal(summaryOverlap(undefined, undefined).match, false);
  });
});

describe("findSummaryOverlaps / formatSummaryWarnings", () => {
  const dir = mkdtempSync(join(tmpdir(), "summary-overlap-"));
  after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "dup.md"), `---\ntitle: Dup\nslug: dup-slug\nsummary: "A new modern theme for blog."\n---\nNEW modern theme for blog\n`);
  writeFileSync(join(dir, "ok.md"), `---\ntitle: Ok\nsummary: "Online store."\n---\nBuilt with PHP and MySQL for a small publisher over six weeks.\n`);
  const list = findSummaryOverlaps(dir);

  test("đúng 1 phần tử cho file trùng", () => {
    assert.equal(list.length, 1);
    assert.equal(list[0].slug, "dup-slug");
    assert.deepEqual(Object.keys(list[0]).sort(), ["lead", "score", "slug", "summary"]);
  });
  test("[] ⇒ chuỗi rỗng", () => assert.equal(formatSummaryWarnings([]), ""));
  test("định dạng cảnh báo", () => {
    const out = formatSummaryWarnings(list);
    assert.match(out, /^cảnh báo: 1 project có summary trùng đoạn đầu nội dung\n/);
    assert.match(out, /\n\s+- dup-slug: summary ".*" ≈ ".*" \(score \d\.\d\d\)/);
  });
});

test("25 project thật: 0 summary trùng đoạn đầu (SC-006)", () => {
  const dir = "content/projects";
  const bad = [];
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
    const { data, body } = splitFrontMatter(readFileSync(join(dir, f), "utf8"));
    if (summaryOverlap(data.summary, body).match) bad.push(f);
  }
  assert.deepEqual(bad, []);
});
