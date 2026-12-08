/* ============================================================
   EIGENPLAY - theme switch (dark default, light persisted)
   ============================================================ */

(function () {
  "use strict";

  var KEY = "foundry.theme";
  var root = document.documentElement;
  var meta = document.querySelector('meta[name="theme-color"]');

  function current() {
    return root.dataset.theme === "light" ? "light" : "dark";
  }

  function apply(theme) {
    if (theme === "light") root.dataset.theme = "light";
    else delete root.dataset.theme;

    if (meta) meta.setAttribute("content", theme === "light" ? "#F5F7FA" : "#0A0A0A");

    var next = theme === "light" ? "dark" : "light";
    Array.prototype.forEach.call(
      document.querySelectorAll("[data-theme-toggle]"),
      function (btn) {
        btn.setAttribute("aria-label", "Switch to " + next + " mode");
        btn.setAttribute("title", "Switch to " + next + " mode");
      }
    );
  }

  function set(theme) {
    try { localStorage.setItem(KEY, theme); } catch (err) { /* storage may be unavailable */ }
    apply(theme);
  }

  var sequence = 0;

  function reduceMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function clearReveal() {
    root.style.removeProperty("--theme-x");
    root.style.removeProperty("--theme-y");
    root.style.removeProperty("--theme-r");
  }

  function switchTheme(theme, btn) {
    if (reduceMotion() || typeof document.startViewTransition !== "function") {
      set(theme);
      return;
    }
    var rect = btn.getBoundingClientRect();
    var x = Math.round(rect.left + rect.width / 2);
    var y = Math.round(rect.top + rect.height / 2);
    var farX = Math.max(x, window.innerWidth - x);
    var farY = Math.max(y, window.innerHeight - y);
    var radius = Math.ceil(Math.sqrt(farX * farX + farY * farY));
    root.style.setProperty("--theme-x", x + "px");
    root.style.setProperty("--theme-y", y + "px");
    root.style.setProperty("--theme-r", radius + "px");

    var id = ++sequence;
    try {
      var transition = document.startViewTransition(function () { set(theme); });
      transition.finished.finally(function () {
        if (id === sequence) clearReveal();
      });
    } catch (err) {
      clearReveal();
      set(theme);
    }
  }

  apply(current());

  document.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-theme-toggle]");
    if (!btn) return;
    switchTheme(current() === "light" ? "dark" : "light", btn);
  });
})();
