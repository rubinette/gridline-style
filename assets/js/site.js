// Gridline page behaviour: theme toggle, mobile navigation, docs navigation,
// copy buttons, on-this-page highlight. Every feature checks for its markup,
// so one file serves every template. Content stays usable without it.
(() => {
  const doc = document;
  const root = doc.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  // Theme toggle. The <head> snippet restores the stored choice before paint.
  const themeBtn = doc.querySelector(".theme-toggle");
  if (themeBtn) {
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const current = () => root.getAttribute("data-theme") || (dark.matches ? "dark" : "light");
    const sync = () => themeBtn.setAttribute("aria-pressed", String(current() === "dark"));
    themeBtn.hidden = false;
    sync();
    dark.addEventListener("change", sync);
    themeBtn.addEventListener("click", () => {
      const next = current() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("gridline-theme", next); } catch (e) {}
      sync();
    });
  }

  // A disclosure button that opens a panel (mobile site nav, docs nav).
  const disclose = (button, panel, wideQuery) => {
    if (!button || !panel) return;
    const setOpen = (open) => {
      button.setAttribute("aria-expanded", String(open));
      panel.dataset.open = String(open);
    };
    button.hidden = false;
    button.addEventListener("click", () => setOpen(button.getAttribute("aria-expanded") !== "true"));
    doc.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && panel.dataset.open === "true") { setOpen(false); button.focus(); }
    });
    if (wideQuery) matchMedia(wideQuery).addEventListener("change", (e) => { if (e.matches) setOpen(false); });
    return setOpen;
  };

  const menuBtn = doc.querySelector(".menu-toggle");
  const nav = doc.getElementById("site-nav");
  if (nav && nav.children.length) {
    const setOpen = disclose(menuBtn, nav, "(min-width: 821px)");
    if (setOpen) {
      const isOpen = () => nav.dataset.open === "true";
      // The menu comes before its button in the page, so Tab from the button
      // would skip it: move focus in on opening, and close once focus leaves.
      menuBtn.addEventListener("click", () => { if (isOpen()) nav.querySelector("a").focus(); });
      nav.addEventListener("focusout", (e) => {
        if (isOpen() && e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== menuBtn) setOpen(false);
      });
      doc.addEventListener("click", (e) => {
        if (isOpen() && !nav.contains(e.target) && !menuBtn.contains(e.target)) setOpen(false);
      });
    }
  }
  disclose(doc.querySelector(".docs-nav-toggle"), doc.getElementById("docs-nav-list"));

  // Copy buttons on code blocks.
  if (navigator.clipboard) {
    doc.querySelectorAll(".code-block").forEach((block) => {
      const btn = block.querySelector(".copy");
      // With line numbers in a table, the first <pre> holds the numbers.
      const code = block.querySelector(".lntd:last-child pre code") || block.querySelector("pre code") || block.querySelector("pre");
      if (!btn || !code) return;
      const label = btn.textContent;
      btn.hidden = false;
      btn.setAttribute("aria-live", "polite"); // screen readers hear "Copied
      btn.addEventListener("click", async () => {
        try {
          const copy = code.cloneNode(true);
          copy.querySelectorAll(".ln").forEach((n) => n.remove());
          await navigator.clipboard.writeText(copy.textContent.replace(/\n$/, ""));
          btn.textContent = btn.dataset.done || label;
          setTimeout(() => { btn.textContent = label; }, 1600);
        } catch (e) {}
      });
    });
  }

  // Wide tables and diagrams scroll sideways; a scroll box that overflows
  // must be reachable by keyboard (WCAG 2.1.1), so give it a tab stop.
  const scrollers = [...doc.querySelectorAll(".table-wrap, .prose .mermaid")];
  if (scrollers.length) {
    const sync = () => scrollers.forEach((el) => {
      if (el.scrollWidth > el.clientWidth + 1) el.setAttribute("tabindex", "0");
      else if (el.getAttribute("tabindex") === "0") el.removeAttribute("tabindex");
    });
    sync();
    addEventListener("resize", sync, { passive: true });
  }

  // The header draws the diamonds for a band's outer rails (.header-rails).
  // Those rails end with the band, so once it has scrolled up under the header
  // the diamonds would float on empty canvas: hide them until it comes back.
  const header = doc.querySelector(".site-header");
  const band = doc.querySelector(".band");
  if (header && band && header.querySelector(".header-rails") && "IntersectionObserver" in window) {
    let io = null;
    const watch = () => {
      if (io) io.disconnect();
      const h = Math.round(header.getBoundingClientRect().height);
      io = new IntersectionObserver(([entry]) => {
        header.classList.toggle("past-band", !entry.isIntersecting);
      }, { rootMargin: `-${h}px 0px 0px 0px` });
      io.observe(band);
    };
    watch();
    addEventListener("resize", watch, { passive: true });
  }

  // Highlight the current section in an on-this-page rail: the last heading
  // above the upper third of the window, whichever way the reader got there.
  const toc = [...doc.querySelectorAll(".toc-aside a[href^='#']")]
    .map((link) => ({ link, heading: doc.getElementById(decodeURIComponent(link.hash.slice(1))) }))
    .filter((item) => item.heading);
  if (toc.length) {
    let active = null;
    let queued = false;
    const update = () => {
      queued = false;
      const passed = toc.filter(({ heading }) => heading.getBoundingClientRect().top < innerHeight * 0.3);
      const next = passed.length ? passed[passed.length - 1].link : null;
      if (next === active) return;
      if (active) active.removeAttribute("aria-current");
      if (next) next.setAttribute("aria-current", "true");
      active = next;
    };
    const queue = () => {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    };
    update();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue, { passive: true });
  }
})();
