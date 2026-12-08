// Alpine components — script thường, không bundler (Constitution V).
document.addEventListener("alpine:init", () => {
  const root = document.documentElement;
  const mq = window.matchMedia("(prefers-color-scheme: dark)");

  Alpine.data("themeToggle", () => ({
    mode: "system",
    init() {
      this.mode = localStorage.getItem("theme") || "system";
      mq.addEventListener("change", () => this.apply());
    },
    apply() {
      const dark = this.mode === "dark" || (this.mode === "system" && mq.matches);
      root.classList.toggle("dark", dark);
    },
    cycle() {
      this.mode = { system: "light", light: "dark", dark: "system" }[this.mode];
      if (this.mode === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", this.mode);
      this.apply();
    },
    get label() {
      return { system: "Theme: system", light: "Theme: light", dark: "Theme: dark" }[this.mode];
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
      el.replaceChildren(iframe);
      iframe.focus();
    },
  }));

  Alpine.data("disqusLoader", () => ({
    loaded: false,
    init() {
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
    load() {
      if (this.loaded) return;
      this.loaded = true;
      const d = this.$root.dataset;
      window.disqus_config = function () {
        this.page.url = d.pageUrl; // không đặt page.identifier — giữ thread cũ theo URL
      };
      const s = document.createElement("script");
      s.src = `https://${d.shortname}.disqus.com/embed.js`;
      s.setAttribute("data-timestamp", String(Date.now()));
      document.body.appendChild(s);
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
