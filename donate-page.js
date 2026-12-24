(function initDonatePage() {
  const cfg = globalThis.ZEROFANITY_SUPPORT;
  if (!cfg) return;

  const intro = document.getElementById("donateIntro");
  const list = document.getElementById("supportLinkList");

  if (intro) intro.textContent = cfg.intro;

  if (list && Array.isArray(cfg.links)) {
    list.replaceChildren();
    for (const item of cfg.links) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      const label = document.createElement("span");
      label.className = "link-label";
      label.textContent = item.label;
      const hint = document.createElement("span");
      hint.className = "link-hint";
      hint.textContent = item.hint;
      a.append(label, hint);
      li.appendChild(a);
      list.appendChild(li);
    }
  }
})();