(function initInstallPage() {
  const cfg = globalThis.ZEROFANITY_INSTALL;
  const detectLib = globalThis.ZEROFANITY_INSTALL_DETECT;
  const downloadLib = globalThis.ZEROFANITY_INSTALL_DOWNLOADS;
  if (!cfg || !detectLib) return;

  let downloadUrls = downloadLib
    ? downloadLib.fallbacksFromConfig(cfg)
    : { firefox: cfg.latestRelease, chromium: cfg.latestRelease };
  let activeBrowserForDownloads = null;
  let downloadResolvePromise = null;

  const detectRoot = document.getElementById("installDetect");
  const detectInner = document.getElementById("installDetectInner");
  const installStepsRoot = document.getElementById("installBrowserSteps");
  let desktopGuideRoot = document.getElementById("installDesktopGuide");
  if (!desktopGuideRoot && detectRoot && detectRoot.parentNode) {
    desktopGuideRoot = document.createElement("section");
    desktopGuideRoot.id = "installDesktopGuide";
    desktopGuideRoot.className = "install-guide-section pane-card";
    desktopGuideRoot.setAttribute("aria-labelledby", "install-desktop-guide-heading");
    desktopGuideRoot.hidden = true;
    detectRoot.parentNode.insertBefore(
      desktopGuideRoot,
      installStepsRoot ? installStepsRoot.nextSibling : detectRoot.nextSibling
    );
  }
  if (!detectRoot || !detectInner) return;

  let androidContext = false;
  let iosContext = false;

  function clearDetectInner() {
    while (detectInner.firstChild) {
      detectInner.removeChild(detectInner.firstChild);
    }
  }

  function showDetectCard() {
    detectRoot.hidden = false;
    detectRoot.removeAttribute("hidden");
  }

  function findBrowserConfig(browserKey) {
    if (!browserKey) return null;
    for (const item of cfg.browsers) {
      if (item.id === browserKey) return item;
      if (item.detectIds && item.detectIds.indexOf(browserKey) !== -1) return item;
    }
    return null;
  }

  function isUnsupportedBrowser(browser) {
    return !!(browser && browser.unsupported);
  }

  function androidSupportedBrowserKey(browserKey) {
    return browserKey === "firefox" || browserKey === "edge";
  }

  function stepsForBrowser(browser) {
    if (androidContext && browser.androidSteps && browser.androidSteps.length) {
      return browser.androidSteps;
    }
    return browser.steps;
  }

  function buildStepsList(steps) {
    const ol = document.createElement("ol");
    ol.className = "install-steps";
    for (const step of steps) {
      const li = document.createElement("li");
      li.innerHTML = step;
      ol.appendChild(li);
    }
    return ol;
  }

  function buildSteps(browser) {
    return buildStepsList(stepsForBrowser(browser));
  }

  function downloadHrefForBrowser(browser) {
    if (downloadLib) return downloadLib.hrefForBrowser(browser, downloadUrls, cfg);
    if (!browser) return cfg.latestRelease;
    if (browser.id === "firefox") return downloadUrls.firefox || cfg.latestRelease;
    return downloadUrls.chromium || cfg.latestRelease;
  }

  function applyDownloadToAnchor(anchor, browser) {
    if (!anchor || !browser) return;
    if (downloadLib) {
      downloadLib.applyToAnchor(anchor, browser, downloadUrls, cfg);
      return;
    }
    anchor.href = downloadHrefForBrowser(browser);
  }

  function ensureDownloadsResolved() {
    if (!downloadLib || typeof downloadLib.resolve !== "function") {
      return Promise.resolve(downloadUrls);
    }
    if (!downloadResolvePromise) {
      downloadResolvePromise = downloadLib.resolve(cfg).then(function (urls) {
        downloadUrls = urls;
        return urls;
      });
    }
    return downloadResolvePromise;
  }

  function refreshAllDownloadLinks(browser) {
    if (!browser) return;
    applyDownloadToAnchor(detectInner.querySelector(".install-detect-download"), browser);
  }

  function bindDownloadsForBrowser(browser) {
    if (!browser) return ensureDownloadsResolved();
    return ensureDownloadsResolved().then(function () {
      refreshAllDownloadLinks(browser);
    });
  }

  function buildIOSNoticeElement() {
    const text = cfg.iosNotice;
    if (!text) return null;
    const p = document.createElement("p");
    p.className = "install-ios-notice";
    p.textContent = text;
    return p;
  }

  function hideInstallSteps() {
    if (!installStepsRoot) return;
    installStepsRoot.hidden = true;
    installStepsRoot.setAttribute("hidden", "");
    installStepsRoot.replaceChildren();
  }

  const INSTALL_STEPS_TITLE_ANDROID = "Installation steps (Android)";
  const INSTALL_STEPS_TITLE_DESKTOP = "Installation steps (desktop)";

  function appendInstallStepPanel(parent, panel, options) {
    const opts = options || {};
    const stacked = !!opts.stacked;
    const stepsPanel = document.createElement("div");
    stepsPanel.className = stacked
      ? "install-detect-steps install-detect-steps--stacked"
      : "install-detect-steps";

    if (stacked && panel.title) {
      const stepsTitle = document.createElement("h3");
      stepsTitle.className = "install-detect-steps-title";
      stepsTitle.textContent = panel.title;
      stepsPanel.appendChild(stepsTitle);
    }

    if (panel.lede) {
      const lede = document.createElement("p");
      lede.className = "install-chromium-lede";
      lede.innerHTML = panel.lede;
      stepsPanel.appendChild(lede);
    }

    stepsPanel.appendChild(buildStepsList(panel.steps));
    parent.appendChild(stepsPanel);
  }

  function renderInstallStepPanels(panels) {
    const list = (panels || []).filter(function (panel) {
      return panel && panel.steps && panel.steps.length;
    });
    if (!installStepsRoot || !list.length) {
      hideInstallSteps();
      return;
    }

    installStepsRoot.replaceChildren();

    const grouped = list.length > 1;
    if (!grouped) {
      const h2 = document.createElement("h2");
      h2.className = "install-chromium-title";
      h2.id = "install-steps-heading";
      h2.textContent = list[0].title || INSTALL_STEPS_TITLE_DESKTOP;
      installStepsRoot.appendChild(h2);
      appendInstallStepPanel(installStepsRoot, list[0], { stacked: false });
    } else {
      const h2 = document.createElement("h2");
      h2.className = "sr-only";
      h2.id = "install-steps-heading";
      h2.textContent = "Installation steps";
      installStepsRoot.appendChild(h2);
      for (const panel of list) {
        appendInstallStepPanel(installStepsRoot, panel, { stacked: true });
      }
    }

    installStepsRoot.hidden = false;
    installStepsRoot.removeAttribute("hidden");
  }

  function syncInstallStepsForBrowser(browser) {
    if (!browser) {
      hideInstallSteps();
      return;
    }

    const desktopBlock = desktopGuideBlockForBrowser(browser);
    const panels = [];

    if (androidContext && browser.androidSteps && browser.androidSteps.length) {
      panels.push({
        title: INSTALL_STEPS_TITLE_ANDROID,
        steps: browser.androidSteps,
      });
    }

    const desktopSteps =
      (desktopBlock && desktopBlock.steps) || browser.steps || [];
    if (desktopSteps.length) {
      panels.push({
        title: INSTALL_STEPS_TITLE_DESKTOP,
        steps: desktopSteps,
        lede: (desktopBlock && desktopBlock.lede) || null,
      });
    }

    renderInstallStepPanels(panels);
  }

  function buildQuickPick(activeId, onPick, options) {
    const opts = options || {};
    const onlyIds = opts.onlyIds;

    const wrap = document.createElement("div");
    wrap.className = "install-quick-pick";

    const label = document.createElement("p");
    label.className = "install-quick-pick-label";
    label.textContent = activeId
      ? "Wrong browser? Pick yours:"
      : "We couldn't detect your browser. Pick yours:";

    const row = document.createElement("div");
    row.className = "install-quick-pick-row";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Choose browser");

    for (const browser of cfg.browsers) {
      if (onlyIds && onlyIds.indexOf(browser.id) === -1) continue;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "install-quick-pick-btn";
      if (browser.id === activeId) btn.classList.add("is-active");
      btn.dataset.browserId = browser.id;
      btn.title = browser.shortName;
      btn.setAttribute("aria-label", browser.shortName);
      btn.setAttribute("aria-pressed", browser.id === activeId ? "true" : "false");

      const icon = document.createElement("img");
      icon.src = browser.icon;
      icon.width = 28;
      icon.height = 28;
      icon.alt = "";
      btn.appendChild(icon);

      btn.addEventListener("click", function () {
        detectLib.saveManualOverride(browser.id);
        onPick(browser.id, { manual: true });
      });

      row.appendChild(btn);
    }

    wrap.append(label, row);
    return wrap;
  }

  function renderUnsupported(browser, options) {
    const opts = options || {};

    showDetectCard();
    clearDetectInner();

    const iconWrap = document.createElement("div");
    iconWrap.className = "install-detect-icon-wrap";
    const icon = document.createElement("img");
    icon.className = "install-detect-icon";
    icon.src = browser.icon;
    icon.width = 80;
    icon.height = 80;
    icon.alt = "";
    iconWrap.appendChild(icon);

    const h2 = document.createElement("h2");
    h2.className = "install-detect-title";
    h2.id = "install-detect-heading";
    h2.textContent = browser.name;

    const notice = document.createElement("p");
    notice.className = "install-detect-sub";
    notice.textContent =
      browser.unsupportedMessage ||
      "This browser is not supported for ZerøFanity.";

    const actions = document.createElement("div");
    actions.className = "install-detect-actions";
    const firefox = findBrowserConfig("firefox");
    const chrome = findBrowserConfig("chrome");
    if (firefox) {
      const ffBtn = document.createElement("button");
      ffBtn.type = "button";
      ffBtn.className = "btn btn-primary";
      ffBtn.textContent = "Show Firefox install";
      ffBtn.addEventListener("click", function () {
        detectLib.saveManualOverride("firefox");
        applyDetection("firefox", { manual: true });
      });
      actions.appendChild(ffBtn);
    }
    if (chrome) {
      const chBtn = document.createElement("button");
      chBtn.type = "button";
      chBtn.className = "btn btn-ghost";
      chBtn.textContent = "Show Chrome install";
      chBtn.addEventListener("click", function () {
        detectLib.saveManualOverride("chrome");
        applyDetection("chrome", { manual: true });
      });
      actions.appendChild(chBtn);
    }

    detectInner.appendChild(iconWrap);
    detectInner.appendChild(h2);
    detectInner.appendChild(notice);
    if (iosContext) {
      const iosNote = buildIOSNoticeElement();
      if (iosNote) detectInner.appendChild(iosNote);
    }
    if (actions.childNodes.length) detectInner.appendChild(actions);
    detectInner.appendChild(buildQuickPick(browser.id, applyDetection));
    hideInstallSteps();
    hideAllDesktopGuides();
  }

  function setDesktopGuideVisible(visible) {
    if (!desktopGuideRoot) return;
    if (visible) {
      desktopGuideRoot.classList.add("is-open");
      desktopGuideRoot.hidden = false;
      desktopGuideRoot.removeAttribute("hidden");
    } else {
      desktopGuideRoot.classList.remove("is-open");
      desktopGuideRoot.hidden = true;
      desktopGuideRoot.setAttribute("hidden", "");
      desktopGuideRoot.replaceChildren();
    }
  }

  function hideAllDesktopGuides() {
    setDesktopGuideVisible(false);
  }

  function isChromiumDesktopBrowser(browser) {
    return (
      browser &&
      (browser.id === "chrome" || browser.id === "brave" || browser.id === "opera")
    );
  }

  function desktopGuideBlockForBrowser(browser) {
    if (!browser) return null;
    if (browser.id === "firefox") {
      return Object.assign({}, cfg.firefoxDesktop);
    }
    if (browser.id === "edge") {
      return Object.assign({}, cfg.edgeDesktop);
    }
    if (isChromiumDesktopBrowser(browser)) {
      const desktopKey = browser.id + "Desktop";
      if (cfg[desktopKey]) {
        return Object.assign({}, cfg[desktopKey]);
      }
      return {
        title: browser.name + " (desktop)",
        lede: (cfg.chromiumGeneral && cfg.chromiumGeneral.lede) || "",
        steps: browser.steps || [],
      };
    }
    return null;
  }

  function updateVisibleDesktopGuides(browser) {
    hideAllDesktopGuides();
  }

  function renderRecommended(browser, options) {
    const opts = options || {};
    activeBrowserForDownloads = browser.id;

    showDetectCard();
    clearDetectInner();

    const iconWrap = document.createElement("div");
    iconWrap.className = "install-detect-icon-wrap";
    const icon = document.createElement("img");
    icon.className = "install-detect-icon";
    icon.src = browser.icon;
    icon.width = 80;
    icon.height = 80;
    icon.alt = "";
    iconWrap.appendChild(icon);

    const h2 = document.createElement("h2");
    h2.className = "install-detect-title";
    h2.id = "install-detect-heading";
    h2.textContent = browser.name;

    const sub = document.createElement("p");
    sub.className = "install-detect-sub";
    if (iosContext) {
      sub.textContent =
        "Use a Mac or PC to install in desktop " +
        browser.shortName +
        ". iOS does not allow extensions in any browser.";
    } else {
      sub.textContent =
        androidContext && browser.androidAssetHint ? browser.androidAssetHint : browser.assetHint;
    }

    const actions = document.createElement("div");
    actions.className = "install-detect-actions";
    const primary = document.createElement("a");
    primary.className = "btn btn-primary install-detect-download";
    primary.target = "_blank";
    primary.rel = "noopener noreferrer";
    primary.textContent = "Download for " + browser.shortName;
    applyDownloadToAnchor(primary, browser);
    const secondary = document.createElement("a");
    secondary.className = "btn btn-ghost";
    secondary.href = cfg.releases;
    secondary.target = "_blank";
    secondary.rel = "noopener noreferrer";
    secondary.textContent = "All releases";
    actions.append(primary, secondary);

    detectInner.appendChild(iconWrap);
    detectInner.appendChild(h2);
    detectInner.appendChild(sub);
    if (iosContext) {
      const iosNote = buildIOSNoticeElement();
      if (iosNote) detectInner.appendChild(iosNote);
    }
    detectInner.appendChild(actions);
    detectInner.appendChild(buildQuickPick(browser.id, applyDetection));

    syncInstallStepsForBrowser(browser);
    updateVisibleDesktopGuides(browser);
    bindDownloadsForBrowser(browser);
  }

  function isAndroidContext() {
    return androidContext;
  }

  function renderAndroidGuidance() {
    activeBrowserForDownloads = "firefox";
    showDetectCard();
    clearDetectInner();

    const firefox = findBrowserConfig("firefox");
    const iconWrap = document.createElement("div");
    iconWrap.className = "install-detect-icon-wrap";
    if (firefox) {
      const icon = document.createElement("img");
      icon.className = "install-detect-icon";
      icon.src = firefox.icon;
      icon.width = 80;
      icon.height = 80;
      icon.alt = "";
      iconWrap.appendChild(icon);
    }

    const h2 = document.createElement("h2");
    h2.className = "install-detect-title";
    h2.id = "install-detect-heading";
    h2.textContent = "Switch to Firefox for Android";

    const lead = document.createElement("p");
    lead.className = "install-detect-sub install-android-lead";
    lead.textContent =
      "Chrome, Brave, Opera, and most Chromium browsers on Android cannot install extensions. We recommend Firefox for Android.";

    const actions = document.createElement("div");
    actions.className = "install-detect-actions";
    const ffAndroid = cfg.firefoxAndroid || {};
    const firefoxApp = document.createElement("a");
    firefoxApp.className = "btn btn-primary";
    firefoxApp.href = ffAndroid.url || "https://www.mozilla.org/firefox/browsers/mobile/android/";
    firefoxApp.target = "_blank";
    firefoxApp.rel = "noopener noreferrer";
    firefoxApp.textContent = ffAndroid.label || "Get Firefox for Android";

    actions.appendChild(firefoxApp);

    detectInner.appendChild(iconWrap);
    detectInner.appendChild(h2);
    detectInner.appendChild(lead);
    detectInner.appendChild(actions);
    detectInner.appendChild(buildQuickPick("firefox", applyDetection));

    const firefoxAndroid = (firefox && firefox.androidSteps) || [];
    const androidSteps = [
      "Install <strong>Firefox for Android</strong> from Mozilla (link above).",
    ].concat(firefoxAndroid);
    const panels = [
      { title: INSTALL_STEPS_TITLE_ANDROID, steps: androidSteps },
    ];
    if (cfg.firefoxDesktop && cfg.firefoxDesktop.steps && cfg.firefoxDesktop.steps.length) {
      panels.push({
        title: INSTALL_STEPS_TITLE_DESKTOP,
        steps: cfg.firefoxDesktop.steps,
        lede: cfg.firefoxDesktop.lede || null,
      });
    }
    renderInstallStepPanels(panels);
    updateVisibleDesktopGuides(firefox);
    if (firefox) bindDownloadsForBrowser(firefox);
  }

  function renderUndetected() {
    activeBrowserForDownloads = null;
    showDetectCard();
    clearDetectInner();

    const lead = document.createElement("p");
    lead.className = "install-detect-lead";
    lead.textContent =
      "ZerøFanity supports Firefox and Chromium-based desktop browsers. Safari is not supported yet.";

    if (iosContext) {
      const iosNote = buildIOSNoticeElement();
      if (iosNote) detectInner.appendChild(iosNote);
    }
    detectInner.appendChild(lead);
    detectInner.appendChild(buildQuickPick(null, applyDetection));
    hideInstallSteps();
    hideAllDesktopGuides();
  }

  function applyDetection(browserKey, options) {
    const opts = options || {};
    const manualPick = !!opts.manual;

    if (
      isAndroidContext() &&
      !manualPick &&
      !androidSupportedBrowserKey(browserKey)
    ) {
      renderAndroidGuidance();
      return;
    }

    const browser = findBrowserConfig(browserKey);
    if (!browser) {
      if (isAndroidContext()) {
        renderAndroidGuidance();
      } else {
        renderUndetected();
      }
      return;
    }

    if (isUnsupportedBrowser(browser) && !manualPick && isAndroidContext()) {
      renderAndroidGuidance();
      return;
    }

    if (isUnsupportedBrowser(browser)) {
      renderUnsupported(browser, opts);
      return;
    }

    renderRecommended(browser, opts);
  }

  function applySavedManualOverrideIfAny() {
    const manualKey =
      detectLib.readManualOverride && detectLib.readManualOverride();
    if (manualKey && findBrowserConfig(manualKey)) {
      applyDetection(manualKey, { manual: true });
      return true;
    }
    return false;
  }

  hideAllDesktopGuides();
  hideInstallSteps();
  renderUndetected();
  ensureDownloadsResolved();

  const boot = detectLib.resolveInstallEnvironment
    ? detectLib.resolveInstallEnvironment()
    : detectLib.resolveAndroidContext
      ? detectLib.resolveAndroidContext().then(function (android) {
          return detectLib.resolveBrowserId().then(function (browserKey) {
            return {
              android: android,
              firefoxOnAndroid: detectLib.isFirefoxOnAndroidUA(navigator.userAgent),
              edgeOnAndroid: detectLib.isEdgeOnAndroidUA && detectLib.isEdgeOnAndroidUA(navigator.userAgent),
              browserKey: browserKey,
            };
          });
        })
      : Promise.resolve({
          android: false,
          firefoxOnAndroid: false,
          browserKey: null,
        });

  Promise.race([
    boot,
    new Promise(function (_, reject) {
      setTimeout(function () {
        reject(new Error("install-detect-timeout"));
      }, 8000);
    }),
  ])
    .then(function (env) {
      androidContext = !!env.android;
      iosContext = !!env.ios;

      if (applySavedManualOverrideIfAny()) {
        return;
      }

      if (env.android) {
        if (env.edgeOnAndroid) {
          applyDetection("edge", { manual: false });
          return;
        }
        if (env.firefoxOnAndroid) {
          applyDetection("firefox", { manual: false });
          return;
        }
        renderAndroidGuidance();
        return;
      }

      if (env.browserKey && findBrowserConfig(env.browserKey)) {
        applyDetection(env.browserKey, { manual: false });
        return;
      }

      renderUndetected();
    })
    .catch(function () {
      renderUndetected();
    });
})();