import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  parseExport,
  threadPath,
  resolvePost,
  planImport,
  commentBody,
  discussionBody,
  existingIds,
  formatReport,
} from "../scripts/import-disqus.mjs";

const XML = `<?xml version="1.0" encoding="utf-8"?>
<disqus xmlns="http://disqus.com" xmlns:dsq="http://disqus.com/disqus-internals">
  <thread dsq:id="100"><id/><forum>ngoclb</forum><link>https://ngoclb.com/flexbox-cheat-sheet-luke-duncan</link><title>Flexbox</title><createdAt>2016-11-03T00:00:00Z</createdAt><isDeleted>false</isDeleted></thread>
  <thread dsq:id="200"><id/><forum>ngoclb</forum><link>https://blog.ngoclb.com/2022/07/fish-shell-abbr/?utm=1#comments</link><title>Fish</title><createdAt>2022-07-01T00:00:00Z</createdAt><isDeleted>false</isDeleted></thread>
  <thread dsq:id="300"><id/><forum>ngoclb</forum><link>https://ngoclb.com/old-page/</link><title>Old</title><createdAt>2012-01-01T00:00:00Z</createdAt><isDeleted>false</isDeleted></thread>
  <post dsq:id="1"><id/><message><![CDATA[<p>Great <a href="https://x.com/a">post</a> with <code>flex</code> and <b>bold</b>. cc @user</p>]]></message><createdAt>2016-11-04T10:00:00Z</createdAt><isDeleted>false</isDeleted><isSpam>false</isSpam><author><email>alice@example.com</email><name>Alice</name><isAnonymous>false</isAnonymous><username>alice_d</username></author><ipAddress>1.2.3.4</ipAddress><thread dsq:id="100"/></post>
  <post dsq:id="2"><id/><message><![CDATA[<p>Reply to Alice</p>]]></message><createdAt>2016-11-05T10:00:00Z</createdAt><isDeleted>false</isDeleted><isSpam>false</isSpam><author><email>b@example.com</email><name>Bob</name></author><thread dsq:id="100"/><parent dsq:id="1"/></post>
  <post dsq:id="3"><id/><message><![CDATA[<p>Reply to Bob</p>]]></message><createdAt>2016-11-06T10:00:00Z</createdAt><isDeleted>false</isDeleted><isSpam>false</isSpam><author><email>c@example.com</email><name>Carol</name></author><thread dsq:id="100"/><parent dsq:id="2"/></post>
  <post dsq:id="4"><id/><message><![CDATA[<p>deleted</p>]]></message><createdAt>2016-11-07T10:00:00Z</createdAt><isDeleted>true</isDeleted><isSpam>false</isSpam><author><name>Gone</name></author><thread dsq:id="100"/></post>
  <post dsq:id="5"><id/><message><![CDATA[<p>buy pills</p>]]></message><createdAt>2016-11-08T10:00:00Z</createdAt><isDeleted>false</isDeleted><isSpam>true</isSpam><author><name>Spammer</name></author><thread dsq:id="100"/></post>
  <post dsq:id="6"><id/><message><![CDATA[<p>Nice abbr</p>]]></message><createdAt>2022-07-02T10:00:00Z</createdAt><isDeleted>false</isDeleted><isSpam>false</isSpam><author><name>Dave</name></author><thread dsq:id="200"/></post>
  <post dsq:id="7"><id/><message><![CDATA[<p>On a dead page</p>]]></message><createdAt>2012-02-02T10:00:00Z</createdAt><isDeleted>false</isDeleted><isSpam>false</isSpam><author><name>Eve</name></author><thread dsq:id="300"/></post>
</disqus>`;

const redirects = [{ from: "/flexbox-cheat-sheet-luke-duncan", to: "/2016/11/flexbox-cheat-sheet/" }];
const live = new Set(["/2016/11/flexbox-cheat-sheet/", "/2022/07/fish-shell-abbr/"]);
const exists = (p) => live.has(p);
const resolver = (path) => resolvePost(path, redirects, exists);

describe("parseExport", () => {
  const parsed = parseExport(XML);
  test("threads: id → { link }", () => {
    assert.equal(parsed.threads.size, 3);
    assert.equal(parsed.threads.get("100").link, "https://ngoclb.com/flexbox-cheat-sheet-luke-duncan");
  });
  test("posts có đủ trường", () => {
    assert.equal(parsed.posts.length, 7);
    const p1 = parsed.posts.find((p) => p.id === "1");
    assert.deepEqual(
      { threadId: p1.threadId, parentId: p1.parentId, author: p1.author, createdAt: p1.createdAt, isDeleted: p1.isDeleted, isSpam: p1.isSpam },
      { threadId: "100", parentId: null, author: "Alice", createdAt: "2016-11-04T10:00:00Z", isDeleted: false, isSpam: false },
    );
    assert.match(p1.html, /<p>Great <a href=/);
    assert.equal(parsed.posts.find((p) => p.id === "2").parentId, "1");
    assert.equal(parsed.posts.find((p) => p.id === "4").isDeleted, true);
    assert.equal(parsed.posts.find((p) => p.id === "5").isSpam, true);
  });
  test("không giữ email/IP/username trong kết quả", () => {
    assert.ok(!JSON.stringify([...parsed.posts]).match(/example\.com|1\.2\.3\.4|alice_d/));
  });
});

describe("threadPath", () => {
  test("bỏ host (ngoclb.com, www., blog.), query, hash; thêm / cuối", () => {
    assert.equal(threadPath("https://ngoclb.com/flexbox-cheat-sheet-luke-duncan"), "/flexbox-cheat-sheet-luke-duncan/");
    assert.equal(threadPath("https://www.ngoclb.com/a/b/?x=1#c"), "/a/b/");
    assert.equal(threadPath("https://blog.ngoclb.com/2022/07/fish-shell-abbr/?utm=1#comments"), "/2022/07/fish-shell-abbr/");
  });
});

describe("resolvePost", () => {
  test("đường dẫn bài còn sống thì giữ nguyên", () => {
    assert.equal(resolvePost("/2022/07/fish-shell-abbr/", redirects, exists), "/2022/07/fish-shell-abbr/");
  });
  test("theo rule redirect nội bộ tới bài tồn tại", () => {
    assert.equal(resolvePost("/flexbox-cheat-sheet-luke-duncan/", redirects, exists), "/2016/11/flexbox-cheat-sheet/");
  });
  test("không khớp, đích không phải bài hoặc không tồn tại ⇒ null", () => {
    assert.equal(resolvePost("/old-page/", redirects, exists), null);
    assert.equal(resolvePost("/x/", [{ from: "/x", to: "/tags/css/" }], () => true), null);
    assert.equal(resolvePost("/x/", [{ from: "/x", to: "/2020/01/gone/" }], () => false), null);
  });
});

describe("planImport", () => {
  const plan = planImport(parseExport(XML), resolver);
  test("bỏ deleted/spam, gom theo bài, sắp theo createdAt", () => {
    assert.deepEqual([...plan.posts.keys()].sort(), ["/2016/11/flexbox-cheat-sheet/", "/2022/07/fish-shell-abbr/"]);
    assert.deepEqual(plan.posts.get("/2016/11/flexbox-cheat-sheet/").map((c) => c.id), ["1", "2", "3"]);
  });
  test("depth và topLevelAncestor", () => {
    const c = Object.fromEntries(plan.posts.get("/2016/11/flexbox-cheat-sheet/").map((x) => [x.id, x]));
    assert.deepEqual([c[1].depth, c[2].depth, c[3].depth], [1, 2, 3]);
    assert.deepEqual([c[1].topLevelAncestor, c[2].topLevelAncestor, c[3].topLevelAncestor], ["1", "1", "1"]);
    assert.equal(c[3].parentAuthor, "Bob");
    assert.equal(c[1].parentAuthor, null);
  });
  test("thread không ánh xạ được vào unmapped; thống kê", () => {
    assert.deepEqual(plan.unmapped, [{ link: "https://ngoclb.com/old-page/", count: 1 }]);
    assert.deepEqual(
      { threads: plan.stats.threads, withComments: plan.stats.withComments, mappedPosts: plan.stats.mappedPosts, unmapped: plan.stats.unmapped, total: plan.stats.total, skipped: plan.stats.skipped, valid: plan.stats.valid },
      { threads: 3, withComments: 3, mappedPosts: 2, unmapped: 1, total: 7, skipped: 2, valid: 5 },
    );
  });
  test("bình luận có cha bị xoá được nối vào tổ tiên hợp lệ gần nhất", () => {
    const xml = XML.replace('<parent dsq:id="2"/>', '<parent dsq:id="4"/>').replace(
      '<post dsq:id="4"><id/><message><![CDATA[<p>deleted</p>]]></message><createdAt>2016-11-07T10:00:00Z</createdAt>',
      '<post dsq:id="4" ><id/><parent dsq:id="1"/><message><![CDATA[<p>deleted</p>]]></message><createdAt>2016-11-03T12:00:00Z</createdAt>',
    );
    const c = planImport(parseExport(xml), resolver).posts.get("/2016/11/flexbox-cheat-sheet/").find((x) => x.id === "3");
    assert.equal(c.topLevelAncestor, "1");
    assert.equal(c.depth, 2);
  });
});

describe("commentBody", () => {
  const plan = planImport(parseExport(XML), resolver);
  const list = plan.posts.get("/2016/11/flexbox-cheat-sheet/");
  test("cấp 1: dòng đầu, Markdown, vô hiệu @user, marker, không email", () => {
    const body = commentBody(list[0], null);
    const lines = body.split("\n");
    assert.equal(lines[0], "**Alice** · 2016-11-04 · _imported from Disqus_");
    assert.ok(body.includes("[post](https://x.com/a)"));
    assert.ok(body.includes("`flex`"));
    assert.ok(body.includes("**bold**"));
    assert.ok(body.includes("@​user"));
    assert.ok(!body.includes("@user"));
    assert.ok(body.trimEnd().endsWith("<!-- disqus-id: 1 -->"));
    assert.ok(!/example\.com|replying to/.test(body));
  });
  test("cấp 2 không có dòng replying; cấp ≥ 3 có", () => {
    assert.ok(!commentBody(list[1], "Alice").includes("replying to"));
    assert.ok(commentBody(list[2], "Bob").includes("> replying to **Bob**"));
  });
});

describe("discussionBody / existingIds / formatReport", () => {
  test("discussionBody chứa sha1 của term", () => {
    const term = "/2022/07/fish-shell-abbr/";
    const sha = createHash("sha1").update(term).digest("hex");
    const b = discussionBody(term);
    assert.ok(b.includes(`<!-- sha1: ${sha} -->`));
    assert.ok(b.startsWith("https://blog.ngoclb.com/2022/07/fish-shell-abbr/"));
  });
  test("existingIds trích marker disqus-id", () => {
    const ids = existingIds(["x\n<!-- disqus-id: 12 -->", "<!-- disqus-id: 34 -->\n", "không marker"]);
    assert.deepEqual([...ids].sort(), ["12", "34"]);
  });
  test("báo cáo trừ bình luận đã nhập (existing)", () => {
    const plan = planImport(parseExport(XML), resolver);
    const out = formatReport(plan, { existing: new Set(["1", "2"]) });
    assert.match(out, /already imported 2 \| to create 2 \(top 1, replies 1\)$/m);
  });
  test("báo cáo đúng mẫu", () => {
    const plan = planImport(parseExport(XML), resolver);
    const out = formatReport(plan, { existing: new Set() });
    assert.match(out, /^threads: 3 \| with comments: 3 \| mapped posts: 2 \| unmapped: 1$/m);
    assert.match(out, /^comments: total 7 \| skipped deleted\/spam 2 \| already imported 0 \| to create 4 \(top 2, replies 2\)$/m);
    assert.match(out, /UNMAPPED:\n {2}https:\/\/ngoclb\.com\/old-page\/ {2}\(1 comments\)/);
  });
});
