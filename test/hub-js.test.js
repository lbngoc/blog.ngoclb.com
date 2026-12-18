import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const SRC = readFileSync("src/sites/hub/hub.js", "utf8");

// DOM giả tối thiểu; trả { ctx, spies, run }.
function load({ colorOf = () => "#5aa2ff", reduced = false, canvasCtx = {}, orientation, cookieThrows = false, loaded = true } = {}) {
  const spies = { raf: 0, listeners: [], handlers: {}, requestPermission: 0, cookie: [] };
  const classes = new Set();
  const canvas = { width: 0, height: 0, classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) }, getContext: () => canvasCtx };
  const btn = {
    hidden: true,
    attrs: {},
    handlers: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    addEventListener(ev, cb) { this.handlers[ev] = cb; },
  };
  const rootClasses = new Set();
  const root = { classList: { toggle: (c, on) => (on ? rootClasses.add(c) : rootClasses.delete(c)) } };
  const doc = {
    documentElement: root,
    hidden: false,
    readyState: loaded ? "complete" : "loading",
    querySelector: (s) => (s === ".decor-canvas" ? canvas : s === ".theme-toggle" ? btn : null),
    addEventListener: () => {},
  };
  if (cookieThrows) Object.defineProperty(doc, "cookie", { get: () => "", set: () => { throw new Error("blocked"); } });
  else Object.defineProperty(doc, "cookie", { get: () => "", set: (v) => spies.cookie.push(v) });
  const noopCtx = new Proxy({}, { get: () => () => {}, set: () => true });
  const ctx = {
    document: doc,
    matchMedia: (q) => ({ matches: /reduced-motion/.test(q) ? reduced : false, addEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: (n) => colorOf(n) }),
    requestAnimationFrame: () => { spies.raf++; return 1; },
    cancelAnimationFrame() {},
    requestIdleCallback: (f) => f(),
    setTimeout: (f) => f(),
    addEventListener: (ev, cb) => { spies.listeners.push(ev); (spies.handlers[ev] ||= []).push(cb); },
    dispatchEvent() {},
    CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
    innerWidth: 1000,
    innerHeight: 800,
    devicePixelRatio: 3,
    location: { protocol: "https:", hostname: "ngoclb.com" },
  };
  ctx.window = ctx;
  if (canvasCtx) Object.assign(canvasCtx, noopCtx);
  if (orientation) {
    ctx.DeviceOrientationEvent = orientation === "ask" ? { requestPermission: () => { spies.requestPermission++; } } : function () {};
  }
  vm.runInNewContext(SRC, ctx);
  return { ctx, spies, btn, canvas, classes, rootClasses };
}

test("getContext trả null ⇒ không ném lỗi, không chạy rAF", () => {
  const { spies } = load({ canvasCtx: null });
  assert.equal(spies.raf, 0);
});

test("reduced-motion bật lúc tải ⇒ không gọi requestAnimationFrame", () => {
  const { spies, classes } = load({ reduced: true });
  assert.equal(spies.raf, 0);
  assert.ok(!classes.has("on"));
});

test("bình thường: canvas khởi động, 1 vòng rAF", () => {
  const { spies } = load();
  assert.equal(spies.raf, 1);
});

test("DeviceOrientationEvent.requestPermission có ⇒ không đăng ký deviceorientation, không xin quyền", () => {
  const { spies } = load({ orientation: "ask" });
  assert.ok(!spies.listeners.includes("deviceorientation"));
  assert.equal(spies.requestPermission, 0);
});

test("DeviceOrientationEvent không cần quyền ⇒ đăng ký deviceorientation", () => {
  const { spies } = load({ orientation: "free" });
  assert.ok(spies.listeners.includes("deviceorientation"));
});

test("nút theme: hiện khi có JS; system → light → dark → system, ghi/xoá cookie", () => {
  const { btn, spies, rootClasses } = load();
  assert.equal(btn.hidden, false);
  assert.equal(btn.attrs["aria-label"], "Theme: system");
  btn.handlers.click();
  assert.equal(btn.attrs["aria-label"], "Theme: light");
  assert.match(spies.cookie.at(-1), /^theme=light; Max-Age=31536000; Path=\/; SameSite=Lax; Secure; Domain=ngoclb\.com$/);
  btn.handlers.click();
  assert.equal(btn.attrs["aria-label"], "Theme: dark");
  assert.ok(rootClasses.has("dark"));
  btn.handlers.click();
  assert.equal(btn.attrs["aria-label"], "Theme: system");
  assert.match(spies.cookie.at(-1), /^theme=; Max-Age=0; Path=\//);
});

test("cookie bị chặn ⇒ bấm nút vẫn đổi class dark, không ném lỗi", () => {
  const { btn, rootClasses } = load({ cookieThrows: true });
  assert.doesNotThrow(() => btn.handlers.click()); // → light
  assert.doesNotThrow(() => btn.handlers.click()); // → dark
  assert.ok(rootClasses.has("dark"));
});

test("themechange ⇒ màu canvas đọc lại từ --decor-1..4 (FR-007a)", () => {
  let theme = "light";
  const read = [];
  const colorOf = (n) => { read.push(n); return `${theme}${n}`; };
  const { spies } = load({ colorOf });
  assert.deepEqual([...new Set(read)], ["--decor-1", "--decor-2", "--decor-3", "--decor-4"]);
  theme = "dark";
  spies.handlers.themechange.forEach((f) => f());
  const after = read.length;
  assert.ok(after > 4);
  assert.ok(read.slice(4).every((n) => /^--decor-[1-4]$/.test(n)));
});
