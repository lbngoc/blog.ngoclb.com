import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveFeatured } from "../lib/images/featured.js";

let dir;
before(() => {
  dir = mkdtempSync(join(tmpdir(), "feat-"));
  mkdirSync(join(dir, "images/2016/09"), { recursive: true });
  writeFileSync(join(dir, "images/2016/09/a.jpg"), "x");
  mkdirSync(join(dir, "posts/bundle"), { recursive: true });
  writeFileSync(join(dir, "posts/bundle/index.md"), "x");
  writeFileSync(join(dir, "posts/bundle/thumb.jpg"), "x");
});
after(() => rmSync(dir, { recursive: true, force: true }));

const post = (images, inputPath, url = "/2024/02/b/") => ({ data: { title: "T", images, page: { inputPath, url } } });

test("URL ngoài giữ nguyên", () => {
  assert.deepEqual(resolveFeatured(post(["https://x.com/a.jpg"], "p.md")), {
    src: "https://x.com/a.jpg",
    url: "https://x.com/a.jpg",
    isExternal: true,
  });
});

test("file trong thư mục bundle", () => {
  const r = resolveFeatured(post(["thumb.jpg"], join(dir, "posts/bundle/index.md")), { imagesRoot: join(dir, "images") });
  assert.ok(r.src.endsWith("posts/bundle/thumb.jpg"));
  assert.ok(r.src.startsWith("/"));
  assert.equal(r.url, "/2024/02/b/thumb.jpg");
});

test("content/images/<path> → /images/<path>", () => {
  const r = resolveFeatured(post(["2016/09/a.jpg"], join(dir, "posts/x.md")), { imagesRoot: join(dir, "images") });
  assert.equal(r.url, "/images/2016/09/a.jpg");
  assert.ok(r.src.endsWith("/images/2016/09/a.jpg"));
  assert.equal(r.isExternal, false);
});

test("không có images ⇒ null", () => {
  assert.equal(resolveFeatured(post(undefined, "p.md")), null);
});

test("không tồn tại ⇒ throw kèm tên bài", () => {
  assert.throws(() => resolveFeatured(post(["nope.jpg"], join(dir, "posts/x.md")), { imagesRoot: join(dir, "images") }), /nope\.jpg.*T/);
});
