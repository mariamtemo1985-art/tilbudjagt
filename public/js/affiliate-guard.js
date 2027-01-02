/* Round 19 (31 Dec 2026): no partner tracking before marketing consent.
 *
 * Until the visitor has accepted marketing cookies (site banner or TCF CMP),
 * every affiliate link (a[data-affiliate="1"], rel~="sponsored" or a known
 * network host) is shown as a direct link to the store's own website:
 *  - network URLs are made non-navigable at once, before the map loads, so
 *    no click (also middle-click, Ctrl-click or "open in new tab") can reach
 *    partner-ads.com, awin1.com or an Adtraction click domain;
 *  - then the href is replaced by the direct URL from
 *    /data/affiliate-direct.json (built from stores.json + coupons.json) or
 *    decoded from htmlurl/desturl/ued; rel becomes nofollow noopener;
 *  - the visible label «Reklamelink» becomes «Direkte link»;
 *  - links without a known direct URL stay non-navigable.
 * After consent the original href, rel and label are restored.
 * No analytics, no cookies and no requests to the networks are made here.
 */
(function () {
  "use strict";
  var KEY = "tilbudjagt_consent";
  var NETWORK = /(^|\.)(partner-ads\.com|awin1\.com|adtraction\.com)$/i;
  var map = null; // {links:{}, banners:{}}
  var mapGen = 0; // bumped when the map arrives; blocked links are re-resolved
  var tcfState = null; // null = unknown / no CMP, true/false = TCF purpose consent
  var applying = false;

  function siteMarketing() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "null");
      // Round 23: same 365-day rule as lib/consent.ts; an expired choice counts as none.
      var ts = v && Date.parse(v.ts || "");
      if (v && v.v === 1 && typeof v.marketing === "boolean" && ts && Date.now() - ts >= 0 && Date.now() - ts <= 31536000000) return v.marketing;
    } catch (_) { /* private mode */ }
    var m = document.cookie.match(/(?:^|;\s*)tj_consent=a[01]m([01])(?:;|$)/);
    return m ? m[1] === "1" : false;
  }

  function allowed() {
    if (siteMarketing()) return true;
    return tcfState === true;
  }

  function parse(href) {
    try { return new URL(href, location.href); } catch (_) { return null; }
  }

  function isNetwork(u) {
    if (!u || !/^https?:$/.test(u.protocol) || u.hostname === location.hostname) return false;
    if (NETWORK.test(u.hostname)) return true;
    // Adtraction click domains: <click>.<store>.dk/t/t?a=… (in., at., go., do., pin., dot., to., ion.)
    return /^\/t\/t$/.test(u.pathname) && /^[a-z]{2,3}\.[^.]+\./.test(u.hostname);
  }

  function isAffiliateAnchor(a) {
    if (a.dataset.affiliate === "1") return true;
    var rel = a.getAttribute("rel") || "";
    if (/(^|\s)sponsored(\s|$)/.test(rel)) return true;
    var u = parse(a.dataset.tjOriginalHref || a.getAttribute("href") || "");
    return isNetwork(u);
  }

  function good(v) { return typeof v === "string" && /^https?:\/\/[^\s]+$/i.test(v) ? v : null; }

  function directFor(href) {
    var u = parse(href);
    if (!u) return null;
    if (map && map.links && Object.prototype.hasOwnProperty.call(map.links, href)) return map.links[href];
    var host = u.hostname.toLowerCase();
    if (/(^|\.)partner-ads\.com$/.test(host)) {
      var d = good(u.searchParams.get("desturl")) || good(u.searchParams.get("htmlurl"));
      if (d) return d;
      var id = u.searchParams.get("bannerid");
      if (map && map.banners && id && map.banners[id]) return map.banners[id];
      return null;
    }
    if (/(^|\.)awin1\.com$/.test(host)) return good(u.searchParams.get("ued"));
    return null;
  }

  // mode: "direct" | "pending" | "blocked" | "restore"
  function setLabel(a, mode) {
    // Replace only the word «Reklamelink» in a text node, so nested badges
    // such as «Reklamelink -47 %» keep their discount part.
    if (mode === "restore") {
      if (a.dataset.tjLabel === undefined) return;
      var w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
      var n;
      while ((n = w.nextNode())) {
        if (n.nodeValue && (n.nodeValue.indexOf("Direkte link") !== -1 || n.nodeValue.indexOf("Åbnes efter samtykke") !== -1)) {
          n.nodeValue = a.dataset.tjLabel;
          break;
        }
      }
      delete a.dataset.tjLabel;
    } else if (a.dataset.tjLabel === undefined) {
      var tw = document.createTreeWalker(a, NodeFilter.SHOW_TEXT);
      var t;
      while ((t = tw.nextNode())) {
        if (t.nodeValue && t.nodeValue.indexOf("Reklamelink") !== -1) {
          a.dataset.tjLabel = t.nodeValue;
          t.nodeValue = t.nodeValue.replace("Reklamelink", mode === "blocked" ? "Åbnes efter samtykke" : "Direkte link");
          break;
        }
      }
    }
    var rk = a.querySelectorAll(".tj-reklamelink, .tj-direct-label");
    for (var s = 0; s < rk.length; s++) {
      rk[s].classList.toggle("tj-direct-label", mode !== "restore");
      rk[s].classList.toggle("tj-reklamelink", mode === "restore");
    }
    var al = a.getAttribute("aria-label");
    if (al) {
      if (mode === "restore") a.setAttribute("aria-label", al.replace(/\bDirekte link\b/g, "Reklamelink"));
      else if (mode !== "blocked") a.setAttribute("aria-label", al.replace(/\bReklamelink\b/g, "Direkte link"));
      else a.setAttribute("aria-label", al.replace(/\bReklamelink\b/g, "Partnerlink"));
    }
  }

  // The store page shows the link's hostname («www.partner-ads.com» for
  // partner links); while gated it must show the direct store hostname.
  function setHostText(anchor, original, direct) {
    try {
      var from = new URL(original, location.href).hostname;
      var to = new URL(direct).hostname;
      if (anchor.dataset.tjHostLabel !== undefined) return;
      var w = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
      var n;
      while ((n = w.nextNode())) {
        if (n.nodeValue && n.nodeValue.trim() === from) {
          anchor.dataset.tjHostLabel = n.nodeValue;
          n.nodeValue = n.nodeValue.replace(from, to);
          return;
        }
      }
    } catch (_) { /* ignore */ }
  }

  function restoreHostText(anchor) {
    if (anchor.dataset.tjHostLabel === undefined) return;
    var w = document.createTreeWalker(anchor, NodeFilter.SHOW_TEXT);
    var n;
    while ((n = w.nextNode())) {
      if (n.nodeValue && /^\s*[a-z0-9-]+(\.[a-z0-9-]+)+\s*$/i.test(n.nodeValue)) {
        n.nodeValue = anchor.dataset.tjHostLabel;
        break;
      }
    }
    delete anchor.dataset.tjHostLabel;
  }

  function gate(a) {
    if (a.dataset.tjGated === "1") return;
    var href = a.dataset.tjOriginalHref || a.getAttribute("href") || "";
    if (!href || href.charAt(0) === "#") return;
    a.dataset.tjOriginalHref = href;
    if (a.dataset.tjOriginalRel === undefined) a.dataset.tjOriginalRel = a.getAttribute("rel") || "";
    var direct = directFor(href);
    a.dataset.tjGated = "1";
    a.dataset.tjMapGen = String(mapGen);
    a.setAttribute("rel", "nofollow noopener");
    if (direct) {
      a.setAttribute("href", direct);
      a.dataset.tjDirect = "1";
      setLabel(a, "direct");
      setHostText(a, href, direct);
    } else {
      a.removeAttribute("href");
      a.setAttribute("role", "link");
      a.dataset.tjBlocked = "1";
      a.setAttribute("title", "Partnerlink – åbnes efter dit valg om markedsføring");
      setLabel(a, "blocked");
    }
  }

  function restore(a) {
    if (a.dataset.tjGated !== "1") return;
    if (a.dataset.tjOriginalHref) a.setAttribute("href", a.dataset.tjOriginalHref);
    a.setAttribute("rel", a.dataset.tjOriginalRel || "sponsored nofollow noopener noreferrer");
    restoreHostText(a);
    delete a.dataset.tjGated;
    delete a.dataset.tjDirect;
    delete a.dataset.tjBlocked;
    delete a.dataset.tjOriginalHref;
    delete a.dataset.tjOriginalRel;
    a.removeAttribute("title");
    setLabel(a, "restore");
  }

  function blockNetwork(a) {
    // Synchronous safety before the map arrives: a network href never stays clickable.
    var href = a.getAttribute("href") || "";
    if (!isNetwork(parse(href))) return;
    a.dataset.tjOriginalHref = href;
    a.dataset.tjOriginalRel = a.getAttribute("rel") || "";
    delete a.dataset.tjDirect;
    delete a.dataset.tjBlocked;
    a.removeAttribute("href");
    a.dataset.tjGated = "1";
    a.dataset.tjPending = "1";
    setLabel(a, "pending");
  }

  // Round 21 (1 Jan 2027): while partner links are shown as «Direkte link»,
  // one visible note on the page explains why (before, the labels said
  // «Direkte link» while static texts said «Reklamelink»). Removed as soon as
  // no link is gated any more.
  var NOTE = "Indtil du har valgt i cookieindstillingerne, vises partnerlinks som »Direkte link«: de fører direkte til butikkens egen side uden sporing. Efter dit valg vises de som »Reklamelink«, og TilbudJagt kan da få provision, hvis du handler. Din pris ændres ikke.";
  function syncNote(gated) {
    var note = document.querySelector("[data-tj-direct-note]");
    if (!gated) { if (note) note.parentNode.removeChild(note); return; }
    if (note) return;
    note = document.createElement("p");
    note.className = "tj-direct-note";
    note.setAttribute("data-tj-direct-note", "1");
    note.textContent = NOTE;
    var first = document.querySelector('a[data-tj-gated="1"]');
    var disc = first && first.closest ? first.closest(".partner-disclosure") : null;
    if (disc) { disc.parentNode.insertBefore(note, disc.nextSibling); return; }
    var block = first && first.closest ? first.closest(".deal-grid, .coupon-grid, .store-grid, .home-weekly-grid, section") : null;
    if (block && block.parentNode) { block.parentNode.insertBefore(note, block.nextSibling); return; }
    var main = document.querySelector("main") || document.body;
    main.insertBefore(note, main.firstChild);
  }

  function apply() {
    if (applying) return;
    if (!started) return; // hydration not finished: DOM untouched (clicks blocked)
    applying = true;
    try {
      var ok = allowed();
      var list = document.querySelectorAll("a[href], a[data-affiliate], a[data-tj-gated]");
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        if (!isAffiliateAnchor(a)) continue;
        if (ok) { restore(a); continue; }
        if (a.dataset.tjGated === "1" && !a.dataset.tjPending) {
          // Gated before the map arrived: resolve again now that it is here.
          if (a.dataset.tjBlocked === "1" && map && a.dataset.tjMapGen !== String(mapGen)) {
            var orig = a.dataset.tjOriginalHref || "";
            var d = directFor(orig);
            a.dataset.tjMapGen = String(mapGen);
            if (d) {
              delete a.dataset.tjBlocked;
              a.removeAttribute("role");
              a.removeAttribute("title");
              a.setAttribute("href", d);
              a.dataset.tjDirect = "1";
              setLabel(a, "direct");
              setHostText(a, orig, d);
            }
          }
          continue;
        }
        if (a.dataset.tjPending === "1") {
          // Blocked before the map loaded: resolve to a direct link now.
          delete a.dataset.tjPending;
          delete a.dataset.tjGated;
          gate(a);
          continue;
        }
        gate(a);
      }
      syncNote(document.querySelectorAll('a[data-tj-gated="1"]').length);
      // Round 23: the SSR label «Reklamelink» is hidden by CSS until the
      // visitor has accepted marketing; only then is it a true label.
      document.documentElement.setAttribute("data-tj-links", ok ? "on" : "off");
    } finally {
      applying = false;
    }
  }

  // 1) Before React hydration (this defer script runs first) the DOM is left
  //    untouched; a capture listener already stops every click that would
  //    reach a network domain. After hydration the hrefs are rewritten.
  function blockEvent(e) {
    if (allowed()) return;
    var t = e.target;
    var a = t && t.closest ? t.closest("a") : null;
    if (!a) return;
    var href = a.dataset.tjOriginalHref || a.getAttribute("href") || "";
    var rel = a.getAttribute("rel") || "";
    if (!isNetwork(parse(href)) && a.dataset.affiliate !== "1" && !/(^|\s)sponsored(\s|$)/.test(rel)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  document.addEventListener("click", blockEvent, true);
  document.addEventListener("auxclick", blockEvent, true);

  var started = false;
  var observer = new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () {
      queued = false;
      if (!allowed()) {
        var list = document.querySelectorAll("a[href]");
        for (var j = 0; j < list.length; j++) blockNetwork(list[j]);
      }
      apply();
    });
  });
  var queued = false;
  function start() {
    if (started) return;
    started = true;
    document.removeEventListener("click", blockEvent, true);
    document.removeEventListener("auxclick", blockEvent, true);
    var list = document.querySelectorAll("a[href]");
    if (!allowed()) for (var i = 0; i < list.length; i++) blockNetwork(list[i]);
    apply();
    // New or re-rendered links (filtering, sorting, client navigation).
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
  }
  // Start only when React has hydrated (html[data-tj-hydrated], set by a
  // ConsentBanner effect), so label rewrites can never break hydration.
  // Static pages have no React and start after load; a 4 s fallback keeps a
  // failed hydration from leaving the labels unswapped (clicks stay blocked
  // by the capture listener until start()).
  var isNext = !!document.querySelector('script[src^="/_next/"]');
  var loaded = document.readyState === "complete";
  var begin = function () {
    if (document.documentElement.dataset.tjHydrated === "1" || !isNext) { setTimeout(start, 60); return true; }
    return false;
  };
  var onLoad = function () { loaded = true; begin(); };
  if (loaded) onLoad(); else window.addEventListener("load", onLoad);
  window.addEventListener("tilbudjagt:hydrated", function () { if (loaded) begin(); });
  setTimeout(function () { if (!started) { document.removeEventListener("click", blockEvent, true); document.removeEventListener("auxclick", blockEvent, true); start(); } }, 4000);

  // 2) Load the direct-link map in parallel; resolve once started.
  fetch("/data/affiliate-direct.json", { cache: "no-cache", credentials: "same-origin" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) { map = data && data.links ? data : { links: {}, banners: {} }; })
    .catch(function () { map = { links: {}, banners: {} }; })
    .then(function () { mapGen += 1; if (started) apply(); });

  // 3) Consent changes (banner, settings, TCF CMP, other tab).
  window.addEventListener("tilbudjagt:consentchange", apply);
  window.addEventListener("storage", function (e) { if (e.key === KEY) apply(); });

  function watchTcf() {
    if (typeof window.__tcfapi !== "function") return;
    try {
      window.__tcfapi("addEventListener", 2.2, function (tcData) {
        if (!tcData || !tcData.purpose || !tcData.purpose.consents) return;
        var c = tcData.purpose.consents;
        tcfState = !!(c[1] && c[2] && c[3] && c[4]);
        apply();
      });
    } catch (_) { /* ignore */ }
  }
  var tries = 0;
  var timer = setInterval(function () {
    watchTcf();
    if (++tries > 20 || tcfState !== null) clearInterval(timer);
  }, 150);
})();
