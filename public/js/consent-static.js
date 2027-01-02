/* Consent UI for static policy pages. No analytics, ads or tracking code. */
(function () {
  "use strict";
  const KEY = "tilbudjagt_consent";
  const OPEN = "tilbudjagt:openconsent";
  const CHANGE = "tilbudjagt:consentchange";
  let previousFocus = null;

  function readChoice() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || "null");
      // Round 23: a choice older than 365 days is asked again.
      var ts = value && Date.parse(value.ts || "");
      if (value && value.v === 1 && typeof value.analytics === "boolean" && typeof value.marketing === "boolean" && ts && Date.now() - ts >= 0 && Date.now() - ts <= 31536000000) {
        return value;
      }
    } catch (_) { /* Storage may be unavailable in private mode. */ }
    const match = document.cookie.match(/(?:^|;\s*)tj_consent=a([01])m([01])(?:;|$)/);
    return match ? { v: 1, analytics: match[1] === "1", marketing: match[2] === "1" } : null;
  }

  function saveChoice(analytics, marketing) {
    const choice = { v: 1, analytics: analytics, marketing: marketing, ts: new Date().toISOString() };
    try {
      localStorage.setItem(KEY, JSON.stringify(choice));
      document.cookie = "tj_consent=a" + (analytics ? "1" : "0") + "m" + (marketing ? "1" : "0") + "; Max-Age=31536000; Path=/; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
    } catch (_) { /* The current page still respects this choice. */ }
    state.choice = choice;
    window.dispatchEvent(new CustomEvent(CHANGE, { detail: choice }));
    closeBanner();
    return choice;
  }

  // Round 18: a Google-certified TCF CMP (AdSense «Privatliv og beskeder»)
  // replaces this banner. When window.__tcfapi registers, the banner steps
  // aside and «Cookieindstillinger» opens the CMP's own message.
  function tcfPresent() { return typeof window.__tcfapi === "function"; }
  function openCmp() {
    try { window.__tcfapi("displayConsentUI", 2.2, function () {}); return true; } catch (_) { return false; }
  }
  const state = { choice: readChoice(), open: !readChoice() && !tcfPresent(), expanded: false, tcf: tcfPresent() };
  const root = document.createElement("div");
  root.id = "tj-static-consent-root";
  document.body.appendChild(root);

  function closeBanner() {
    state.open = false;
    state.expanded = false;
    render();
    if (previousFocus && document.contains(previousFocus)) previousFocus.focus();
  }

  function openSettings() {
    if (state.tcf || tcfPresent()) { state.tcf = true; state.open = false; render(); openCmp(); return; }
    if (!state.open) previousFocus = document.activeElement;
    state.choice = readChoice();
    state.open = true;
    state.expanded = true;
    render();
  }

  function settingsHtml() {
    return `
      <div class="tj-consent-options">
        <div class="tj-consent-row"><div><strong>Nødvendige</strong><p>Kræves for at siden og dine valg fungerer. Kan ikke slås fra.</p></div><input type="checkbox" checked disabled aria-label="Nødvendige"></div>
        <label class="tj-consent-row"><span><strong>Statistik</strong><p>Google Analytics og Microsoft Clarity hjælper os med at forstå, hvordan siden bruges.</p></span><input id="tj-static-analytics" type="checkbox" ${state.choice && state.choice.analytics ? "checked" : ""} aria-label="Statistik"></label>
        <label class="tj-consent-row"><span><strong>Markedsføring</strong><p>Bruges kun til at måle partnerlinks efter dit valg.</p></span><input id="tj-static-marketing" type="checkbox" ${state.choice && state.choice.marketing ? "checked" : ""} aria-label="Markedsføring"></label>
      </div>`;
  }

  function render() {
    if (!state.open) {
      // Closed: no fixed tab. The footer link «Cookieindstillinger» re-opens the banner.
      root.innerHTML = "";
      return;
    }
    // Round 21: Accepter alle and Afvis alle stay visible in the expanded
    // view next to «Gem valg» (before, the expanded view showed only «Gem valg»).
    const actions = state.expanded
      ? `<button type="button" class="tj-consent-btn tj-consent-btn-primary" id="tj-static-accept">Accepter alle</button>
         <button type="button" class="tj-consent-btn" id="tj-static-reject">Afvis alle</button>
         <button type="button" class="tj-consent-btn" id="tj-static-save">Gem valg</button>`
      : `<button type="button" class="tj-consent-btn tj-consent-btn-primary" id="tj-static-accept">Accepter alle</button>
         <button type="button" class="tj-consent-btn" id="tj-static-reject">Afvis alle</button>
         <button type="button" class="tj-consent-btn" id="tj-static-settings">Indstillinger</button>`;
    root.innerHTML = `
      <section class="tj-consent" role="dialog" aria-modal="true" aria-label="Vi bruger cookies">
        <button type="button" class="tj-consent-close" id="tj-static-close" aria-label="Luk cookiebanner uden at vælge" title="Luk cookiebanner"><span aria-hidden="true">×</span><span class="tj-consent-close-text">Luk</span></button>
        <h2 class="tj-consent-title">Vi bruger cookies</h2>
        <p class="tj-consent-body"><span class="tj-consent-body-long">Nødvendige cookies får siden til at virke. Statistik og markedsføring bruges kun, hvis du accepterer. Partnerlinks åbnes direkte uden sporing, indtil du accepterer.</span><span class="tj-consent-body-short">Vi bruger nødvendige cookies. Statistik og markedsføring bruges kun med dit samtykke.</span></p><p class="tj-consent-more"><a href="/cookies.html" class="tj-consent-link">Cookiepolitik</a></p>
        ${state.expanded ? settingsHtml() : ""}
        <div class="tj-consent-actions${state.expanded ? " tj-consent-actions-save" : ""}">${actions}</div>
      </section>`;
    const button = function (id) { return root.querySelector("#" + id); };
    button("tj-static-close").addEventListener("click", closeBanner);
    button("tj-static-accept").addEventListener("click", function () { saveChoice(true, true); });
    button("tj-static-reject").addEventListener("click", function () { saveChoice(false, false); });
    if (state.expanded) {
      button("tj-static-save").addEventListener("click", function () {
        saveChoice(button("tj-static-analytics").checked, button("tj-static-marketing").checked);
      });
    } else {
      button("tj-static-settings").addEventListener("click", function () {
        state.choice = readChoice();
        state.expanded = true;
        render();
      });
    }
    previousFocus = document.activeElement === document.body ? null : document.activeElement;
    button("tj-static-close").focus();
  }

  window.addEventListener(OPEN, openSettings);
  // The footer link «Cookieindstillinger» re-opens the same banner (no fixed tab).
  document.addEventListener("click", function (event) {
    var el = event.target && event.target.closest && event.target.closest("[data-open-consent]");
    if (el) { event.preventDefault(); openSettings(); }
  });
  window.addEventListener("storage", function (event) {
    if (event.key !== KEY) return;
    state.choice = readChoice();
    if (state.choice && state.open) {
      state.open = false;
      state.expanded = false;
    }
    render();
  });
  document.addEventListener("keydown", function (event) {
    if (!state.open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeBanner();
      return;
    }
    if (event.key !== "Tab") return;
    const dialog = root.querySelector('[role="dialog"]');
    if (!dialog) return;
    const nodes = Array.from(dialog.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled)'));
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  render();

  // Round 21 (1 Jan 2027): the footer year on static pages is stamped from the
  // Copenhagen date (<span data-tj-year>), so /about.html and /cookies.html
  // never show «© 2026» while Next pages show «© 2027».
  function stampYear() {
    var year = String(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", year: "numeric" }).format(new Date()));
    var nodes = document.querySelectorAll("span[data-tj-year]");
    for (var i = 0; i < nodes.length; i += 1) nodes[i].textContent = year;
  }
  stampYear();

  // Watch briefly for a CMP that registers after this script runs.
  var tcfTries = 0;
  var tcfTimer = setInterval(function () {
    tcfTries += 1;
    if (tcfPresent()) {
      clearInterval(tcfTimer);
      if (!state.tcf) { state.tcf = true; state.open = false; state.expanded = false; render(); }
    } else if (tcfTries > 20) {
      clearInterval(tcfTimer);
    }
  }, 150);
})();
