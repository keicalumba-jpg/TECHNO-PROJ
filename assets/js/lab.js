/* ============================================================
   EIGENPLAY, lab shell: tabs, hash routing, reset
   ============================================================ */

(function () {
  "use strict";

  const F = window.Foundry;

  const TABS = ["gym", "course", "playground", "bench", "rewards"];
  const TITLES = {
    gym: "Code challenges",
    course: "Course modules",
    playground: "Playground",
    bench: "The Arduino bench",
    rewards: "Rewards"
  };

  let tab = "gym";

  function tabFromHash() {
    const value = (location.hash || "").replace("#", "");
    return TABS.indexOf(value) !== -1 ? value : "gym";
  }

  function setHash(value) {
    if (location.hash !== "#" + value) {
      history.pushState(null, "", "#" + value);
    }
    applyTab(value, false);
  }

  function applyTab(value, scrollToTop) {
    const changed = tab !== value;
    tab = value;
    TABS.forEach(function (name) {
      const panel = document.querySelector('[data-panel="' + name + '"]');
      const tabBtn = document.querySelector('[data-tab="' + name + '"]');
      const on = name === value;
      if (panel) panel.hidden = !on;
      if (tabBtn) {
        tabBtn.setAttribute("aria-selected", String(on));
        tabBtn.setAttribute("tabindex", on ? "0" : "-1");
      }
    });
    F.$$("[data-nav-tab]").forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("data-nav-tab") === value);
    });
    document.title = "Eigenplay Lab: " + (TITLES[value] || "Lab");

    if (window.FoundryBench) {
      window.FoundryBench.setActive(value === "bench");
      if (value !== "bench") window.FoundryBench.stop();
    }
    if ((scrollToTop || changed) && !F.reduced) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function initTabs() {
    const tabs = F.$$("[data-tab]");
    tabs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setHash(btn.getAttribute("data-tab"));
      });
      btn.addEventListener("keydown", function (e) {
        const idx = tabs.indexOf(btn);
        let next = null;
        if (e.key === "ArrowRight") next = tabs[(idx + 1) % tabs.length];
        else if (e.key === "ArrowLeft") next = tabs[(idx - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          next.focus();
          setHash(next.getAttribute("data-tab"));
        }
      });
    });
    window.addEventListener("hashchange", function () {
      applyTab(tabFromHash(), false);
    });
  }

  function initReset() {
    F.$$("[data-reset-demo]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (window.confirm("Reset all local Eigenplay data? This clears XP, badges, progress and the demo unlock.")) {
          F.resetDemo();
        }
      });
    });
  }

  function init() {
    tab = tabFromHash();
    initTabs();
    initReset();
    applyTab(tab, false);
    F.updateGlobalXP();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
