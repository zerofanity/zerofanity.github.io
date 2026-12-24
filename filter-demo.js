(function initFilterCompare() {
  const root = document.getElementById("filterCompare");
  if (!root) return;

  const offPane = root.querySelector(".filter-demo-pane-off");
  const onPane = root.querySelector(".filter-demo-pane-on");
  const enabledToggle = document.getElementById("filterEnabledToggle");
  const labelOff = document.getElementById("filterEnabledLabelOff");
  const labelOn = document.getElementById("filterEnabledLabelOn");
  const modeButtons = document.querySelectorAll(".filter-demo-mode-btn");
  const modeRow = document.querySelector(".filter-demo-mode");
  const variants = root.querySelectorAll(".filter-demo-on-variant");

  const demoGuestSuffixes = [
    Math.floor(100000 + Math.random() * 900000),
    Math.floor(100000 + Math.random() * 900000),
    Math.floor(100000 + Math.random() * 900000),
  ];

  function assignDemoGuestNames() {
    document.querySelectorAll(".filter-demo-posts").forEach(function (list) {
      const posts = list.querySelectorAll(".filter-demo-post");
      posts.forEach(function (post, index) {
        if (index >= demoGuestSuffixes.length) return;
        const meta = post.querySelector(".filter-demo-meta");
        if (!meta) return;
        const parts = meta.textContent.split("·");
        const timePart = parts.length > 1 ? parts.slice(1).join("·").trim() : "";
        meta.textContent = "Guest" + demoGuestSuffixes[index] + (timePart ? " · " + timePart : "");
      });
    });
  }

  function setFilterEnabled(enabled) {
    const on = !!enabled;
    root.dataset.filterEnabled = on ? "true" : "false";
    if (offPane) {
      offPane.hidden = on;
    }
    if (onPane) {
      onPane.hidden = !on;
    }
    if (enabledToggle) {
      enabledToggle.setAttribute("aria-checked", on ? "true" : "false");
    }
    if (labelOff) {
      labelOff.classList.toggle("is-active", !on);
    }
    if (labelOn) {
      labelOn.classList.toggle("is-active", on);
    }
    if (modeRow) {
      modeRow.classList.toggle("is-disabled", !on);
    }
  }

  function setFilterMode(mode) {
    if (mode !== "remove" && mode !== "bleep") return;
    root.dataset.filterMode = mode;
    modeButtons.forEach(function (btn) {
      const selected = btn.dataset.filterMode === mode;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
    });
    variants.forEach(function (variant) {
      const show = variant.dataset.variant === mode;
      variant.hidden = !show;
    });
  }

  if (enabledToggle) {
    enabledToggle.addEventListener("click", function () {
      setFilterEnabled(enabledToggle.getAttribute("aria-checked") !== "true");
    });
  }

  modeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setFilterMode(btn.dataset.filterMode);
    });
  });

  assignDemoGuestNames();
  setFilterMode("remove");
  setFilterEnabled(false);
})();