// Anonymous visit counting for stillhere.au (PostHog, EU servers).
// Counts page views only: no clicks, no recordings, no personal details.
// Query strings are removed from every URL before sending, except utm_ tags.
import posthog from "https://cdn.jsdelivr.net/npm/posthog-js@1.449.2/dist/module.js";

function clean(u) {
  if (typeof u !== "string" || u.indexOf("?") < 0 || !/^https?:/.test(u)) return u;
  try {
    var url = new URL(u), keep = new URLSearchParams();
    url.searchParams.forEach(function (v, k) { if (/^utm_/i.test(k)) keep.set(k, v); });
    var q = keep.toString();
    return url.origin + url.pathname + (q ? "?" + q : "");
  } catch (e) { return u.split("?")[0]; }
}
function scrub(obj) {
  if (!obj) return;
  for (var k in obj) { if (typeof obj[k] === "string") obj[k] = clean(obj[k]); }
}


// Where did this visit come from? The stillhere.au front door forwards to /home/,
// which hides the real referrer, so it is saved first (sh_ref). In-app browsers
// (Facebook, Instagram, TikTok, X) often send no referrer, so their app is detected too.
var SRC = (function () {
  var ref = "", app = "", ua = navigator.userAgent || "", q = location.search || "";
  try { ref = sessionStorage.getItem("sh_ref") || ""; sessionStorage.removeItem("sh_ref"); } catch (e) {}
  if (/stillhere\.au/i.test(ref)) ref = "";
  if (/Instagram/i.test(ua) || /[?&]igshid=/.test(q)) app = "instagram";
  else if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua) || /[?&]fbclid=/.test(q)) app = "facebook";
  else if (/musical_ly|BytedanceWebview|TikTok/i.test(ua) || /[?&]ttclid=/.test(q)) app = "tiktok";
  else if (/Twitter/i.test(ua) || /[?&]twclid=/.test(q)) app = "x";
  return { ref: ref, app: app };
})();
function isX(u) { return /^https?:\/\/(www\.|mobile\.)?(t\.co|x\.com|twitter\.com)(\/|$)/i.test(u || ""); }
function fixSource(p) {
  if (!p) return;
  var r = p.$referrer || "";
  if (isX(r)) { p.$referring_domain = "x.com"; p.app = "x"; }
  var self = r === "" || r === "$direct" || /^https?:\/\/(www\.)?stillhere\.au\/?(\?.*)?$/i.test(r);
  if (SRC.app) p.app = SRC.app;
  if (!self) return;
  if (SRC.ref) {
    p.$referrer = clean(SRC.ref);
    try { p.$referring_domain = new URL(SRC.ref).hostname; } catch (e) {}
    if (isX(SRC.ref)) { p.$referring_domain = "x.com"; p.app = "x"; }
  } else if (SRC.app) {
    p.$referrer = "https://" + SRC.app + ".com/";
    p.$referring_domain = SRC.app + ".com";
  }
}

if (/(^|\.)stillhere\.au$/.test(location.hostname)) {
  posthog.init("phc_oJKwAAgFgwUHzewX8pcBRj7JP7YFFrEcCK2ACUUn3oyw", {
    api_host: "https://eu.i.posthog.com",
    persistence: "localStorage",
    person_profiles: "identified_only",
    autocapture: false,
    capture_pageview: true,
    capture_pageleave: false,
    capture_dead_clicks: false,
    disable_session_recording: true,
    disable_surveys: true,
    capture_performance: false,
    enable_heatmaps: false,
    advanced_disable_toolbar_metrics: true,
    before_send: function (e) {
      if (!e) return e;
      if (e.event === "$pageview") fixSource(e.properties);
      scrub(e.properties); scrub(e.$set); scrub(e.$set_once);
      if (e.properties) { scrub(e.properties.$set); scrub(e.properties.$set_once); e.properties.site = "stillhere"; }
      return e;
    }
  });
}
