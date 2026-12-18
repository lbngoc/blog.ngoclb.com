import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { referencedImages, copyCachedImages } from "../lib/images/cache.js";

test("referencedImages: lấy tên file /img/ từ src, srcset và URL tuyệt đối", () => {
  const names = referencedImages([
    { content: '<img src="/img/aB_c-1-800.webp" srcset="/img/aB_c-1-480.avif 480w, /img/aB_c-1-800.avif 800w">' },
    { content: '<meta property="og:image" content="https://blog.ngoclb.com/img/xyz-1200.jpeg">' },
    { content: undefined },
  ]);
  assert.deepEqual([...names].sort(), ["aB_c-1-480.avif", "aB_c-1-800.avif", "aB_c-1-800.webp", "xyz-1200.jpeg"]);
});

test("copyCachedImages: chỉ copy ảnh được tham chiếu, bỏ bản cũ trong cache", () => {
  const root = mkdtempSync(join(tmpdir(), "img-cache-"));
  const cacheDir = join(root, "cache");
  const outDir = join(root, "out");
  mkdirSync(cacheDir);
  writeFileSync(join(cacheDir, "used-800.webp"), "a");
  writeFileSync(join(cacheDir, "stale-800.webp"), "b");
  const copied = copyCachedImages([{ content: '<img src="/img/used-800.webp">' }], { cacheDir, outDir });
  assert.equal(copied, 1);
  assert.deepEqual(readdirSync(join(outDir, "img")), ["used-800.webp"]);
  assert.equal(copyCachedImages([{ content: '<img src="/img/used-800.webp">' }], { cacheDir, outDir }), 0);
  assert.ok(!existsSync(join(outDir, "img", "stale-800.webp")));
});
