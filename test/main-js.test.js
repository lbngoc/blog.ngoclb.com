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
function makeFilter({ href = "https://work.ngoclb.com/", state = null, techActive, slugs = ["php", "mysql", "wordpress"] } = {}) {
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
  assert.deepEqual(JSON.parse(JSON.stringify(log[1])), ["push", { tech: "php" }, "/?tech=php"]);
  assert.match(live.textContent, /2 projects/);
});

test("portfolioFilter.select: chọn lại chip đang chọn ⇒ bỏ lọc", () => {
  const { c, log, root } = makeFilter({ techActive: "php", href: "https://work.ngoclb.com/?tech=php" });
  c.select("php");
  assert.equal(c.active, "");
  assert.equal(root.dataset.techActive, undefined);
  assert.equal(log.at(-1)[2], "/");
});

test("portfolioFilter.select: giữ tham số khác, bỏ hash", () => {
  const { c, log } = makeFilter({ href: "https://work.ngoclb.com/?utm_source=x#y-2016" });
  c.select("php");
  const url = log.at(-1)[2];
  assert.match(url, /utm_source=x/);
  assert.match(url, /tech=php/);
  assert.doesNotMatch(url, /#/);
});

test("portfolioFilter.onPop: state.project ⇒ bỏ qua", () => {
  const { c, log } = makeFilter({ state: { project: "/project/a/" }, href: "https://work.ngoclb.com/?tech=mysql" });
  c.onPop();
  assert.equal(c.active, "");
  assert.equal(log.length, 0);
});

test("portfolioFilter.onPop: đọc ?tech từ location, không pushState", () => {
  const { c, log } = makeFilter({ href: "https://work.ngoclb.com/?tech=mysql" });
  c.onPop();
  assert.equal(c.active, "mysql");
  assert.ok(!log.some((l) => l[0] === "push"));
});

test("portfolioFilter.onPop: tech không hợp lệ ⇒ không lọc", () => {
  const { c } = makeFilter({ href: "https://work.ngoclb.com/?tech=khong-co" });
  c.onPop();
  assert.equal(c.active, "");
});

test("portfolioFilter.onPop: tech chứa ký tự đặc biệt ⇒ không ném, không lọc", () => {
  const { c } = makeFilter({ href: "https://work.ngoclb.com/?tech=a%22b" });
  assert.doesNotThrow(() => c.onPop());
  assert.equal(c.active, "");
});

test("portfolioFilter.init: ?tech sai ⇒ replaceState bỏ tech, không push", () => {
  const { c, log } = makeFilter({ href: "https://work.ngoclb.com/?tech=khong-co&utm=1" });
  c.init();
  assert.deepEqual(JSON.parse(JSON.stringify(log)), [["replace", null, "/?utm=1"]]);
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
  const { c, chips } = makeFilter({ techActive: "php", href: "https://work.ngoclb.com/?tech=php" });
  c.clear();
  assert.equal(c.active, "");
  assert.equal(chips.php.focused, true);
});

// ---- theme cookie dùng chung subdomain (spec 003, US6) ----
function fakeDoc(initialCookie = "") {
  const writes = [];
  const doc = {
    documentElement: { dataset: {}, classList: { toggle() {} } },
    addEventListener() {},
    querySelectorAll: () => [],
    get cookie() {
      return initialCookie;
    },
    set cookie(v) {
      writes.push(v);
    },
  };
  return { doc, writes };
}

test("themeToggle.init đọc mode từ cookie", () => {
  const { doc } = fakeDoc("a=1; theme=dark; b=2");
  const c = loadComponents({ env: { document: doc } }).themeToggle();
  c.init();
  assert.equal(c.mode, "dark");
});

test("themeToggle.cycle ghi cookie Domain=ngoclb.com (https), system ⇒ xoá cookie Max-Age=0", () => {
  const { doc, writes } = fakeDoc("");
  const location = { protocol: "https:", hostname: "work.ngoclb.com" };
  const c = loadComponents({ env: { document: doc, location } }).themeToggle();
  c.init();
  c.cycle(); // light
  assert.match(writes[0], /^theme=light; Path=\/; Max-Age=31536000; SameSite=Lax; Secure; Domain=ngoclb\.com$/);
  c.cycle(); // dark
  c.cycle(); // system
  assert.match(writes.at(-1), /^theme=; Path=\/; Max-Age=0; SameSite=Lax; Secure; Domain=ngoclb\.com$/);
});

test("themeToggle: localhost ⇒ không Domain, không Secure; cookie bị chặn ⇒ không ném", () => {
  const { doc, writes } = fakeDoc("");
  const c = loadComponents({ env: { document: doc, location: { protocol: "http:", hostname: "localhost" } } }).themeToggle();
  c.cycle();
  assert.equal(writes[0], "theme=light; Path=/; Max-Age=31536000; SameSite=Lax");
  const blocked = { documentElement: { dataset: {}, classList: { toggle() {} } }, addEventListener() {}, querySelectorAll: () => [], get cookie() { throw new Error("blocked"); }, set cookie(v) { throw new Error("blocked"); } };
  const b = loadComponents({ env: { document: blocked } }).themeToggle();
  assert.doesNotThrow(() => b.init());
  assert.doesNotThrow(() => b.cycle());
  assert.equal(b.mode, "light");
});

// Chạy script inline của theme-script.njk với document/localStorage/location giả.
function runThemeScript({ cookie = "", ls = {}, host = "blog.ngoclb.com", protocol = "https:", lsThrows = false, prefersDark = false } = {}) {
  const src = /<script>([\s\S]*?)<\/script>/.exec(readFileSync("src/_includes/partials/theme-script.njk", "utf8"))[1];
  const writes = [];
  const classes = new Set();
  const store = new Map(Object.entries(ls));
  const boom = () => {
    throw new Error("SecurityError");
  };
  const localStorage = lsThrows ? { getItem: boom, setItem: boom, removeItem: boom } : { getItem: (k) => store.get(k) ?? null, removeItem: (k) => store.delete(k) };
  const document = {
    documentElement: { dataset: {}, classList: { add: (c) => classes.add(c) } },
    get cookie() {
      return cookie;
    },
    set cookie(v) {
      writes.push(v);
    },
  };
  vm.runInNewContext(src, { document, localStorage, location: { hostname: host, protocol }, matchMedia: () => ({ matches: prefersDark }) });
  return { writes, classes, store };
}

test("theme-script: cookie dark ⇒ class dark; cookie light ⇒ không dark dù hệ thống tối", () => {
  assert.ok(runThemeScript({ cookie: "theme=dark" }).classes.has("dark"));
  assert.ok(!runThemeScript({ cookie: "theme=light", prefersDark: true }).classes.has("dark"));
  assert.ok(runThemeScript({ prefersDark: true }).classes.has("dark"));
});

test("theme-script: chỉ có localStorage.theme ⇒ ghi cookie Domain=ngoclb.com và xoá key cũ", () => {
  const r = runThemeScript({ ls: { theme: "dark" } });
  assert.equal(r.writes[0], "theme=dark; Path=/; Max-Age=31536000; SameSite=Lax; Secure; Domain=ngoclb.com");
  assert.ok(!r.store.has("theme"));
  assert.ok(r.classes.has("dark"));
});

test("theme-script: localhost ⇒ cookie không Domain/Secure; localStorage ném lỗi ⇒ không throw", () => {
  const r = runThemeScript({ ls: { theme: "light" }, host: "localhost", protocol: "http:" });
  assert.equal(r.writes[0], "theme=light; Path=/; Max-Age=31536000; SameSite=Lax");
  assert.doesNotThrow(() => runThemeScript({ lsThrows: true }));
});
