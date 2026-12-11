import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, createVerify } from "node:crypto";
import { normalizePath, toSnapshot, sameItems, buildJwt } from "../scripts/fetch-popular.mjs";

describe("normalizePath", () => {
  test("bỏ query/hash, thêm / cuối", () => {
    assert.equal(normalizePath("/2022/07/fish-shell-abbr?utm_source=x#top"), "/2022/07/fish-shell-abbr/");
  });
  test("path có đuôi file thì không thêm /", () => {
    assert.equal(normalizePath("/index.xml"), "/index.xml");
    assert.equal(normalizePath("/sitemap.xml?x=1"), "/sitemap.xml");
  });
  test("decode percent và gộp //", () => {
    assert.equal(normalizePath("//a//b%20c/"), "/a/b c/");
  });
  test("path gốc giữ /", () => {
    assert.equal(normalizePath("/"), "/");
    assert.equal(normalizePath("/?ref=1"), "/");
  });
});

describe("toSnapshot", () => {
  const meta = { property: "properties/1", host: "blog.ngoclb.com", range: { start: "90daysAgo", end: "today" }, fetchedAt: "2026-12-14T02:00:00Z" };
  test("gộp path trùng, sắp giảm dần, bỏ views < 1", () => {
    const s = toSnapshot(
      [
        { path: "/a/?x=1", views: 10 },
        { path: "/a/", views: 5 },
        { path: "/b/", views: 40 },
        { path: "/c/", views: 0 },
      ],
      meta,
    );
    assert.deepEqual(s.items, [{ path: "/b/", views: 40 }, { path: "/a/", views: 15 }]);
    assert.equal(s.source, "ga4");
    assert.equal(s.host, "blog.ngoclb.com");
    assert.equal(s.fetchedAt, meta.fetchedAt);
  });
  test("tối đa 200 mục", () => {
    const rows = Array.from({ length: 250 }, (_, i) => ({ path: `/p${i}/`, views: 1000 - i }));
    const s = toSnapshot(rows, meta);
    assert.equal(s.items.length, 200);
    assert.equal(s.items[0].path, "/p0/");
  });
});

describe("sameItems", () => {
  test("so sánh theo path và views, có xét thứ tự", () => {
    const a = [{ path: "/a/", views: 1 }];
    assert.ok(sameItems(a, [{ path: "/a/", views: 1 }]));
    assert.ok(!sameItems(a, [{ path: "/a/", views: 2 }]));
    assert.ok(!sameItems(a, []));
    assert.ok(!sameItems(a, undefined));
  });
});

describe("buildJwt", () => {
  test("header, claim đúng và chữ ký RS256 hợp lệ", () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const key = { client_email: "bot@proj.iam.gserviceaccount.com", private_key: privateKey.export({ type: "pkcs8", format: "pem" }) };
    const now = 1_800_000_000;
    const jwt = buildJwt(key, now);
    const [h, c, s] = jwt.split(".");
    const dec = (x) => JSON.parse(Buffer.from(x, "base64url").toString());
    assert.deepEqual(dec(h), { alg: "RS256", typ: "JWT" });
    assert.deepEqual(dec(c), {
      iss: key.client_email,
      scope: "https://www.googleapis.com/auth/analytics.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    });
    const v = createVerify("RSA-SHA256").update(`${h}.${c}`);
    assert.ok(v.verify(publicKey, Buffer.from(s, "base64url")));
  });
});
