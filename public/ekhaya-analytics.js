(function () {
  "use strict";
  var element = document.currentScript;
  var propertyKey = element && element.getAttribute("data-property-key");
  if (!propertyKey || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(propertyKey)) return;

  var consentKey = "ekhaya-analytics-consent:" + propertyKey;
  var visitorKey = "ekhaya-analytics-visitor:" + propertyKey;
  var sessionKey = "ekhaya-analytics-session:" + propertyKey;
  var endpoint = "https://ekhayatech.co.za/api/analytics/property-events";

  function uuid() {
    if (!window.crypto || typeof window.crypto.getRandomValues !== "function") return null;
    var bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    var hex = Array.prototype.map.call(bytes, function (value) { return value.toString(16).padStart(2, "0"); }).join("");
    return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
  }

  function getId(storage, key) {
    var existing = storage.getItem(key);
    if (existing) return existing;
    var created = uuid();
    if (created) storage.setItem(key, created);
    return created;
  }

  function send(eventType, serviceKey) {
    if (localStorage.getItem(consentKey) !== "granted") return;
    var visitor = getId(localStorage, visitorKey);
    var session = getId(sessionStorage, sessionKey);
    var eventId = uuid();
    if (!visitor || !session || !eventId) return;

    var referrerHost = null;
    try { if (document.referrer) referrerHost = new URL(document.referrer).hostname.slice(0, 160); } catch (_) {}

    var width = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
    var deviceClass = width < 700 ? "mobile" : width < 1100 ? "tablet" : "desktop";
    var payload = {
      property_key: propertyKey,
      event_id: eventId,
      visitor_id: visitor,
      session_id: session,
      event_type: eventType,
      page_path: location.pathname.slice(0, 240),
      page_title: (document.title || "").slice(0, 200),
      device_class: deviceClass,
      source: referrerHost ? "referral" : "direct",
      referrer_host: referrerHost,
      service_key: serviceKey || null,
      consent_granted: true
    };
    fetch(endpoint, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(function () {});
  }

  window.EkhayaAnalyticsConsent = {
    grant: function () {
      localStorage.setItem(consentKey, "granted");
      send("page_view", null);
    },
    revoke: function () {
      localStorage.removeItem(consentKey);
    }
  };

  document.addEventListener("click", function (event) {
    if (localStorage.getItem(consentKey) !== "granted") return;
    var target = event.target && event.target.closest ? event.target.closest("[data-ekhaya-service]") : null;
    if (target) send("service_click", String(target.getAttribute("data-ekhaya-service") || "").slice(0, 32));
  }, { passive: true });

  if (localStorage.getItem(consentKey) === "granted") send("page_view", null);
})();
