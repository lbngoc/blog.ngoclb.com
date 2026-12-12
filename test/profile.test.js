import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import profile from "../src/_data/profile.js";
import { hugoUrlize } from "../lib/url/hugo-urlize.js";

test("profile: trường bắt buộc, không 'freelancer'", () => {
  for (const k of ["name", "brand", "role", "tagline", "email", "now", "cvFile"]) assert.ok(profile[k], k);
  assert.ok(profile.skills.length >= 1 && profile.social.length >= 1);
  assert.doesNotMatch(JSON.stringify(profile), /freelanc/i);
});

test("profile: slug project trong experience có thật trong content/projects", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  const { splitFrontMatter } = await import("../lib/front-matter.js");
  const slugs = new Set(
    readdirSync("content/projects").filter((f) => f.endsWith(".md")).map((f) => {
      const { data } = splitFrontMatter(readFileSync(`content/projects/${f}`, "utf8"));
      return data.slug != null ? String(data.slug) : hugoUrlize(data.title);
    }),
  );
  for (const e of profile.experience) for (const s of e.projects ?? []) assert.ok(slugs.has(s), `project "${s}" không tồn tại`);
});

test("profile: experience mới → cũ; avatar (nếu có) là ảnh có thật", () => {
  const starts = profile.experience.map((e) => Number(e.start));
  assert.deepEqual(starts, [...starts].sort((a, b) => b - a));
  if (profile.avatar) assert.ok(existsSync(`content${profile.avatar}`));
});
