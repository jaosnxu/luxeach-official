/**
 * LUX EACH° Official Website Zero-Visual-Impact Telemetry & Campaign Attribution (V2.0)
 * Live GA4 Measurement ID: G-VG7SX2PQS5 (https://luxeach.com & lab.html)
 * Tracks: SG/MY region signal, Desktop/Mobile split, UTM Campaign ID,
 * 0° Lab scroll & video play/complete, WhatsApp / PR email / Store / Social outbound jumps.
 */
(function () {
  "use strict";
  const CFG = {
    ga4Id: "G-VG7SX2PQS5",
    storageKey: "luxeach_web_telemetry_v2"
  };

  // 1. Initialize Google Analytics 4 (gtag.js)
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = window.gtag || gtag;

  if (CFG.ga4Id && !document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CFG.ga4Id);
    document.head.appendChild(s);
    window.gtag("js", new Date());
    window.gtag("config", CFG.ga4Id, {
      send_page_view: true,
      anonymize_ip: true
    });
  }

  function detectRegion() {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (tz.includes("Singapore")) return "SG";
      if (tz.includes("Kuala_Lumpur") || tz.includes("Kuching")) return "MY";
      return "OTHER";
    } catch (_) {
      return "OTHER";
    }
  }

  function detectSource() {
    const p = new URLSearchParams(location.search);
    if (p.get("utm_source")) return p.get("utm_source");
    const ref = (document.referrer || "").toLowerCase();
    if (ref.includes("instagram.com")) return "instagram";
    if (ref.includes("tiktok.com")) return "tiktok";
    if (ref.includes("x.com") || ref.includes("twitter.com")) return "x";
    if (ref.includes("xiaohongshu.com")) return "xiaohongshu";
    if (ref.includes("wa.me") || ref.includes("whatsapp.com")) return "whatsapp";
    return ref ? "referral" : "direct";
  }

  function emit(eventName, extra) {
    const params = new URLSearchParams(location.search);
    const payload = Object.assign({
      region: detectRegion(),
      device_class: window.innerWidth <= 820 ? "mobile" : "desktop",
      traffic_source: detectSource(),
      campaign_tag: params.get("utm_campaign") || "organic",
      page_path: location.pathname
    }, extra || {});

    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, payload);
    }

    // Local diagnostic ring buffer (verifiable by ops telemetry probe)
    try {
      const arr = JSON.parse(localStorage.getItem(CFG.storageKey) || "[]");
      arr.push(Object.assign({ event: eventName, ts: new Date().toISOString() }, payload));
      if (arr.length > 50) arr.shift();
      localStorage.setItem(CFG.storageKey, JSON.stringify(arr));
    } catch (_) {}
  }

  // Context snapshot once per page load (GA4 handles standard page_view automatically)
  emit("lux_context", { page_title: document.title || "" });

  // Outbound & conversion click attribution
  document.addEventListener("click", function (ev) {
    const a = ev.target.closest("a, button");
    if (!a) return;
    const href = (a.getAttribute("href") || "").toLowerCase();
    const txt = (a.textContent || "").toLowerCase();
    if (href.includes("wa.me") || href.includes("whatsapp")) {
      emit("whatsapp_click", { target: href });
    } else if (href.includes("pr@luxeach.com") || txt.includes("pr@luxeach.com")) {
      emit("pr_email_click", { target: "pr@luxeach.com" });
    } else if (href.includes("tiktok") || href.includes("lazada") || href.includes("shopee")) {
      emit("store_jump_click", { target: href });
    } else if (href.includes("instagram.com") || href.includes("x.com") || href.includes("xiaohongshu")) {
      emit("social_jump_click", { target: href });
    } else if (href.includes("lab.html")) {
      emit("lab_entry_click", { target: "lab.html" });
    }
  });

  // 0° Lab scroll engagement & video tracking
  const labEl = document.querySelector("#lab, [data-section='lab'], video");
  if (labEl && "IntersectionObserver" in window) {
    let sent = false;
    const io = new IntersectionObserver(function (entries) {
      if (!sent && entries.some(function (e) { return e.isIntersecting; })) {
        sent = true;
        emit("lab_engaged");
        io.disconnect();
      }
    }, { threshold: 0.35 });
    io.observe(labEl);
  }

  document.querySelectorAll("video").forEach(function (v, idx) {
    let played = false;
    let ended = false;
    v.addEventListener("play", function () {
      if (!played) {
        played = true;
        emit("lab_video_play", { video_index: idx });
      }
    });
    v.addEventListener("ended", function () {
      if (!ended) {
        ended = true;
        emit("lab_video_complete", { video_index: idx });
      }
    });
  });
})();
