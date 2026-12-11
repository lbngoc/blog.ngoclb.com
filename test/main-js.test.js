import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// Nạp src/assets/js/main.js trong sandbox, trả các factory Alpine.data đã đăng ký.
function loadComponents({ storageThrows = false, env = {} } = {}) {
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
    URL,
    innerHeight: 800,
    scrollY: 0,
    scrollTo() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
  };
  Object.assign(ctx, env);
  if (env.document) Object.assign(ctx.document, { addEventListener: (ev, cb) => (listeners[ev] = cb) });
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

// ---- portfolioFilter (spec 005) ----
function makeFilter({ href = "https://blog.ngoclb.com/portfolio/", state = null, techActive, slugs = ["php", "mysql", "wordpress"] } = {}) {
  const log = [];
  const history = {
    state,
    pushState(s, t, url) {
      log.push(["push", s, url]);
      this.state = s;
    },
    replaceState(s, t, url) {
      log.push(["replace", s, url]);
      this.state = s;
    },
  };
  const live = { textContent: "" };
  const cards = [
    { dataset: { techs: "php mysql" } },
    { dataset: { techs: "php" } },
    { dataset: { techs: "wordpress" } },
  ];
  const chips = Object.fromEntries(slugs.map((s) => [s, { dataset: { techChip: s, name: s.toUpperCase(), count: "2" }, offsetParent: {}, focus() { this.focused = true; } }]));
  const root = { dataset: techActive ? { techActive } : {}, classList: { toggle() {} } };
  const location = { href, get search() { return new URL(this.href).search; } };
  const document = {
    documentElement: root,
    querySelectorAll: (sel) => (sel === "[data-card]" ? cards : []),
    querySelector: (sel) => {
      if (sel === "[data-live]") return live;
      const m = /^\[data-tech-chip="(.+)"\]$/.exec(sel);
      if (m) {
        if (/(^|[^\\])"/.test(m[1])) throw new SyntaxError("invalid selector"); // như trình duyệt: dấu " không escape
        return chips[m[1]] ?? null;
      }
      return null;
    },
  };
  const c = loadComponents({ env: { document, history, location, scrollY: 123, CSS: { escape: (v) => String(v).replace(/["\\]/g, "\\$&") } } }).portfolioFilter();
  c.$nextTick = (f) => f();
  return { c, log, history, root, live, location, chips };
}

test("portfolioFilter.select: lưu cuộn rồi pushState ?tech=", () => {
  const { c, log, root, live } = makeFilter();
  c.select("php");
  assert.equal(c.active, "php");
  assert.equal(root.dataset.techActive, "php");
  assert.equal(log[0][0], "replace");
  assert.equal(log[0][1].scroll, 123);
  assert.deepEqual(JSON.parse(JSON.stringify(log[1])), ["push", { tech: "php" }, "/portfolio/?tech=php"]);
  assert.match(live.textContent, /2 projects/);
});

test("portfolioFilter.select: chọn lại chip đang chọn ⇒ bỏ lọc", () => {
  const { c, log, root } = makeFilter({ techActive: "php", href: "https://blog.ngoclb.com/portfolio/?tech=php" });
  c.select("php");
  assert.equal(c.active, "");
  assert.equal(root.dataset.techActive, undefined);
  assert.equal(log.at(-1)[2], "/portfolio/");
});

test("portfolioFilter.select: giữ tham số khác, bỏ hash", () => {
  const { c, log } = makeFilter({ href: "https://blog.ngoclb.com/portfolio/?utm_source=x#y-2016" });
  c.select("php");
  const url = log.at(-1)[2];
  assert.match(url, /utm_source=x/);
  assert.match(url, /tech=php/);
  assert.doesNotMatch(url, /#/);
});

test("portfolioFilter.onPop: state.project ⇒ bỏ qua", () => {
  const { c, log } = makeFilter({ state: { project: "/project/a/" }, href: "https://blog.ngoclb.com/portfolio/?tech=mysql" });
  c.onPop();
  assert.equal(c.active, "");
  assert.equal(log.length, 0);
});

test("portfolioFilter.onPop: đọc ?tech từ location, không pushState", () => {
  const { c, log } = makeFilter({ href: "https://blog.ngoclb.com/portfolio/?tech=mysql" });
  c.onPop();
  assert.equal(c.active, "mysql");
  assert.ok(!log.some((l) => l[0] === "push"));
});

test("portfolioFilter.onPop: tech không hợp lệ ⇒ không lọc", () => {
  const { c } = makeFilter({ href: "https://blog.ngoclb.com/portfolio/?tech=khong-co" });
  c.onPop();
  assert.equal(c.active, "");
});

test("portfolioFilter.onPop: tech chứa ký tự đặc biệt ⇒ không ném, không lọc", () => {
  const { c } = makeFilter({ href: "https://blog.ngoclb.com/portfolio/?tech=a%22b" });
  assert.doesNotThrow(() => c.onPop());
  assert.equal(c.active, "");
});

test("portfolioFilter.init: ?tech sai ⇒ replaceState bỏ tech, không push", () => {
  const { c, log } = makeFilter({ href: "https://blog.ngoclb.com/portfolio/?tech=khong-co&utm=1" });
  c.init();
  assert.deepEqual(JSON.parse(JSON.stringify(log)), [["replace", null, "/portfolio/?utm=1"]]);
});

test("portfolioFilter.count: đếm theo data-techs, không dựa layout", () => {
  const { c } = makeFilter();
  assert.equal(c.count(), 3);
  c.active = "php";
  assert.equal(c.count(), 2);
  assert.equal(c.statusText, "PHP · 2 projects");
  c.active = "wordpress";
  assert.equal(c.statusText, "WORDPRESS · 1 project");
});

test("portfolioFilter.clear: bỏ lọc rồi focus chip vừa bỏ", () => {
  const { c, chips } = makeFilter({ techActive: "php", href: "https://blog.ngoclb.com/portfolio/?tech=php" });
  c.clear();
  assert.equal(c.active, "");
  assert.equal(chips.php.focused, true);
});
