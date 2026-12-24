/**
 * Install page targets — keep download paths aligned with GitHub Releases assets.
 */
(function buildInstallConfig() {
  const RELEASES = "<strong>GitHub Releases</strong>";

  const EDGE_DESKTOP_OPTIONAL =
    "<strong>Optional but recommended:</strong> Use Edge to download <strong>Firefox</strong> or <strong>Brave</strong>, then follow those instructions instead.";

  function chromiumDesktopSteps(scheme, extraFirstStep) {
    const steps = [
      "Download the latest <strong>Chromium</strong> release archive from " +
        RELEASES +
        " and unzip it.",
      "Open <code>" +
        scheme +
        "://extensions</code>, turn on <strong>Developer mode</strong>, then click <strong>Load unpacked</strong>.",
      "Select the extension’s <code>src/</code> folder inside the unzipped release.",
    ];
    if (extraFirstStep) steps.unshift(extraFirstStep);
    return steps;
  }

  const FIREFOX_DESKTOP_STEPS = [
    "Download the latest <strong>Firefox</strong> <code>.xpi</code> from " + RELEASES + ".",
    "Open <code>about:addons</code>, open the gear menu, then choose <strong>Install Add-on From File…</strong> and select the <code>.xpi</code>.",
    "For development, open <code>about:debugging</code> → <strong>This Firefox</strong> → <strong>Load Temporary Add-on…</strong> and choose <code>src/manifest.json</code> from the repo.",
  ];

  const FIREFOX_ANDROID_STEPS = [
    "Download the latest <strong>Firefox</strong> <code>.xpi</code> from " + RELEASES + ".",
    "In <strong>Firefox for Android</strong>, open the download and confirm install when prompted, or use Firefox’s add-on flow for local <code>.xpi</code> files.",
    "Turn on ZerøFanity from Firefox’s add-ons menu if it does not start automatically.",
  ];

  const EDGE_ANDROID_STEPS = [
    "Download the latest <strong>Chromium</strong> release archive from " + RELEASES + " and unzip it.",
    "In <strong>Microsoft Edge for Android</strong>, open the menu and choose <strong>Extensions</strong>.",
    "Install ZerøFanity using Edge’s Android extension support (Chrome and Brave on Android do not support extensions).",
  ];

  const EDGE_DESKTOP_STEPS = chromiumDesktopSteps("edge", EDGE_DESKTOP_OPTIONAL);

  const CHROME_DESKTOP_STEPS = chromiumDesktopSteps("chrome");
  const BRAVE_DESKTOP_STEPS = chromiumDesktopSteps("brave");
  const OPERA_DESKTOP_STEPS = chromiumDesktopSteps("opera");

  const CHROMIUM_GENERAL_STEPS = [
    "Download the latest <strong>Chromium</strong> release archive from " + RELEASES + " and unzip it.",
    "Open your browser’s extensions page (for example <code>chrome://extensions</code>, <code>brave://extensions</code>, or <code>opera://extensions</code>).",
    "Turn on <strong>Developer mode</strong>, click <strong>Load unpacked</strong>, and select the extension’s <code>src/</code> folder inside the unzipped release.",
  ];

  const ZEROFANITY_INSTALL = {
    github: "https://github.com/zerofanity/extension",
    releases: "https://github.com/zerofanity/extension/releases",
    latestRelease: "https://github.com/zerofanity/extension/releases/latest",
    /**
     * Release attachment names (install-downloads.js matches via GitHub Releases API):
     * zerofanity-<version>-firefox.xpi, zerofanity-<version>-chromium.zip
     */
    downloads: {
      firefoxAssetPattern: "^zerofanity-.+-firefox\\.xpi$",
      chromiumAssetPattern: "^zerofanity-.+-chromium\\.zip$",
    },
    iosNotice:
      "Firefox, Chrome, Edge, Brave, Opera, and Safari on iPhone and iPad cannot install browser extensions. Install ZerøFanity on a desktop computer, or on Android with Firefox or Edge, using the steps below.",
    firefoxAndroid: {
      url: "https://www.mozilla.org/firefox/browsers/mobile/android/",
      label: "Get Firefox for Android",
    },
    browsers: [
      {
        id: "firefox",
        detectIds: ["firefox"],
        name: "Mozilla Firefox",
        shortName: "Firefox",
        icon: "/icons/browsers/firefox.svg",
        assetHint: "Firefox .xpi from Releases",
        androidAssetHint: "Firefox .xpi from Releases (Firefox for Android)",
        androidSteps: FIREFOX_ANDROID_STEPS,
        steps: FIREFOX_DESKTOP_STEPS,
      },
      {
        id: "brave",
        detectIds: ["brave"],
        name: "Brave",
        shortName: "Brave",
        icon: "/icons/browsers/brave.svg",
        assetHint: "Chromium build (.zip) from Releases",
        steps: BRAVE_DESKTOP_STEPS,
      },
      {
        id: "opera",
        detectIds: ["opera"],
        name: "Opera",
        shortName: "Opera",
        icon: "/icons/browsers/opera.svg",
        assetHint: "Chromium build (.zip) from Releases",
        steps: OPERA_DESKTOP_STEPS,
      },
      {
        id: "chrome",
        detectIds: ["chrome", "chromium"],
        name: "Google Chrome",
        shortName: "Chrome",
        icon: "/icons/browsers/chrome.svg",
        assetHint: "Chromium build (.zip) from Releases",
        steps: CHROME_DESKTOP_STEPS,
      },
      {
        id: "edge",
        detectIds: ["edge"],
        name: "Microsoft Edge",
        shortName: "Edge",
        icon: "/icons/browsers/edge.svg",
        assetHint: "Chromium build (.zip) from Releases",
        androidAssetHint: "Chromium build for Microsoft Edge on Android",
        steps: EDGE_DESKTOP_STEPS,
        androidSteps: EDGE_ANDROID_STEPS,
      },
      {
        id: "safari",
        detectIds: ["safari"],
        name: "Apple Safari",
        shortName: "Safari",
        icon: "/icons/browsers/safari.svg",
        unsupported: true,
        assetHint: "Safari is not supported",
        unsupportedMessage:
          "ZerøFanity does not run on Safari, and support is unlikely to ever be added.",
      },
    ],
    firefoxDesktop: {
      lede:
        "Install the signed <code>.xpi</code> from GitHub Releases—no store approval required for local installs.",
      steps: FIREFOX_DESKTOP_STEPS,
    },
    edgeDesktop: {
      steps: EDGE_DESKTOP_STEPS,
    },
    chromeDesktop: {
      steps: CHROME_DESKTOP_STEPS,
    },
    braveDesktop: {
      steps: BRAVE_DESKTOP_STEPS,
    },
    operaDesktop: {
      steps: OPERA_DESKTOP_STEPS,
    },
    chromiumGeneral: {
      title: "Other Chromium-based browsers",
      lede:
        "Chrome, Brave, Opera, Vivaldi, Arc, Sidekick, and most other Chromium desktop browsers can install the same Chromium build from Releases.",
      steps: CHROMIUM_GENERAL_STEPS,
    },
  };

  if (typeof globalThis !== "undefined") {
    globalThis.ZEROFANITY_INSTALL = ZEROFANITY_INSTALL;
  }
})();