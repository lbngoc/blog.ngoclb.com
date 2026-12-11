import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Nạp src/assets/js/main.js trong sandbox, trả các factory Alpine.data đã đăng ký.
function loadComponents({ storageThrows = false } = {}) {
  const listeners = {};
  const data = {};
  const blocked = () => {
    throw new Error("SecurityError: storage blocked");
  };
  const store = new Map();
  const localStorage = storageThrows
    ? { getItem: blocked, setItem: blocked, removeItem: blocked }
    : { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  const root = { dataset: {}, classList: { toggle() {} } };
  const ctx = {
    document: { documentElement: root, addEventListener: (ev, cb) => (listeners[ev] = cb), querySelectorAll: () => [] },
    window: { matchMedia: () => ({ matches: false, addEventListener() {} }), dispatchEvent() {}, addEventListener() {} },
    localStorage,
    CustomEvent: class {},
    Alpine: { data: (name, f) => (data[name] = f) },
    requestAnimationFrame: (f) => f(),
  };
  ctx.window.localStorage = localStorage;
  vm.runInNewContext(readFileSync("src/assets/js/main.js", "utf8"), ctx);
  listeners["alpine:init"]();
  return data;
}

test("themeToggle không ném lỗi khi storage bị chặn", () => {
  const c = loadComponents({ storageThrows: true }).themeToggle();
  assert.doesNotThrow(() => c.init());
  assert.equal(c.mode, "system");
  assert.doesNotThrow(() => c.cycle());
  assert.equal(c.mode, "light");
});

test("viewToggle không ném lỗi khi storage bị chặn", () => {
  const c = loadComponents({ storageThrows: true }).viewToggle();
  assert.doesNotThrow(() => c.toggle("list"));
  assert.equal(c.mode, "list");
});

test("themeToggle nhớ lựa chọn khi storage dùng được", () => {
  const c = loadComponents().themeToggle();
  c.init();
  c.cycle();
  assert.equal(c.mode, "light");
});
