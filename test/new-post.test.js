import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readRawDate } from "../lib/url/raw-date.js";
import { postPermalink } from "../lib/url/permalink.js";
import { validateData, validateFile } from "../lib/validate-front-matter.js";

let dir;
before(() => (dir = mkdtempSync(join(tmpdir(), "np-"))));
after(() => rmSync(dir, { recursive: true, force: true }));

const write = (name, fm) => {
  const f = join(dir, name);
  writeFileSync(f, `---\n${fm}\n---\nbody\n`);
  return f;
};

test("không có slug ⇒ permalink từ hugoUrlize(title)", () => {
  const f = write("a.md", "title: Hello, World! Again\ndate: 2026-01-05");
  assert.equal(postPermalink({ rawDate: readRawDate(f), title: "Hello, World! Again" }), "/2026/01/hello-world-again/");
});

test("date 23:30+07:00 cuối năm ⇒ /2026/12/ (không lùi theo UTC)", () => {
  const f = write("b.md", "title: X\ndate: 2026-12-31T23:30:00+07:00");
  assert.equal(readRawDate(f), "2026-12-31T23:30:00+07:00");
  assert.equal(postPermalink({ rawDate: readRawDate(f), slug: "x" }), "/2026/12/x/");
});

test("date chỉ có ngày và date có nháy", () => {
  assert.equal(readRawDate(write("c.md", 'title: X\ndate: "2019-03-05"')), "2019-03-05");
  assert.equal(postPermalink({ rawDate: "2019-03-05", slug: "x" }), "/2019/03/x/");
});

test("validate: front matter hợp lệ", () => {
  const f = write("ok.md", "title: T\ndate: 2024-11-02T10:00:00+07:00\ntags: [a, b]\ndraft: false\nlang: vi");
  assert.doesNotThrow(() => validateFile(f, "post"));
});

test("validate: lỗi nêu file và trường", () => {
  const e = (fm) => () => validateData(fm, "content/posts/x.md");
  assert.throws(e({ date: "2024-01-01" }), /content\/posts\/x\.md: title/);
  assert.throws(e({ title: "T" }), /x\.md: date/);
  assert.throws(e({ title: "T", date: "hôm qua" }), /x\.md: date/);
  assert.throws(e({ title: "T", date: "2024-01-01", draft: "yes" }), /x\.md: draft/);
  assert.throws(e({ title: "T", date: "2024-01-01", tags: "css" }), /x\.md: tags/);
  assert.throws(e({ title: "T", date: "2024-01-01", lang: "fr" }), /x\.md: lang/);
});

test("validate: description > 160 chỉ cảnh báo", (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  assert.doesNotThrow(() => validateData({ title: "T", date: "2024-01-01", description: "x".repeat(200) }, "f.md"));
  assert.equal(warn.mock.callCount(), 1);
});
