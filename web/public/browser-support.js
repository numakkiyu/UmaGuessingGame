(function () {
  "use strict";

  // Keep this entry in ES5 so unsupported browsers can still show the notice.
  var ua = navigator.userAgent || "";
  var appleMobile = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var match;
  var supported = true;
  if (/MSIE|Trident\//.test(ua) || /Edge\//.test(ua)) {
    supported = false;
  } else if (appleMobile) {
    match = /OS (\d+)[_.](\d+)/.exec(ua) || /Version\/(\d+)\.(\d+)/.exec(ua);
    supported = !!match && (Number(match[1]) > 17 || (Number(match[1]) === 17 && Number(match[2]) >= 4));
  } else if ((match = /Edg(?:A|iOS)?\/(\d+)/.exec(ua))) {
    supported = Number(match[1]) >= 111;
  } else if ((match = /(?:Chrome|Chromium)\/(\d+)/.exec(ua))) {
    supported = Number(match[1]) >= 111;
  } else if ((match = /Firefox\/(\d+)/.exec(ua))) {
    supported = Number(match[1]) >= 128;
  } else if (/Safari\//.test(ua) && (match = /Version\/(\d+)\.(\d+)/.exec(ua))) {
    supported = Number(match[1]) > 17 || (Number(match[1]) === 17 && Number(match[2]) >= 4);
  }

  // Storage permission and audio playback are checked in their own flows.
  supported = supported && !!(window.Promise && window.fetch && window.URL && window.AbortController
    && window.TextEncoder && window.structuredClone && Array.prototype.at && String.prototype.replaceAll
    && window.CSS && window.CSS.supports && window.CSS.supports("color", "oklch(50% 0.1 120)")
    && window.CSS.supports("color", "color-mix(in oklab, red, blue)"));
  window.__UMAGUESS_BROWSER_SUPPORTED__ = supported;
  if (supported) {
    var reported = false;
    function showLoadFailure() {
      if (reported) return;
      reported = true;
      var fallback = document.createElement("script");
      fallback.src = "/startup-error.js";
      document.body.appendChild(fallback);
    }
    var entry = document.querySelector("[data-game-entry]");
    var params = new URL(window.location.href).searchParams;
    var form = params.get("form");
    var home = location.pathname === "/" && form !== "team" && form !== "multiplayer";
    if (home) {
      // The client takes this response once and applies its usual validation.
      // Keep the deadline even if the module fails to load.
      if (entry) {
        var controller = new AbortController();
        var response = window.fetch("/api/v1/config", {
          headers: { Accept: "application/json, application/problem+json" },
          credentials: "same-origin", cache: "no-store", redirect: "error", signal: controller.signal
        });
        response.catch(function () {}); // A failed boot must not leave an unhandled rejection.
        var expiry = setTimeout(function () {
          delete window.__UMA_START_CONFIG__;
          controller.abort();
        }, 15000);
        window.__UMA_START_CONFIG__ = { response: response, controller: controller, expiry: expiry };
      }
      var scene = params.get("scene") === "track" ? "track" : "academy";
      var background = document.createElement("link");
      background.rel = "preload";
      background.as = "image";
      background.href = "/assets/ui/stage/" + scene + ".webp";
      background.fetchPriority = "low";
      var stageStyles = document.querySelectorAll("[data-stage-style]");
      for (var j = 0; j < stageStyles.length; j++) {
        stageStyles[j].rel = "preload";
        stageStyles[j].as = "style";
        stageStyles[j].crossOrigin = "";
        stageStyles[j].href = stageStyles[j].getAttribute("data-stage-style");
      }
    }
    var styles = document.querySelectorAll("[data-game-style]");
    for (var i = 0; i < styles.length; i++) {
      styles[i].onerror = showLoadFailure;
      styles[i].setAttribute("rel", "stylesheet");
      styles[i].setAttribute("href", styles[i].getAttribute("data-game-style"));
    }
    if (entry) {
      var game = document.createElement("script");
      game.onerror = showLoadFailure;
      game.type = "module";
      game.src = entry.getAttribute("data-game-entry");
      document.body.appendChild(game);
    }
    // Only supported clients fetch the module graph. Request dependencies in
    // parallel with the entry instead of waiting for the first module to parse.
    var deps = document.querySelectorAll(home ? "[data-game-preload], [data-stage-preload]" : "[data-game-preload]");
    for (var k = 0; k < deps.length; k++) {
      deps[k].rel = "modulepreload";
      deps[k].href = deps[k].getAttribute("data-game-preload") || deps[k].getAttribute("data-stage-preload");
    }
    if (home) document.head.appendChild(background);
    return;
  }
  var notice = document.createElement("script");
  notice.src = "/browser-notice.js";
  document.body.appendChild(notice);
}());
