import { test } from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../legacy-domain/functions/[[path]].js";

function makeEnv() {
  const calls = [];
  return {
    calls,
    env: {
      ASSETS: {
        fetch: async (url) => {
          calls.push(new URL(url).pathname);
          return new Response("HUB", { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
        },
      },
    },
  };
}
const call = (url, e) => onRequest({ request: new Request(url), env: e.env });

test("ngoclb.com/ ⇒ 200 file hub, gọi ASSETS với path /, header hub, không noindex", async () => {
  const e = makeEnv();
  const res = await call("https://ngoclb.com/?a=1", e);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "HUB");
  assert.deepEqual(e.calls, ["/"]);
  assert.equal(res.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(res.headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(res.headers.get("X-Robots-Tag"), null);
  assert.match(res.headers.get("Content-Type"), /text\/html/);
});

test("/index.html, /robots.txt, /sitemap.xml ⇒ ASSETS đúng path", async () => {
  const e = makeEnv();
  for (const p of ["/index.html", "/robots.txt", "/sitemap.xml"]) await call(`https://www.ngoclb.com${p}`, e);
  assert.deepEqual(e.calls, ["/", "/robots.txt", "/sitemap.xml"]);
});

test("*.pages.dev ⇒ thêm X-Robots-Tag: noindex", async () => {
  const e = makeEnv();
  const res = await call("https://ngoclb-legacy.pages.dev/", e);
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex");
  assert.equal(res.status, 200);
});

test("path khác ⇒ redirect, không gọi ASSETS", async () => {
  const e = makeEnv();
  const res = await call("https://ngoclb.com/vultr-vps", e);
  assert.equal(res.status, 302);
  assert.deepEqual(e.calls, []);
});

test("luongbaongoc.com/ ⇒ 301 about, không gọi ASSETS", async () => {
  const e = makeEnv();
  const res = await call("https://luongbaongoc.com/", e);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get("Location"), "https://about.ngoclb.com/");
  assert.deepEqual(e.calls, []);
});
