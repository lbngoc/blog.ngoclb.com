import { test } from "node:test";
import assert from "node:assert/strict";
import { postPermalink, projectPermalink, legacyProjectPath, yearMonthFromRaw } from "../lib/url/permalink.js";

test("postPermalink dùng chuỗi date gốc", () => {
  assert.equal(postPermalink({ rawDate: "2016-09-16T05:46:15+00:00", slug: "x" }), "/2016/09/x/");
  assert.equal(postPermalink({ rawDate: "2022-07-01T01:00:00+07:00", slug: "x" }), "/2022/07/x/");
  assert.equal(postPermalink({ rawDate: "2019-03-05", slug: "x" }), "/2019/03/x/");
});

test("postPermalink thiếu slug dùng urlize(title)", () => {
  assert.equal(postPermalink({ rawDate: "2020-01-02", title: "Hello World" }), "/2020/01/hello-world/");
});

test("projectPermalink", () => {
  assert.equal(projectPermalink({ slug: "itviecs-blog" }), "/itviecs-blog/");
  assert.equal(projectPermalink({ title: "ITviec Blog" }), "/itviec-blog/");
  assert.equal(legacyProjectPath({ slug: "itviecs-blog" }), "/project/itviecs-blog/");
  assert.equal(legacyProjectPath({ title: "ITviec Blog" }), "/project/itviec-blog/");
});

test("yearMonthFromRaw lỗi khi date sai", () => {
  assert.throws(() => yearMonthFromRaw("abc"));
});
