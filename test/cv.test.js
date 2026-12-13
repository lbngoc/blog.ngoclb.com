import { test } from "node:test";
import assert from "node:assert/strict";
import profile from "../src/_data/profile.js";
import { buildCv, cvSections } from "../lib/cv/build-cv.js";

test("buildCv: Buffer PDF A4 hợp lệ", async () => {
  const pdf = await buildCv(profile, "Giới thiệu **ngắn** có [link](https://x.y).\n\nĐoạn hai: tiếng Việt có dấu.", { compress: false });
  assert.ok(Buffer.isBuffer(pdf));
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  assert.match(pdf.subarray(-16).toString(), /%%EOF/);
  assert.match(pdf.toString("latin1"), /\/Type \/Page\b/);
});

test("cvSections: có tên + role, bỏ mục rỗng, bỏ ký hiệu Markdown", () => {
  const s = cvSections(profile, "Xin chào **bạn** [site](https://a.b)");
  const text = s.flatMap((x) => x.lines.map((l) => l.text)).join("\n");
  assert.ok(text.includes(profile.name) && text.includes(profile.role));
  assert.ok(text.includes("Xin chào bạn site") && !text.includes("**"));
  const empty = cvSections({ ...profile, experience: [], skills: [], education: [] }, "");
  assert.deepEqual(empty.map((x) => x.heading), [undefined]);
  assert.doesNotThrow(() => buildCv({ ...profile, experience: [], skills: [], education: [] }, ""));
});

test("cvSections: 'Present' chỉ khi current: true; thiếu end và current ⇒ chỉ năm bắt đầu", () => {
  const exp = (e) => cvSections({ ...profile, experience: [{ role: "R", org: "O", ...e }], skills: [], education: [] }, "").flatMap((x) => x.lines.map((l) => l.text));
  assert.ok(exp({ start: "2016" }).includes("2016 –"));
  assert.ok(exp({ start: "2016", current: true }).includes("2016 – Present"));
  assert.ok(exp({ start: "2014", end: "2016" }).includes("2014 – 2016"));
  assert.ok(!cvSections(profile, "").flatMap((x) => x.lines.map((l) => l.text)).some((t) => t.includes("Present")));
});

test("profile: không có 'Cordova' (không có nguồn)", () => {
  assert.ok(!JSON.stringify(profile.skills).includes("Cordova"));
});
