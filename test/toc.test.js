import { test } from "node:test";
import assert from "node:assert/strict";
import { toc, wordCount } from "../lib/filters/toc.js";
import { readingTime } from "../lib/filters/reading-time.js";

const words = (n) => `<p>${"word ".repeat(n)}</p>`;
const doc = (n) =>
  `<h2 id="a">A</h2>${words(n)}<h3 id="a1">A1</h3><h3 id="a2">A2</h3><h2 id="b">B &amp; C</h2><h3 id="b1">B1</h3>`;

test("toc rỗng khi bài ≤ 400 từ hoặc toc:false", () => {
  assert.equal(toc(doc(100)), "");
  assert.equal(toc(doc(500), { enabled: false }), "");
});

test("toc lồng h2 > h3", () => {
  const out = toc(doc(500));
  assert.equal(
    out,
    '<ol><li><a href="#a">A</a><ol><li><a href="#a1">A1</a></li><li><a href="#a2">A2</a></li></ol></li><li><a href="#b">B &amp; C</a><ol><li><a href="#b1">B1</a></li></ol></li></ol>',
  );
});

test("readingTime 200 từ/phút, tối thiểu 1", () => {
  assert.equal(readingTime(words(10)), 1);
  assert.equal(readingTime(words(450)), 3);
  assert.ok(wordCount("<p>a b</p>") === 2);
});
