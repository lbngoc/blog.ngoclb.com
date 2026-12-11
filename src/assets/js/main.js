// Alpine components — script thường, không bundler (Constitution V).
document.addEventListener("alpine:init", () => {
  const root = document.documentElement;
  const mq = window.matchMedia("(prefers-color-scheme: dark)");

  Alpine.data("themeToggle", () => ({
    mode: "system",
    init() {
      try {
        this.mode = localStorage.getItem("theme") || "system";
      } catch {} // storage bị chặn (Safari "Block all cookies"): theo hệ thống, không nhớ
      mq.addEventListener("change", () => this.apply());
    },
    apply() {
      const dark = this.mode === "dark" || (this.mode === "system" && mq.matches);
      root.classList.toggle("dark", dark);
      window.dispatchEvent(new CustomEvent("themechange", { detail: { dark } }));
    },
    cycle() {
      this.mode = { system: "light", light: "dark", dark: "system" }[this.mode];
      try {
        if (this.mode === "system") localStorage.removeItem("theme");
        else localStorage.setItem("theme", this.mode);
      } catch {}
      this.apply();
    },
    get label() {
      return { system: "Theme: system", light: "Theme: light", dark: "Theme: dark" }[this.mode];
    },
  }));

  Alpine.data("viewToggle", () => ({
    mode: root.dataset.view === "list" ? "list" : "grid",
    toggle(next) {
      if (next === this.mode) return;
      // giữ vị trí đọc: nhớ card đầu tiên còn trong khung nhìn
      const cards = [...document.querySelectorAll("[data-listing] article")];
      const anchor = cards.find((c) => c.getBoundingClientRect().bottom > 0);
      const before = anchor?.getBoundingClientRect().top ?? 0;
      this.mode = next;
      if (next === "list") root.dataset.view = "list";
      else delete root.dataset.view;
      try {
        localStorage.setItem("view", next);
      } catch {}
      if (anchor) {
        requestAnimationFrame(() => {
          if (Math.abs(anchor.getBoundingClientRect().top - before) > 200) anchor.scrollIntoView({ block: "start" });
        });
      }
    },
  }));

  Alpine.data("carousel", () => ({
    index: 0,
    total: 0,
    ratios: {},
    get tall() {
      return (this.ratios[this.index] ?? 0) > 1.6;
    },
    get fullUrl() {
      return this.$refs.track.querySelectorAll("[data-slide]")[this.index]?.dataset.full ?? "#";
    },
    measure(i, img) {
      if (img.naturalWidth) this.ratios = { ...this.ratios, [i]: img.naturalHeight / img.naturalWidth };
    },
    init() {
      const track = this.$refs.track;
      const slides = [...track.querySelectorAll("[data-slide]")];
      this.total = slides.length;
      slides.forEach((s, i) => {
        const img = s.querySelector("img");
        if (img?.complete) this.measure(i, img);
      });
      const start = Math.min(Math.max(Number(this.$root.dataset.start) || 0, 0), Math.max(this.total - 1, 0));
      if (start > 0) {
        this.index = start;
        requestAnimationFrame(() => track.scrollTo({ left: start * track.clientWidth, behavior: "auto" }));
      }
      if (!("IntersectionObserver" in window)) return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) if (e.isIntersecting) this.index = slides.indexOf(e.target);
        },
        { root: track, threshold: 0.6 },
      );
      slides.forEach((s) => io.observe(s));
    },
    go(i) {
      const track = this.$refs.track;
      const slides = track.querySelectorAll("[data-slide]");
      if (i < 0 || i >= slides.length) return;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: reduced ? "auto" : "smooth" });
      this.index = i;
    },
    prev() {
      this.go(Math.max(0, this.index - 1));
    },
    next() {
      this.go(Math.min(this.total - 1, this.index + 1));
    },
  }));

  // Hộp thoại chi tiết project trên /portfolio/: fetch trang riêng, trích [data-project-detail], showModal + pushState.
  Alpine.data("projectDialog", () => {
    const cache = new Map();
    const fetchDetail = (url) => {
      if (!cache.has(url)) {
        const p = fetch(url)
          .then((r) => {
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return r.text();
          })
          .then((html) => {
            const node = new DOMParser().parseFromString(html, "text/html").querySelector("[data-project-detail]");
            if (!node) throw new Error("thiếu [data-project-detail]");
            return node;
          });
        p.catch(() => cache.delete(url));
        cache.set(url, p);
      }
      return cache.get(url);
    };
    let returnFocus = null;
    let prevTitle = "";
    return {
      prefetch(e) {
        const a = e.target.closest?.("[data-project-open]");
        if (a) fetchDetail(a.href).catch(() => {});
      },
      onClick(e) {
        const a = e.target.closest?.("[data-project-open]");
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        this.open(a.href, Number(a.dataset.index || 0), a);
      },
      async open(url, index = 0, trigger = null, push = true) {
        const dialog = this.$refs.dialog;
        try {
          const node = (await fetchDetail(url)).cloneNode(true);
          const car = node.matches('[x-data="carousel"]') ? node : node.querySelector('[x-data="carousel"]');
          if (car) car.dataset.start = String(index);
          dialog.toggleAttribute("data-nomedia", !car);
          if (!dialog.open) {
            returnFocus = trigger;
            prevTitle = document.title;
          }
          this.$refs.body.replaceChildren(node);
          if (!dialog.open) {
            dialog.showModal();
            dialog.addEventListener("keydown", this.onKey);
          }
          dialog.scrollTop = 0;
          root.style.overflow = "hidden";
          if (push) history.pushState({ project: url }, "", new URL(url).pathname);
          document.title = node.dataset.title || document.title;
        } catch {
          location.assign(url);
        }
      },
      onKey(e) {
        if (e.defaultPrevented || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        if (e.target.closest?.("input, textarea, [contenteditable]")) return;
        const el = e.currentTarget.querySelector('[x-data="carousel"]');
        if (!el) return;
        const c = Alpine.$data(el);
        if (e.key === "ArrowLeft") c.prev();
        else c.next();
        e.preventDefault();
      },
      close(fromPop = false) {
        const dialog = this.$refs.dialog;
        if (!dialog.open) return;
        dialog.removeEventListener("keydown", this.onKey);
        dialog.close();
        this.$refs.body.replaceChildren();
        root.style.overflow = "";
        if (prevTitle) document.title = prevTitle;
        returnFocus?.focus?.();
        returnFocus = null;
        if (!fromPop && history.state?.project) history.back();
      },
      onPop() {
        const open = this.$refs.dialog.open;
        if (open && !history.state?.project) this.close(true);
        else if (!open && history.state?.project) this.open(new URL(history.state.project, location.href).href, 0, null, false);
      },
      onBackdrop(e) {
        if (e.target === this.$refs.dialog) this.close();
      },
    };
  });

  // Thanh năm của timeline /portfolio/: đánh dấu năm đang xem, cuộn mượt khi bấm, đếm project theo bộ lọc.
  Alpine.data("yearSpy", () => ({
    count(year, active) {
      const sec = document.querySelector(`section[data-year="${year}"]`);
      if (!sec) return 0;
      return [...sec.querySelectorAll("[data-tech]")].filter((el) => active === "all" || el.dataset.tech.split("|").includes(active)).length;
    },
    jump(year) {
      const sec = document.getElementById(`y-${year}`);
      if (!sec) return;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      sec.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
      // replaceState với state hiện có, để không đụng history.state.project của projectDialog.
      history.replaceState(history.state, "", `#y-${year}`);
    },
    init() {
      const links = [...this.$root.querySelectorAll("a[data-year-link]")];
      const secs = [...document.querySelectorAll("section[data-year]")];
      if (!secs.length || !("IntersectionObserver" in window)) return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            links.forEach((a) => a.removeAttribute("aria-current"));
            links.find((a) => a.dataset.yearLink === e.target.dataset.year)?.setAttribute("aria-current", "true");
          }
        },
        { rootMargin: "-20% 0px -70% 0px" },
      );
      secs.forEach((s) => io.observe(s));
    },
  }));

  Alpine.data("tocSpy", () => ({
    init() {
      const links = [...this.$root.querySelectorAll('a[href^="#"]')];
      const map = new Map(links.map((a) => [decodeURIComponent(a.getAttribute("href").slice(1)), a]));
      const heads = [...document.querySelectorAll("article h2[id], article h3[id]")];
      if (!heads.length || !("IntersectionObserver" in window)) return;
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            links.forEach((a) => a.removeAttribute("aria-current"));
            map.get(e.target.id)?.setAttribute("aria-current", "true");
          }
        },
        { rootMargin: "0px 0px -70% 0px" },
      );
      heads.forEach((h) => io.observe(h));
    },
  }));

  Alpine.data("readingProgress", () => ({
    value: 0,
    ticking: false,
    init() {
      const onScroll = () => {
        if (this.ticking) return;
        this.ticking = true;
        requestAnimationFrame(() => {
          const el = document.querySelector("article");
          if (el) {
            const r = el.getBoundingClientRect();
            const total = r.height - window.innerHeight;
            this.value = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
            this.$refs.bar.style.transform = `scaleX(${this.value})`;
          }
          this.ticking = false;
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    },
    get percent() {
      return Math.round(this.value * 100);
    },
  }));

  Alpine.data("embedFacade", () => ({
    load() {
      const el = this.$root;
      const iframe = document.createElement("iframe");
      iframe.src = el.dataset.embed;
      iframe.title = el.dataset.title || "Embedded video";
      iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      iframe.allowFullscreen = true;
      iframe.className = "h-full w-full";
      if (el.dataset.height) el.style.height = `${Number(el.dataset.height) || 500}px`;
      el.replaceChildren(iframe);
      iframe.focus();
    },
  }));

  Alpine.data("commentsLoader", () => ({
    loaded: false,
    failed: false,
    blocked: false,
    init() {
      window.addEventListener("themechange", (e) => this.setTheme(e.detail.dark));
      if (!("IntersectionObserver" in window)) return;
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io.disconnect();
            this.load();
          }
        },
        { rootMargin: "400px" },
      );
      io.observe(this.$root);
    },
    themeName(dark) {
      return dark ? "noborder_dark" : "noborder_light";
    },
    load() {
      if (this.loaded) return;
      this.loaded = true;
      const d = this.$root.dataset;
      const allowed = (d.origins || "").split(",").filter(Boolean);
      if (!allowed.includes(location.origin) && !/^http:\/\/localhost:\d+$/.test(location.origin)) {
        this.blocked = true;
        this.failed = true;
        return;
      }
      const s = document.createElement("script");
      s.src = "https://giscus.app/client.js";
      s.async = true;
      s.crossOrigin = "anonymous";
      const attrs = {
        "data-repo": d.repo,
        "data-repo-id": d.repoId,
        "data-category": d.category,
        "data-category-id": d.categoryId,
        "data-mapping": d.mapping,
        "data-term": d.term,
        "data-strict": d.strict,
        "data-reactions-enabled": d.reactions,
        "data-emit-metadata": "0",
        "data-input-position": d.inputPosition,
        "data-lang": d.lang,
        "data-theme": this.themeName(root.classList.contains("dark")),
      };
      for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
      s.onerror = () => (this.failed = true);
      this.$refs.host.append(s);
      setTimeout(() => {
        if (!this.$refs.host.querySelector("iframe.giscus-frame")) this.failed = true;
      }, 10000);
    },
    setTheme(dark) {
      const frame = this.$refs.host?.querySelector("iframe.giscus-frame");
      frame?.contentWindow?.postMessage({ giscus: { setConfig: { theme: this.themeName(dark) } } }, "https://giscus.app");
    },
  }));

  Alpine.data("backToTop", () => ({
    show: false,
    init() {
      window.addEventListener("scroll", () => (this.show = window.scrollY > 600), { passive: true });
    },
    go() {
      window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    },
  }));

  Alpine.data("shareNative", () => ({
    canShare: !!navigator.share,
    async share() {
      try {
        await navigator.share({ title: document.title, url: location.href });
      } catch (e) {
        if (e?.name !== "AbortError") console.warn("[share]", e);
      }
    },
  }));

  Alpine.data("copyLink", () => ({
    copied: false,
    async copy() {
      try {
        await navigator.clipboard.writeText(location.href);
        this.copied = true;
        setTimeout(() => (this.copied = false), 2000);
      } catch {}
    },
  }));
});
