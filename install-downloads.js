/**
 * Resolve direct GitHub Release asset URLs for install buttons.
 * Release assets: zerofanity-<version>-firefox.xpi and zerofanity-<version>-chromium.zip
 */
(function (global) {
  var REPO = "zerofanity/extension";
  var API_LATEST = "https://api.github.com/repos/" + REPO + "/releases/latest";
  var API_RELEASES = "https://api.github.com/repos/" + REPO + "/releases?per_page=5";

  var DEFAULT_FIREFOX_PATTERN = /^zerofanity-.+-firefox\.xpi$/i;
  var DEFAULT_CHROMIUM_PATTERN = /^zerofanity-.+-chromium\.zip$/i;

  function patternsFromConfig(cfg) {
    var d = (cfg && cfg.downloads) || {};
    return {
      firefox: patternFromString(d.firefoxAssetPattern, DEFAULT_FIREFOX_PATTERN),
      chromium: patternFromString(d.chromiumAssetPattern, DEFAULT_CHROMIUM_PATTERN),
    };
  }

  function patternFromString(str, fallback) {
    if (str) {
      try {
        return new RegExp(str, "i");
      } catch (e) {
        return fallback;
      }
    }
    return fallback;
  }

  function fallbacksFromConfig(cfg) {
    var latest = (cfg && cfg.latestRelease) || "";
    return {
      firefox: latest,
      chromium: latest,
      firefoxFilename: "",
      chromiumFilename: "",
      directFirefox: false,
      directChromium: false,
    };
  }

  function isDirectAssetUrl(url) {
    if (!url) return false;
    return url.indexOf("/releases/download/") !== -1 || url.indexOf("githubusercontent.com") !== -1;
  }

  function findAssetByPattern(assets, pattern) {
    if (!assets || !assets.length || !pattern) return null;
    for (var i = 0; i < assets.length; i++) {
      var asset = assets[i];
      var name = asset.name || "";
      if (pattern.test(name)) {
        return {
          url: asset.browser_download_url,
          filename: name,
        };
      }
    }
    return null;
  }

  function constructedAssetUrl(tag, filename) {
    if (!tag || !filename) return null;
    return (
      "https://github.com/zerofanity/extension/releases/download/" +
      encodeURIComponent(tag) +
      "/" +
      encodeURIComponent(filename)
    );
  }

  function versionSlugCandidates(tag) {
    var tagStr = String(tag || "").trim();
    if (!tagStr) return [];
    var out = [tagStr];
    if (tagStr.charAt(0) === "v") out.push(tagStr.slice(1));
    else out.push("v" + tagStr);
    var seen = {};
    return out.filter(function (t) {
      if (seen[t]) return false;
      seen[t] = true;
      return true;
    });
  }

  function assetByExactName(assets, filename) {
    for (var i = 0; i < assets.length; i++) {
      if (assets[i].name === filename) {
        return { url: assets[i].browser_download_url, filename: filename };
      }
    }
    return null;
  }

  function findByConstructedNames(release, patterns) {
    var tag = release && release.tag_name;
    if (!tag) return { firefox: null, chromium: null };
    var assets = release.assets || [];
    var firefox = null;
    var chromium = null;
    var slugs = versionSlugCandidates(tag);

    for (var i = 0; i < slugs.length; i++) {
      var slug = slugs[i];
      if (!firefox) {
        var ffName = "zerofanity-" + slug + "-firefox.xpi";
        if (patterns.firefox.test(ffName)) {
          firefox = assetByExactName(assets, ffName) || {
            url: constructedAssetUrl(tag, ffName),
            filename: ffName,
          };
        }
      }
      if (!chromium) {
        var chName = "zerofanity-" + slug + "-chromium.zip";
        if (patterns.chromium.test(chName)) {
          chromium = assetByExactName(assets, chName) || {
            url: constructedAssetUrl(tag, chName),
            filename: chName,
          };
        }
      }
    }
    return { firefox: firefox, chromium: chromium };
  }

  function urlsFromRelease(release, cfg) {
    var base = fallbacksFromConfig(cfg);
    if (!release) return base;
    var patterns = patternsFromConfig(cfg);
    var assets = release.assets || [];

    var firefoxAsset = findAssetByPattern(assets, patterns.firefox);
    var chromiumAsset = findAssetByPattern(assets, patterns.chromium);

    if (!firefoxAsset || !chromiumAsset) {
      var constructed = findByConstructedNames(release, patterns);
      if (!firefoxAsset && constructed.firefox) firefoxAsset = constructed.firefox;
      if (!chromiumAsset && constructed.chromium) chromiumAsset = constructed.chromium;
    }

    return {
      firefox: firefoxAsset ? firefoxAsset.url : base.firefox,
      chromium: chromiumAsset ? chromiumAsset.url : base.chromium,
      firefoxFilename: firefoxAsset ? firefoxAsset.filename : "",
      chromiumFilename: chromiumAsset ? chromiumAsset.filename : "",
      directFirefox: firefoxAsset ? isDirectAssetUrl(firefoxAsset.url) : false,
      directChromium: chromiumAsset ? isDirectAssetUrl(chromiumAsset.url) : false,
    };
  }

  function fetchJson(url) {
    return fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
    }).then(function (response) {
      if (!response.ok) return null;
      return response.json();
    });
  }

  function fetchLatestReleaseData() {
    return fetchJson(API_LATEST).then(function (release) {
      if (release) return release;
      return fetchJson(API_RELEASES).then(function (list) {
        if (!list || !list.length) return null;
        return list[0];
      });
    });
  }

  function resolve(cfg) {
    var base = fallbacksFromConfig(cfg);
    return fetchLatestReleaseData()
      .then(function (release) {
        if (!release) return base;
        return urlsFromRelease(release, cfg);
      })
      .catch(function () {
        return base;
      });
  }

  function hrefForBrowser(browser, urls, cfg) {
    var u = urls || fallbacksFromConfig(cfg);
    if (!browser) return (cfg && cfg.latestRelease) || "";
    if (browser.id === "firefox") return u.firefox;
    if (browser.unsupported) return (cfg && cfg.latestRelease) || "";
    return u.chromium;
  }

  function filenameForBrowser(browser, urls, cfg) {
    var u = urls || fallbacksFromConfig(cfg);
    if (!browser) return "";
    if (browser.id === "firefox") return u.firefoxFilename || "";
    if (browser.unsupported) return "";
    return u.chromiumFilename || "";
  }

  function applyToAnchor(anchor, browser, urls, cfg) {
    if (!anchor || !browser) return;
    var href = hrefForBrowser(browser, urls, cfg);
    if (href) anchor.href = href;
    var filename = filenameForBrowser(browser, urls, cfg);
    if (filename && isDirectAssetUrl(href)) anchor.setAttribute("download", filename);
    else anchor.removeAttribute("download");
  }

  global.ZEROFANITY_INSTALL_DOWNLOADS = {
    resolve: resolve,
    hrefForBrowser: hrefForBrowser,
    filenameForBrowser: filenameForBrowser,
    applyToAnchor: applyToAnchor,
    fallbacksFromConfig: fallbacksFromConfig,
    isDirectAssetUrl: isDirectAssetUrl,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);