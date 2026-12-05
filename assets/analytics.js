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
      scrub(e.properties); scrub(e.$set); scrub(e.$set_once);
      if (e.properties) { scrub(e.properties.$set); scrub(e.properties.$set_once); e.properties.site = "stillhere"; }
      return e;
    }
  });
}
