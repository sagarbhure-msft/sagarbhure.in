// Cookieless, privacy-respecting page analytics sent straight to Azure Application Insights.
// No cookies, no persistent identifiers, no third-party script. Honours Global Privacy Control
// and Do Not Track. Geography is derived by Azure from the request IP, which is not stored.
(function () {
  "use strict";
  var el = document.currentScript;
  if (!el) return;
  var ikey = el.dataset.ikey, endpoint = el.dataset.endpoint, hosts = (el.dataset.hosts || "").split(",");
  var nav = navigator;
  if (!ikey || !endpoint || hosts.indexOf(location.hostname) < 0) return;
  if (nav.globalPrivacyControl || nav.doNotTrack === "1" || window.doNotTrack === "1" || nav.webdriver) return;

  var url = endpoint.replace(/\/?$/, "/") + "v2/track";
  var prefix = "Microsoft.ApplicationInsights." + ikey.replace(/-/g, "") + ".";
  function rid() {
    var a = new Uint8Array(8);
    crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  var session = "";
  try {
    session = sessionStorage.getItem("sb-visit") || "";
    if (!session) { session = rid(); sessionStorage.setItem("sb-visit", session); }
  } catch (e) { session = rid(); }
  var view = rid();

  var ua = nav.userAgent;
  var w = window.innerWidth;
  var device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? "Tablet" : (/Mobi|iPhone/.test(ua) || w < 700 ? "Mobile" : "Desktop");
  var q = new URLSearchParams(location.search);
  var ref = "";
  try { if (document.referrer) { var r = new URL(document.referrer); if (hosts.indexOf(r.hostname) < 0) ref = r.hostname.replace(/^www\./, ""); } } catch (e) {}
  var base = {
    page: location.pathname,
    referrer: ref || (document.referrer ? "(internal)" : "(direct)"),
    utm_source: q.get("utm_source") || "",
    utm_medium: q.get("utm_medium") || "",
    utm_campaign: q.get("utm_campaign") || "",
    device: device,
    viewport: w + "x" + window.innerHeight,
    language: nav.language || "",
    timezone: (Intl.DateTimeFormat().resolvedOptions().timeZone) || "",
    theme: document.documentElement.getAttribute("data-theme") || "",
    landing: String(!document.referrer || ref !== "")
  };

  function envelope(kind, baseType, baseData) {
    return {
      name: prefix + kind,
      time: new Date().toISOString(),
      iKey: ikey,
      tags: {
        "ai.session.id": session,
        "ai.user.id": session,
        "ai.operation.id": view,
        "ai.operation.name": location.pathname,
        "ai.device.type": device,
        "ai.internal.sdkVersion": "sb-beacon:1"
      },
      data: { baseType: baseType, baseData: baseData }
    };
  }
  function send(items) {
    var body = items.map(function (i) { return JSON.stringify(i); }).join("\n");
    try {
      if (nav.sendBeacon && nav.sendBeacon(url, new Blob([body], { type: "text/plain;charset=UTF-8" }))) return;
    } catch (e) {}
    try { fetch(url, { method: "POST", body: body, keepalive: true, mode: "cors", credentials: "omit", headers: { "Content-Type": "text/plain;charset=UTF-8" } }); } catch (e) {}
  }
  function event(name, props, measures) {
    var p = {}, k;
    for (k in base) p[k] = base[k];
    for (k in props || {}) p[k] = props[k];
    send([envelope("Event", "EventData", { ver: 2, name: name, properties: p, measurements: measures || {} })]);
  }

  function pageview() {
    var nt = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    var load = nt ? Math.round(nt.loadEventEnd || nt.domContentLoadedEventEnd || 0) : 0;
    send([envelope("Pageview", "PageviewData", {
      ver: 2,
      id: view,
      name: document.title,
      url: location.origin + location.pathname,
      duration: "00:00:00." + ("00" + Math.min(load, 999)).slice(-3),
      properties: base,
      measurements: { loadMs: load }
    })]);
  }

  // Engagement: visible time and deepest scroll, sent once when the page is hidden.
  var shownAt = document.visibilityState === "visible" ? Date.now() : 0, engaged = 0, depth = 0, sent = false;
  function trackDepth() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var d = h > 0 ? Math.round(100 * window.scrollY / h) : 100;
    if (d > depth) depth = Math.min(d, 100);
  }
  window.addEventListener("scroll", trackDepth, { passive: true });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") { shownAt = Date.now(); return; }
    if (shownAt) { engaged += Date.now() - shownAt; shownAt = 0; }
    if (sent) return;
    sent = true;
    trackDepth();
    event("engagement", {}, { seconds: Math.round(engaged / 1000), scrollPct: depth });
  });

  // Outbound links, email and talk-video clicks.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href");
    if (/^mailto:/i.test(href)) { event("contact_click", { target: "email", label: (a.textContent || "").trim().slice(0, 60) }); return; }
    var u;
    try { u = new URL(a.href); } catch (err) { return; }
    if (hosts.indexOf(u.hostname) < 0) event("outbound_click", { target: u.hostname.replace(/^www\./, ""), href: u.href.slice(0, 200), label: (a.textContent || "").trim().slice(0, 60) });
  }, true);

  var start = function () { pageview(); trackDepth(); };
  if (document.readyState === "complete") setTimeout(start, 0);
  else window.addEventListener("load", function () { setTimeout(start, 0); });
})();
