(function initNavToggle() {
  const cluster = document.querySelector(".nav-cluster");
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primaryNav");
  if (!cluster || !toggle || !nav) return;

  const sr = toggle.querySelector(".sr-only");
  const NAV_OPEN_KEY = "zerofanity-site-nav-open";
  const NAV_PILL_MIN_SCALE = 0.76;
  const desktopNavMq = window.matchMedia("(min-width: 768px)");
  let retractListener = null;
  let navResizeObserver = null;

  function isDesktopNavLayout() {
    return desktopNavMq.matches;
  }

  function applyDesktopNavLayout() {
    if (!isDesktopNavLayout()) {
      toggle.hidden = false;
      toggle.removeAttribute("aria-hidden");
      toggle.tabIndex = 0;
      const shouldOpen = localStorage.getItem(NAV_OPEN_KEY) === "1";
      setOpen(shouldOpen, { persist: false, animate: false });
      return;
    }

    if (retractListener) {
      nav.removeEventListener("transitionend", retractListener);
      retractListener = null;
    }
    cluster.classList.remove("is-closing", "is-instant");
    cluster.classList.add("is-open");
    nav.style.removeProperty("visibility");
    nav.style.removeProperty("--nav-pill-scale");
    nav.classList.remove("nav--scroll");
    syncOpenUi(true);
    toggle.hidden = true;
    toggle.setAttribute("aria-hidden", "true");
    toggle.tabIndex = -1;
  }

  function fitNavPills() {
    if (isDesktopNavLayout()) return;
    if (!cluster.classList.contains("is-open")) {
      nav.style.removeProperty("--nav-pill-scale");
      nav.classList.remove("nav--scroll");
      return;
    }

    nav.style.setProperty("--nav-pill-scale", "1");
    nav.classList.remove("nav--scroll");

    const available = nav.clientWidth;
    if (available <= 0) return;

    const needed = nav.scrollWidth;
    if (needed <= available + 1) return;

    let scale = available / needed;
    if (scale < NAV_PILL_MIN_SCALE) scale = NAV_PILL_MIN_SCALE;
    if (scale > 1) scale = 1;
    nav.style.setProperty("--nav-pill-scale", String(scale));

    if (nav.scrollWidth > nav.clientWidth + 1) {
      nav.classList.add("nav--scroll");
    }
  }

  function scheduleFitNavPills() {
    requestAnimationFrame(function () {
      fitNavPills();
      requestAnimationFrame(fitNavPills);
    });
  }

  function syncOpenUi(open) {
    toggle.setAttribute("aria-expanded", String(open));
    if (sr) sr.textContent = open ? "Close menu" : "Menu";
  }

  function setOpen(open, options) {
    if (isDesktopNavLayout()) return;
    const opts = options || {};
    const persist = opts.persist !== false;
    const animate = opts.animate !== false;

    if (retractListener) {
      nav.removeEventListener("transitionend", retractListener);
      retractListener = null;
    }

    cluster.classList.remove("is-closing", "is-instant");

    if (open) {
      nav.style.removeProperty("visibility");
      cluster.classList.add("is-open");
      syncOpenUi(true);
      if (persist) localStorage.setItem(NAV_OPEN_KEY, "1");
      scheduleFitNavPills();
      return;
    }

    cluster.classList.remove("is-open");
    nav.style.removeProperty("--nav-pill-scale");
    nav.classList.remove("nav--scroll");
    syncOpenUi(false);
    if (persist) localStorage.setItem(NAV_OPEN_KEY, "0");

    if (!animate) {
      cluster.classList.remove("is-closing");
      nav.style.visibility = "hidden";
      return;
    }

    cluster.classList.add("is-closing");

    if (window.scrollX !== 0) {
      window.scrollTo(0, window.scrollY);
    }

    retractListener = function onRetractEnd(e) {
      if (e.target !== nav) return;
      if (e.propertyName !== "transform") return;
      nav.removeEventListener("transitionend", retractListener);
      retractListener = null;
      cluster.classList.remove("is-closing");
      if (!cluster.classList.contains("is-open")) {
        nav.style.visibility = "hidden";
      }
    };

    nav.addEventListener("transitionend", retractListener);
  }

  if (isDesktopNavLayout()) {
    document.documentElement.classList.remove("nav-pref-open");
    applyDesktopNavLayout();
  } else {
    const shouldStartOpen =
      document.documentElement.classList.contains("nav-pref-open") ||
      localStorage.getItem(NAV_OPEN_KEY) === "1";

    if (shouldStartOpen) {
      cluster.classList.add("is-open", "is-instant");
      nav.style.removeProperty("visibility");
      syncOpenUi(true);
      scheduleFitNavPills();
    }

    document.documentElement.classList.remove("nav-pref-open");
    requestAnimationFrame(function () {
      cluster.classList.remove("is-instant");
      scheduleFitNavPills();
    });
  }

  if (typeof desktopNavMq.addEventListener === "function") {
    desktopNavMq.addEventListener("change", applyDesktopNavLayout);
  } else if (typeof desktopNavMq.addListener === "function") {
    desktopNavMq.addListener(applyDesktopNavLayout);
  }

  if (typeof ResizeObserver !== "undefined") {
    navResizeObserver = new ResizeObserver(function () {
      scheduleFitNavPills();
    });
    navResizeObserver.observe(cluster);
    navResizeObserver.observe(nav);
  }

  window.addEventListener("resize", scheduleFitNavPills, { passive: true });

  toggle.addEventListener("click", function () {
    setOpen(!cluster.classList.contains("is-open"));
  });

  document.querySelectorAll(".foot-linklist a, .nav a").forEach(function (link) {
    link.addEventListener("click", function () {
      localStorage.setItem(NAV_OPEN_KEY, cluster.classList.contains("is-open") ? "1" : "0");
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setOpen(false);
  });
})();

(function initSiteTheme() {
  const menu = document.getElementById("themeMenu");
  const trigger = document.getElementById("themeTrigger");
  const listbox = document.getElementById("themeListbox");
  const themeIcon = document.getElementById("themeIcon");
  const themeLabel = document.getElementById("themeLabel");
  const headThemeSeg = document.getElementById("headThemeSeg");
  const headThemeButtons = headThemeSeg
    ? Array.from(headThemeSeg.querySelectorAll(".head-theme-seg-btn"))
    : [];
  if (!menu || !trigger || !listbox) return;

  const THEME_ICONS = {
    system: "/icons/material/brightness_medium.svg",
    light: "/icons/material/light_mode.svg",
    dark: "/icons/material/dark_mode.svg",
  };
  const THEME_LABELS = {
    system: "Match system",
    light: "Light",
    dark: "Dark",
  };

  function options() {
    return Array.from(listbox.querySelectorAll(".theme-menu-option"));
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    if (themeIcon && THEME_ICONS[theme]) themeIcon.src = THEME_ICONS[theme];
    if (themeLabel && THEME_LABELS[theme]) themeLabel.textContent = THEME_LABELS[theme];
    if (headThemeSeg) headThemeSeg.dataset.active = theme;
    headThemeButtons.forEach(function (btn) {
      const selected = btn.dataset.theme === theme;
      btn.setAttribute("aria-pressed", String(selected));
    });
    options().forEach(function (opt) {
      const selected = opt.dataset.theme === theme;
      opt.setAttribute("aria-selected", String(selected));
      opt.classList.toggle("is-selected", selected);
    });
  }

  function setOpen(open) {
    menu.classList.toggle("is-open", open);
    trigger.setAttribute("aria-expanded", String(open));
    listbox.hidden = !open;
    if (open) {
      const current = listbox.querySelector(".theme-menu-option.is-selected");
      if (current) current.focus();
    }
  }

  function chooseTheme(theme, focusTarget) {
    localStorage.setItem("zerofanity-site-theme", theme);
    applyTheme(theme);
    setOpen(false);
    if (focusTarget && typeof focusTarget.focus === "function") {
      focusTarget.focus();
      return;
    }
    trigger.focus();
  }

  applyTheme(localStorage.getItem("zerofanity-site-theme") || "system");

  trigger.addEventListener("click", function (e) {
    e.stopPropagation();
    setOpen(!menu.classList.contains("is-open"));
  });

  trigger.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setOpen(true);
    }
  });

  listbox.addEventListener("click", function (e) {
    const option = e.target.closest(".theme-menu-option");
    if (!option) return;
    chooseTheme(option.dataset.theme, option);
  });

  headThemeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      chooseTheme(btn.dataset.theme, btn);
    });
  });

  if (headThemeSeg) {
    headThemeSeg.addEventListener("keydown", function (e) {
      const order = ["system", "light", "dark"];
      const current = document.documentElement.dataset.theme || "system";
      let index = order.indexOf(current);
      if (index < 0) index = 0;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        const next = Math.min(index + 1, order.length - 1);
        chooseTheme(order[next], headThemeButtons[next]);
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        const prev = Math.max(index - 1, 0);
        chooseTheme(order[prev], headThemeButtons[prev]);
      }
    });
  }

  listbox.addEventListener("keydown", function (e) {
    const opts = options();
    const index = opts.indexOf(document.activeElement);
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      trigger.focus();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = opts[Math.min(index + 1, opts.length - 1)];
      if (next) next.focus();
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = opts[Math.max(index - 1, 0)];
      if (prev) prev.focus();
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const option = document.activeElement;
      if (option && option.classList.contains("theme-menu-option")) {
        chooseTheme(option.dataset.theme);
      }
    }
  });

  document.addEventListener("click", function (e) {
    if (menu.classList.contains("is-open") && !menu.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("is-open")) {
      setOpen(false);
      trigger.focus();
    }
  });
})();