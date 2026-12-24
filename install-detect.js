/**
 * Browser detection for the install page (pure helpers + async resolve).
 */
(function (global) {
  var MANUAL_KEY = "zerofanity-install-browser-manual";
  var sessionManualId = null;

  try {
    global.localStorage.removeItem(MANUAL_KEY);
  } catch (e) {}

  function brandNames(brands) {
    if (!brands || !brands.length) return [];
    return brands.map(function (b) {
      if (typeof b === "string") return b.toLowerCase();
      return String(b.brand || "").toLowerCase();
    });
  }

  function detectFromBrands(brands) {
    var names = brandNames(brands);
    if (!names.length) return null;

    if (names.some(function (n) { return n.indexOf("microsoft edge") !== -1; })) return "edge";
    if (names.some(function (n) { return n.indexOf("opera") !== -1; })) return "opera";
    if (names.some(function (n) { return n.indexOf("brave") !== -1; })) return "brave";
    if (names.some(function (n) { return n.indexOf("google chrome") !== -1; })) return "chrome";
    if (names.some(function (n) { return n.indexOf("chromium") !== -1; })) return "chrome";
    return null;
  }

  function isSafariUA(ua, vendor) {
    if (!ua) return false;
    if (/Firefox|FxiOS|Chrome|CriOS|Chromium|Edg\/|EdgiOS|EdgA|OPR\/|Opera\/|OPT\/|Brave/i.test(ua)) {
      return false;
    }
    if (!/Safari/i.test(ua)) return false;
    if (vendor && /Apple/i.test(vendor)) return true;
    return /Version\/\d+/i.test(ua);
  }

  function isAndroidUA(ua) {
    return /Android/i.test(ua || "");
  }

  function isIOSUA(ua) {
    ua = ua || "";
    if (/iPad|iPhone|iPod/i.test(ua)) return true;
    if (/Macintosh/i.test(ua) && /Mobile/i.test(ua)) return true;
    return false;
  }

  function isIOSDeviceSync(nav) {
    nav = nav || global.navigator;
    return isIOSUA((nav && nav.userAgent) || "");
  }

  function isFirefoxOnAndroidUA(ua) {
    ua = ua || "";
    return isAndroidUA(ua) && /Firefox\//i.test(ua) && !/Seamonkey|Waterfox/i.test(ua);
  }

  function isEdgeOnAndroidUA(ua) {
    ua = ua || "";
    if (/EdgiOS/i.test(ua)) return false;
    if (/EdgA\//i.test(ua)) return true;
    if (!isAndroidUA(ua)) return false;
    if (/Edg\//i.test(ua) && /Mobile/i.test(ua)) return true;
    return false;
  }

  function isLikelyAndroidFromUaHeuristics(ua) {
    ua = ua || "";
    return /Android/i.test(ua);
  }

  function isAndroidDeviceSync(nav) {
    nav = nav || global.navigator;
    var ua = (nav && nav.userAgent) || "";
    if (isAndroidUA(ua)) return true;
    var uad = nav && nav.userAgentData;
    if (uad && /Android/i.test(uad.platform || "")) return true;
    return false;
  }

  function isAndroidDevice(nav) {
    return isAndroidDeviceSync(nav);
  }

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise(function (resolve) {
        setTimeout(function () {
          resolve(null);
        }, ms);
      }),
    ]);
  }

  function readQueryAndroidOverride() {
    try {
      var params = new URLSearchParams(global.location.search);
      var flag = params.get("android");
      if (flag === "1" || flag === "true") return true;
      if (flag === "0" || flag === "false") return false;
    } catch (e) {}
    return null;
  }

  function resolveAndroidContext(nav) {
    nav = nav || global.navigator;
    var query = readQueryAndroidOverride();
    if (query === true) return Promise.resolve(true);
    if (query === false) return Promise.resolve(false);

    if (isAndroidDeviceSync(nav)) return Promise.resolve(true);

    var uad = nav && nav.userAgentData;
    if (!uad || typeof uad.getHighEntropyValues !== "function") {
      return Promise.resolve(false);
    }

    return withTimeout(
      uad
        .getHighEntropyValues(["platform", "mobile", "architecture"])
        .then(function (values) {
          return /Android/i.test(values.platform || "");
        })
        .catch(function () {
          return false;
        }),
      2500
    ).then(function (result) {
      return result === null ? false : !!result;
    });
  }

  function detectFromUA(ua, vendor) {
    ua = ua || "";
    vendor = vendor || "";

    if (isFirefoxOnAndroidUA(ua) || (isAndroidUA(ua) && /Gecko\//i.test(ua) && /Firefox/i.test(ua))) {
      return { id: "firefox", chromium: false, android: true };
    }

    if (isEdgeOnAndroidUA(ua)) {
      return { id: "edge", chromium: false, android: true };
    }

    if ((isAndroidUA(ua) || isLikelyAndroidFromUaHeuristics(ua)) && !isFirefoxOnAndroidUA(ua) && !isEdgeOnAndroidUA(ua)) {
      return { id: null, chromium: false, android: true, unsupportedMobile: true };
    }

    if (/FxiOS\//i.test(ua) || (/Firefox\//i.test(ua) && !/Seamonkey|Waterfox/i.test(ua))) {
      return { id: "firefox", chromium: false };
    }

    if (/EdgiOS\/|EdgA\/|Edg\//i.test(ua)) {
      return { id: "edge", chromium: false };
    }

    if (/OPR\/|Opera\/|OPT\//i.test(ua)) {
      return { id: "opera", chromium: false };
    }

    if (/Brave/i.test(ua)) {
      return { id: "brave", chromium: false };
    }

    if (/Vivaldi/i.test(ua)) {
      return { id: "chrome", chromium: false };
    }

    var hasChromiumToken =
      /Chrome|CriOS|Chromium/i.test(ua) && !/Edg\/|EdgiOS|EdgA|OPR\/|Opera\/|OPT\//i.test(ua);

    if (hasChromiumToken) {
      return { id: null, chromium: true };
    }

    if (isSafariUA(ua, vendor)) {
      return { id: null, chromium: false, safari: true };
    }

    if (/AppleWebKit/i.test(ua) && /Google Inc\.?$/i.test(vendor)) {
      return { id: null, chromium: true };
    }

    return { id: null, chromium: false };
  }

  function readQueryOverride() {
    try {
      var params = new URLSearchParams(global.location.search);
      return params.get("browser");
    } catch (e) {
      return null;
    }
  }

  function readManualOverride() {
    return sessionManualId;
  }

  function saveManualOverride(id) {
    sessionManualId = id || null;
  }

  function readLowEntropyHints(nav) {
    if (!nav.userAgentData || !nav.userAgentData.brands) return null;
    return detectFromBrands(nav.userAgentData.brands);
  }

  function readHighEntropyHints(nav) {
    if (!nav.userAgentData || typeof nav.userAgentData.getHighEntropyValues !== "function") {
      return Promise.resolve(null);
    }
    return withTimeout(
      nav.userAgentData
        .getHighEntropyValues(["brands", "fullVersionList"])
        .then(function (values) {
          return (
            detectFromBrands(values.fullVersionList) ||
            detectFromBrands(values.brands)
          );
        })
        .catch(function () {
          return null;
        }),
      2500
    );
  }

  function checkBrave(nav) {
    if (!nav.brave || typeof nav.brave.isBrave !== "function") {
      return Promise.resolve(false);
    }
    return nav.brave.isBrave().catch(function () {
      return false;
    });
  }

  function resolveChromiumFamily(nav) {
    var fromLow = readLowEntropyHints(nav);
    if (fromLow && fromLow !== "chrome") {
      return Promise.resolve(fromLow);
    }

    return Promise.all([checkBrave(nav), readHighEntropyHints(nav)]).then(function (parts) {
      if (parts[0]) return "brave";
      if (parts[1]) return parts[1];
      if (fromLow) return fromLow;
      return "chrome";
    });
  }

  function resolveBrowserId(options) {
    var opts = options || {};
    var nav = opts.navigator || global.navigator;
    var ignoreManual = !!opts.ignoreManual;

    var queryId = readQueryOverride();
    if (queryId) return Promise.resolve(queryId);

    if (!ignoreManual) {
      var manualId = readManualOverride();
      if (manualId) return Promise.resolve(manualId);
    }

    var ua = nav.userAgent || "";
    var vendor = nav.vendor || "";
    var uaResult = detectFromUA(ua, vendor);

    if (uaResult.safari) {
      return Promise.resolve("safari");
    }

    if (uaResult.unsupportedMobile) {
      return Promise.resolve(null);
    }

    if (uaResult.id) {
      return Promise.resolve(uaResult.id);
    }

    function androidAllowsDesktopBrowserId(id) {
      return id === "firefox" || id === "edge";
    }

    if (isAndroidDeviceSync(nav) && !androidAllowsDesktopBrowserId(uaResult.id) && !isFirefoxOnAndroidUA(ua) && !isEdgeOnAndroidUA(ua)) {
      return Promise.resolve(null);
    }

    if (uaResult.chromium) {
      return resolveAndroidContext(nav).then(function (android) {
        if (android && !isFirefoxOnAndroidUA(ua) && !isEdgeOnAndroidUA(ua)) return null;
        return resolveChromiumFamily(nav);
      });
    }

    return resolveAndroidContext(nav).then(function (android) {
      if (android && !isFirefoxOnAndroidUA(ua) && !isEdgeOnAndroidUA(ua)) return null;
      return readHighEntropyHints(nav);
    });
  }

  function resolveInstallEnvironment(options) {
    var nav = (options && options.navigator) || global.navigator;
  var ua = nav.userAgent || "";

    return resolveAndroidContext(nav).then(function (android) {
      var firefoxOnAndroid = isFirefoxOnAndroidUA(ua);
      var edgeOnAndroid = isEdgeOnAndroidUA(ua);
      return resolveBrowserId({ navigator: nav }).then(function (browserKey) {
        if (android) {
          if (edgeOnAndroid) browserKey = "edge";
          else if (firefoxOnAndroid) browserKey = "firefox";
        }
        return {
          android: android,
          ios: isIOSDeviceSync(nav),
          firefoxOnAndroid: firefoxOnAndroid,
          edgeOnAndroid: edgeOnAndroid,
          browserKey: browserKey,
        };
      });
    });
  }

  global.ZEROFANITY_INSTALL_DETECT = {
    MANUAL_KEY: MANUAL_KEY,
    detectFromUA: detectFromUA,
    detectFromBrands: detectFromBrands,
    resolveBrowserId: resolveBrowserId,
    resolveAndroidContext: resolveAndroidContext,
    resolveInstallEnvironment: resolveInstallEnvironment,
    saveManualOverride: saveManualOverride,
    readManualOverride: readManualOverride,
    isAndroidDevice: isAndroidDevice,
    isAndroidDeviceSync: isAndroidDeviceSync,
    isFirefoxOnAndroidUA: isFirefoxOnAndroidUA,
    isEdgeOnAndroidUA: isEdgeOnAndroidUA,
    isIOSDeviceSync: isIOSDeviceSync,
    isIOSUA: isIOSUA,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);