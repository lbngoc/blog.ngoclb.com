import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { hubOwnedFiles, diffHub, syncHub, listFiles } from "../legacy-domain/generate-rules.mjs";

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "hub-sync-"));
  const hub = join(root, "hub");
  const pub = join(root, "public");
  mkdirSync(join(hub, "hub-assets"), { recursive: true });
  mkdirSync(join(pub, "hub-assets"), { recursive: true });
  writeFileSync(join(hub, "index.html"), "<h1>hub</h1>");
  writeFileSync(join(hub, "404.html"), "nf");
  writeFileSync(join(hub, "robots.txt"), "r");
  writeFileSync(join(hub, "sitemap.xml"), "s");
  writeFileSync(join(hub, "hub-assets/hub.js"), "js");
  writeFileSync(join(hub, "stray.txt"), "không thuộc tập sở hữu");
  writeFileSync(join(pub, "_routes.json"), '{"hand":"written"}');
  writeFileSync(join(pub, "_headers"), "/hub-assets/*\n  X: y\n");
  return { hub, pub };
}

test("đồng bộ ghi đủ tập sở hữu, bỏ file ngoài tập", () => {
  const { hub, pub } = fixture();
  const wanted = hubOwnedFiles(hub);
  assert.deepEqual([...wanted.keys()].sort(), ["404.html", "hub-assets/hub.js", "index.html", "robots.txt", "sitemap.xml"]);
  syncHub(wanted, pub);
  assert.equal(readFileSync(join(pub, "index.html"), "utf8"), "<h1>hub</h1>");
  assert.ok(!existsSync(join(pub, "stray.txt")));
  assert.deepEqual(diffHub(wanted, pub), { changed: [], missing: [], extra: [] });
});

test("asset cũ trong hub-assets bị xoá; _routes.json + _headers giữ nguyên byte", () => {
  const { hub, pub } = fixture();
  writeFileSync(join(pub, "hub-assets/old.js"), "old");
  writeFileSync(join(pub, "robots.txt"), "robots cũ");
  const routes = readFileSync(join(pub, "_routes.json"));
  const headers = readFileSync(join(pub, "_headers"));
  const { removed } = syncHub(hubOwnedFiles(hub), pub);
  assert.deepEqual(removed, ["hub-assets/old.js"]);
  assert.ok(!existsSync(join(pub, "hub-assets/old.js")));
  assert.ok(readFileSync(join(pub, "_routes.json")).equals(routes));
  assert.ok(readFileSync(join(pub, "_headers")).equals(headers));
});

test("khi output hub bỏ file gốc ⇒ file đó bị xoá khỏi public", () => {
  const { hub, pub } = fixture();
  syncHub(hubOwnedFiles(hub), pub);
  writeFileSync(join(pub, "extra-root-owned.txt"), "không thuộc tập ⇒ không đụng");
  const wanted = hubOwnedFiles(hub);
  wanted.delete("404.html");
  const { removed } = syncHub(wanted, pub);
  assert.deepEqual(removed, ["404.html"]);
  assert.ok(existsSync(join(pub, "extra-root-owned.txt")));
});

test("--check: báo lệch khi đổi 1 byte, thiếu file, có file thừa", () => {
  const { hub, pub } = fixture();
  const wanted = hubOwnedFiles(hub);
  syncHub(wanted, pub);
  writeFileSync(join(pub, "index.html"), "<h1>hub!</h1>");
  assert.deepEqual(diffHub(wanted, pub).changed, ["index.html"]);
  syncHub(wanted, pub);
  writeFileSync(join(pub, "sitemap.xml"), "s");
  assert.deepEqual(diffHub(wanted, pub), { changed: [], missing: [], extra: [] });
  writeFileSync(join(pub, "hub-assets/zzz.css"), "x");
  assert.deepEqual(diffHub(wanted, pub).extra, ["hub-assets/zzz.css"]);
  syncHub(wanted, pub);
  writeFileSync(join(pub, "robots.txt"), "r");
  assert.deepEqual(listFiles(pub).includes("robots.txt"), true);
  const w2 = new Map(wanted).set("new.txt", Buffer.from("n"));
  // new.txt không thuộc tập sở hữu nên `wanted` do hubOwnedFiles không bao giờ có nó; kiểm thiếu bằng file thuộc tập:
  const w3 = new Map(wanted).set("hub-assets/new.js", Buffer.from("n"));
  assert.deepEqual(diffHub(w3, pub).missing, ["hub-assets/new.js"]);
  assert.ok(w2.size > 0);
});

test("build:hub tất định: chạy hai lần cho cùng hash; không năm/ngày build, sitemap không lastmod", () => {
  const hashTree = () => {
    const h = createHash("sha256");
    for (const f of listFiles("_site/hub")) h.update(f).update(readFileSync(join("_site/hub", f)));
    return h.digest("hex");
  };
  const build = () => {
    const r = spawnSync("npm", ["run", "build:hub"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr + r.stdout);
  };
  build();
  const a = hashTree();
  build();
  assert.equal(hashTree(), a);
  const html = readFileSync("_site/hub/index.html", "utf8");
  assert.ok(!/©\s*20\d\d/.test(html));
  assert.ok(!html.includes(String(new Date().getFullYear()) + "-"));
  assert.ok(!readFileSync("_site/hub/sitemap.xml", "utf8").includes("lastmod"));
});
