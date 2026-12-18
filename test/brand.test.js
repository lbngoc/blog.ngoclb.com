import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pngsToIco } from "../lib/brand/ico.js";

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
const fakePng = (n) => Buffer.concat([PNG_SIG, Buffer.alloc(n, 1)]);

test("pngsToIco: header đúng, 2 entry 16/32, payload bắt đầu bằng chữ ký PNG", () => {
  const a = fakePng(20);
  const b = fakePng(40);
  const ico = pngsToIco([{ size: 16, data: a }, { size: 32, data: b }]);
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 2);
  assert.equal(ico.readUInt8(6), 16);
  assert.equal(ico.readUInt8(6 + 16), 32);
  assert.equal(ico.readUInt16LE(6 + 4), 1); // planes
  assert.equal(ico.readUInt16LE(6 + 6), 32); // bpp
  const [off1, off2] = [ico.readUInt32LE(6 + 12), ico.readUInt32LE(6 + 16 + 12)];
  assert.equal(off1, 6 + 32);
  assert.equal(off2, off1 + a.length);
  assert.equal(ico.readUInt32LE(6 + 8), a.length);
  assert.ok(ico.subarray(off1, off1 + 4).equals(PNG_SIG));
  assert.ok(ico.subarray(off2, off2 + 4).equals(PNG_SIG));
  assert.equal(ico.length, off2 + b.length);
});

test("pngsToIco: kích thước 256 ghi là 0", () => {
  const ico = pngsToIco([{ size: 256, data: fakePng(4) }]);
  assert.equal(ico.readUInt8(6), 0);
  assert.equal(ico.readUInt8(7), 0);
});

test("manifest.json (đã sinh) parse được, name = ngoclb, không còn Chunky Poster", () => {
  const raw = readFileSync("content/static/manifest.json", "utf8");
  const m = JSON.parse(raw);
  assert.equal(m.name, "ngoclb");
  assert.equal(m.short_name, "ngoclb");
  assert.ok(!raw.includes("Chunky Poster"));
  assert.deepEqual(m.icons.map((i) => i.sizes), ["192x192", "512x512"]);
});
