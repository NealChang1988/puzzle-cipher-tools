(function () {
  var id = "G-M1T2K264E0";
  function strip(value) {
    if (!value) return "";
    try {
      var url = new URL(value, location.origin);
      return url.origin + url.pathname;
    } catch (error) {
      return "";
    }
  }
  var page = strip(location.href);
  var referrer = strip(document.referrer);
  try {
    window.__pctSearch = location.search || "";
    if (location.search && window.history && typeof window.history.replaceState === "function") {
      window.history.replaceState(null, "", location.pathname + (location.hash || ""));
    }
  } catch (error) {
    /* keep going so Analytics still starts */
  }
  try {
    Object.defineProperty(document, "referrer", {
      configurable: true,
      get: function () {
        return referrer;
      },
    });
  } catch (error) {
    /* Analytics still receives the stripped page_referrer below */
  }
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  window.gtag("js", new Date());
  window.gtag("set", {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: page,
    page_referrer: referrer,
  });
  window.gtag("config", id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: page,
    page_referrer: referrer,
    send_page_view: true,
  });
})();
