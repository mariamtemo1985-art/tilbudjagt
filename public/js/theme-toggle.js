/* Round 23 (2 Jan 2027): light/dark switch for the static pages
 * (about, contact, privacy, vilkaar, cookies, saadan-vaelger). Same behaviour
 * and same storage key as components/theme-toggle.tsx on the Next pages. */
(function () {
  "use strict";
  var KEY = "tilbudjagt_theme";
  var MOON = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  var SUN = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  function stored() { try { var v = localStorage.getItem(KEY); return v === "dark" || v === "light" ? v : null; } catch (_) { return null; } }
  function current() {
    var a = document.documentElement.getAttribute("data-tj-theme");
    if (a === "dark" || a === "light") return a;
    var s = stored(); if (s) return s;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function render() {
    var b = document.getElementById("tj-theme-toggle");
    if (!b) return;
    var dark = current() === "dark";
    var label = dark ? "Skift til lyst tema" : "Skift til mørkt tema";
    b.setAttribute("aria-label", label);
    b.setAttribute("title", label);
    b.setAttribute("data-tj-theme-current", dark ? "dark" : "light");
    b.innerHTML = (dark ? SUN : MOON) + '<span class="theme-btn-text" aria-hidden="true">' + (dark ? "Lyst tema" : "Mørkt tema") + "</span>";
  }
  function mount() {
    var host = document.querySelector(".header-actions");
    if (host && !document.getElementById("tj-theme-toggle")) {
      var b = document.createElement("button");
      b.type = "button";
      b.id = "tj-theme-toggle";
      b.className = "theme-btn";
      b.setAttribute("data-tj-theme-toggle", "1");
      b.addEventListener("click", function () {
        var next = current() === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-tj-theme", next);
        try { localStorage.setItem(KEY, next); } catch (_) { /* private mode */ }
        render();
      });
      host.insertBefore(b, host.firstChild);
    }
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
