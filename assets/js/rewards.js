/* ============================================================
   EIGENPLAY - rewards panel: level, stats, badges
   ============================================================ */

(function () {
  "use strict";

  const D = window.FOUNDRY_DATA;
  const F = window.Foundry;

  function pad(n) { return String(n).padStart(2, "0"); }

  const LADDER = [
    { name: "N. Villanueva", xp: 940 },
    { name: "A. Reyes", xp: 865 },
    { name: "J. Dela Cruz", xp: 790 },
    { name: "K. Bautista", xp: 705 },
    { name: "M. Santos", xp: 620 },
    { name: "R. Aquino", xp: 545 },
    { name: "L. Garcia", xp: 470 },
    { name: "S. Lim", xp: 395 },
    { name: "T. Navarro", xp: 320 },
    { name: "E. Ramos", xp: 250 },
    { name: "P. Mendoza", xp: 180 },
    { name: "C. Torres", xp: 110 }
  ];

  function levelOf(xp) { return Math.floor(xp / 100) + 1; }

  function renderLadder() {
    const list = F.$("[data-leaderboard]");
    if (!list) return;
    const you = { name: "You", xp: F.state().xp, you: true };
    const rows = LADDER.map(function (rival) { return { name: rival.name, xp: rival.xp }; });
    rows.push(you);
    rows.sort(function (a, b) {
      if (b.xp !== a.xp) return b.xp - a.xp;
      if (a.you) return -1;
      if (b.you) return 1;
      return 0;
    });
    const youIndex = rows.indexOf(you);
    const shown = rows.slice(0, 10);
    if (youIndex >= 10) shown.length = 9;

    function rowHTML(row, index) {
      const rank = index + 1;
      let sub = "LVL " + pad(levelOf(row.xp));
      if (row.you) {
        sub += rank === 1
          ? " · top of the cohort"
          : " · " + (rows[rank - 2].xp - row.xp + 1) + " XP to pass " + rows[rank - 2].name;
      }
      return (
        '<li class="ladder-row' + (row.you ? " is-you" : "") + (rank <= 3 ? " is-podium" : "") + '"' + (row.you ? ' aria-current="true"' : "") + ">" +
          '<span class="ladder-rank">' + pad(rank) + "</span>" +
          '<span class="ladder-who"><b>' + F.escapeHTML(row.name) + "</b><span>" + F.escapeHTML(sub) + "</span></span>" +
          '<span class="ladder-xp">' + row.xp + " <small>XP</small></span>" +
        "</li>"
      );
    }

    let html = shown.map(rowHTML).join("");
    if (youIndex >= 10) {
      html += '<li class="ladder-gap" aria-hidden="true">···</li>' + rowHTML(you, youIndex);
    }
    list.innerHTML = html;
  }

  function renderLevel() {
    const state = F.state();
    const info = F.levelInfo();
    F.$$("[data-reward-level]").forEach(function (el) {
      el.textContent = "LEVEL " + pad(info.level);
    });
    F.$$("[data-reward-bar]").forEach(function (el) { el.style.width = info.pct + "%"; });
    F.$$(".reward-bar").forEach(function (el) { el.setAttribute("aria-valuenow", String(info.pct)); });
    F.$$("[data-reward-xp]").forEach(function (el) { el.textContent = state.xp + " XP"; });
    F.$$("[data-reward-next]").forEach(function (el) {
      el.textContent = (info.next - info.into) + " XP to level " + (info.level + 1);
    });
  }

  function renderStats() {
    const state = F.state();
    const earned = F.badges.filter(function (badge) { return state.badges[badge.id]; }).length;
    F.$$("[data-rewards-earned]").forEach(function (el) { el.textContent = earned + " / " + F.badges.length + " badges"; });
    F.$$("[data-reward-badges]").forEach(function (el) { el.textContent = earned; });
    F.$$("[data-reward-total-xp]").forEach(function (el) { el.textContent = state.xp; });
    F.$$("[data-reward-challenges]").forEach(function (el) { el.textContent = state.solved.length + "/" + D.challenges.length; });
    F.$$("[data-reward-lessons]").forEach(function (el) {
      const all = D.tracks.reduce(function (sum, track) { return sum + track.lessons.length; }, 0);
      el.textContent = state.lessons.length + "/" + all;
    });
  }

  function renderBadges() {
    const grid = F.$("[data-badge-grid]");
    if (!grid) return;
    const state = F.state();
    grid.innerHTML = F.badges.map(function (badge) {
      const earned = !!state.badges[badge.id];
      return (
        '<article class="badge-tile' + (earned ? " is-earned" : "") + '">' +
          '<span class="badge-mark" aria-hidden="true">' + badge.glyph + "</span>" +
          '<div class="badge-copy"><h3>' + F.escapeHTML(badge.name) + "</h3><p>" + F.escapeHTML(badge.desc) + "</p></div>" +
          '<span class="badge-state">' + (earned ? "earned" : "locked") + "</span>" +
        "</article>"
      );
    }).join("");
  }

  function render() {
    if (!F.$("[data-badge-grid]")) return;
    renderLevel();
    renderStats();
    renderLadder();
    renderBadges();
  }

  function init() {
    if (!F || !F.badges) return;
    render();
    document.addEventListener("foundry:change", render);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
