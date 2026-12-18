// Hub ngoclb.com — vanilla JS, không thư viện (constitution 1.2.0 II). Mỗi khối là một IIFE riêng, lỗi thì im lặng.

// ---- Canvas hình khối trôi chậm + parallax (ui-contract §3) ----
(function () {
  try {
    var canvas = document.querySelector(".decor-canvas");
    if (!canvas) return;
    var root = document.documentElement;
    var reduced = matchMedia("(prefers-reduced-motion: reduce)");
    var ctx = null, shapes = [], colors = [], W = 0, H = 0, dpr = 1;
    var raf = 0, last = 0, visible = true, started = false;
    var cx = 0, cy = 0, tx = 0, ty = 0; // parallax: hiện tại / đích, −1…1

    function rng(seed) { // mulberry32 — seed cố định ⇒ bố cục ổn định giữa các lần tải
      return function () {
        seed = (seed + 0x6d2b79f5) | 0;
        var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function readColors() {
      var cs = getComputedStyle(root), out = [];
      ["--color-primary-400", "--color-primary-500", "--color-accent-500", "--color-neutral-400"].forEach(function (n) {
        var v = cs.getPropertyValue(n).trim();
        if (v) out.push(v);
      });
      colors = out.length ? out : ["#5aa2ff"];
    }
    function size() {
      var w = innerWidth, h = innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      for (var i = 0; i < shapes.length; i++) { shapes[i].x *= w / (W || w); shapes[i].y *= h / (H || h); }
      W = w; H = h;
    }
    function build() {
      var r = rng(7), n = Math.max(8, Math.min(18, Math.round((W * H) / 90000)));
      shapes = [];
      for (var i = 0; i < n; i++) {
        var a = r() * 6.2832, v = 3 + r() * 9; // ≤ 12 px/s
        shapes.push({
          k: i % 4, x: r() * W, y: r() * H, s: 18 + r() * 44, d: 0.3 + r() * 0.7, c: i % 4,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: r() * 6.2832, va: (r() - 0.5) * 0.2, // ≤ ~6°/s
          o: 0.18 + r() * 0.17,
        });
      }
    }
    function draw(s) {
      var h = s.s / 2;
      ctx.globalAlpha = s.o;
      ctx.fillStyle = ctx.strokeStyle = colors[s.c % colors.length];
      ctx.lineWidth = 2;
      ctx.save();
      ctx.translate(s.x + cx * 24 * s.d, s.y + cy * 24 * s.d);
      ctx.rotate(s.a);
      ctx.beginPath();
      if (s.k === 0) { ctx.arc(0, 0, h, 0, 6.2832); ctx.fill(); }
      else if (s.k === 1) { ctx.roundRect ? ctx.roundRect(-h, -h, s.s, s.s, s.s / 5) : ctx.rect(-h, -h, s.s, s.s); ctx.stroke(); }
      else if (s.k === 2) { ctx.moveTo(0, -h); ctx.lineTo(h, h); ctx.lineTo(-h, h); ctx.closePath(); ctx.fill(); }
      else { ctx.arc(0, 0, h, 0.3, 4.4); ctx.stroke(); }
      ctx.restore();
    }
    function frame(t) {
      raf = 0;
      var dt = Math.min((t - (last || t)) / 1000, 0.1);
      last = t;
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (var i = 0; i < shapes.length; i++) {
        var s = shapes[i];
        s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt;
        if (s.x < -s.s) s.x = W + s.s; else if (s.x > W + s.s) s.x = -s.s;
        if (s.y < -s.s) s.y = H + s.s; else if (s.y > H + s.s) s.y = -s.s;
        draw(s);
      }
      canvas.classList.add("on");
      sync();
    }
    function sync() { // chạy khi hiện + trong màn hình + không reduced-motion; ngược lại huỷ rAF
      var run = started && visible && !document.hidden && !reduced.matches;
      if (run && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function start() {
      if (started || reduced.matches) return;
      ctx = canvas.getContext("2d");
      if (!ctx) return;
      readColors(); size(); build();
      started = true;
      sync();
    }
    function onReduced() {
      if (reduced.matches) { canvas.classList.remove("on"); sync(); }
      else { start(); sync(); }
    }

    addEventListener("themechange", readColors);
    addEventListener("resize", function () { if (started) size(); });
    document.addEventListener("visibilitychange", sync);
    if (reduced.addEventListener) reduced.addEventListener("change", onReduced);
    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; sync(); }).observe(canvas);
    }
    // Parallax: chuột (không cảm ứng) + độ nghiêng máy khi không cần xin quyền — không bao giờ gọi requestPermission.
    addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !W) return;
      tx = (e.clientX / W - 0.5) * 2; ty = (e.clientY / H - 0.5) * 2;
    });
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function") {
      addEventListener("deviceorientation", function (e) {
        if (e.gamma == null || e.beta == null) return;
        tx = Math.max(-1, Math.min(1, e.gamma / 30)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
      });
    }
    var boot = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(start, { timeout: 1500 }); };
    if (document.readyState === "complete") boot(); else addEventListener("load", boot);
  } catch (e) {}
})();

// ---- Nút đổi theme: system → light → dark → system, cookie `theme` dùng chung 4 site (data-model §6) ----
(function () {
  try {
    var btn = document.querySelector(".theme-toggle");
    if (!btn) return;
    var root = document.documentElement;
    var mq = matchMedia("(prefers-color-scheme: dark)");
    var m = /(?:^|; )theme=(light|dark)(?:;|$)/.exec(document.cookie || "");
    var mode = m ? m[1] : "system";

    function save(v) {
      try {
        var a = "; Path=/; SameSite=Lax";
        if (location.protocol === "https:") a += "; Secure";
        if (/(^|\.)ngoclb\.com$/.test(location.hostname)) a += "; Domain=ngoclb.com";
        document.cookie = v === "system" ? "theme=; Max-Age=0" + a : "theme=" + v + "; Max-Age=31536000" + a;
      } catch (e) {} // cookie bị chặn ⇒ chỉ đổi trong phiên
    }
    function apply() {
      var dark = mode === "dark" || (mode === "system" && mq.matches);
      root.classList.toggle("dark", dark);
      btn.setAttribute("aria-label", "Theme: " + mode);
      btn.setAttribute("data-mode", mode);
      window.dispatchEvent(new CustomEvent("themechange", { detail: { dark: dark } }));
    }
    btn.hidden = false;
    btn.addEventListener("click", function () {
      mode = mode === "system" ? "light" : mode === "light" ? "dark" : "system";
      save(mode);
      apply();
    });
    if (mq.addEventListener) mq.addEventListener("change", function () { if (mode === "system") apply(); });
    apply();
  } catch (e) {}
})();
