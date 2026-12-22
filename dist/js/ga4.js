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
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };
  var page = strip(location.href);
  var referrer = strip(document.referrer);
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
    send_page_view: false,
  });
  window.gtag("event", "page_view", {
    page_location: page,
    page_referrer: referrer,
  });
})();
