/**
 * LUX EACH° Official Website Zero-Visual-Impact Telemetry & Campaign Attribution (V1.0)
 * Tracks: SG/MY region signal, Desktop/Mobile split, UTM Campaign ID (ACT-01/ACT-02/ACT-03),
 * 0° Lab scroll engagement, pr@luxeach.com clicks, and Store/Social outbound jumps.
 */
(function () {
  "use strict";
  const CFG = {
    ga4Id: "",          // 填入 GA4 G-XXXXXXXXXX 即自动回传 Google Analytics 4
    cfToken: "",        // 或填入 Cloudflare Web Analytics Token
    storageKey: "luxeach_web_telemetry_v1"
  };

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
    return ref ? "referral" : "direct";
  }

  function emit(eventName, extra) {
    const params = new URLSearchParams(location.search);
    const payload = Object.assign({
      event: eventName,
      ts: new Date().toISOString(),
      region: detectRegion(),
      device: window.innerWidth <= 820 ? "mobile" : "desktop",
      source: detectSource(),
      campaign: params.get("utm_campaign") || "organic",
      path: location.pathname
    }, extra || {});

    // 1. Standard dataLayer / GA4 hook
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, payload);
    }

    // 2. Local diagnostic ring buffer (verifiable by ops telemetry probe)
    try {
      const arr = JSON.parse(localStorage.getItem(CFG.storageKey) || "[]");
      arr.push(payload);
      if (arr.length > 50) arr.shift();
      localStorage.setItem(CFG.storageKey, JSON.stringify(arr));
    } catch (_) {}
  }

  // Page view
  emit("page_view");

  // Outbound & PR email click attribution
  document.addEventListener("click", function (ev) {
    const a = ev.target.closest("a, button");
    if (!a) return;
    const href = (a.getAttribute("href") || "").toLowerCase();
    const txt = (a.textContent || "").toLowerCase();
    if (href.includes("pr@luxeach.com") || txt.includes("pr@luxeach.com")) {
      emit("pr_email_click", { target: "pr@luxeach.com" });
    } else if (href.includes("tiktok") || href.includes("lazada")) {
      emit("store_jump_click", { target: href });
    } else if (href.includes("instagram.com") || href.includes("x.com")) {
      emit("social_jump_click", { target: href });
    }
  });

  // 0° Lab engagement tracking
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
})();
