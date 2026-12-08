/* ============================================================
   FOUNDRY - landing page interactions
   ============================================================ */

(function () {
  "use strict";

  const D = window.FOUNDRY_DATA;
  const F = window.Foundry;

  function initDaily() {
    const wrap = document.querySelector("[data-daily-options]");
    const feedback = document.querySelector("[data-daily-feedback]");
    if (!wrap || !feedback) return;
    const bug = D.dailyBug;
    const buttons = Array.from(wrap.querySelectorAll(".daily-option"));
    let solved = F.state().daily === bug.id;
    let attempts = 0;

    const renderSolved = function (message) {
      buttons.forEach(function (btn, i) {
        btn.disabled = true;
        btn.classList.remove("is-wrong");
        btn.classList.toggle("is-correct", i === bug.answer);
      });
      feedback.hidden = false;
      feedback.textContent = message || "Correct. " + bug.explain;
      feedback.style.borderColor = "rgba(96, 165, 250, 0.35)";
      feedback.style.background = "rgba(96, 165, 250, 0.055)";
      feedback.style.color = "var(--patina-pale)";
    };

    if (solved) renderSolved("Already solved today. " + bug.explain);

    buttons.forEach(function (btn, i) {
      const original = bug.options[i];
      btn.innerHTML = "";
      const key = document.createElement("span");
      key.className = "opt-key";
      key.textContent = String.fromCharCode(65 + i);
      btn.appendChild(key);
      btn.appendChild(document.createTextNode(" " + original));
      btn.addEventListener("click", function () {
        if (solved) return;
        if (i === bug.answer) {
          solved = true;
          const state = F.state();
          if (state.daily !== bug.id) {
            state.daily = bug.id;
            state.xp += 10;
            F.save();
          }
          renderSolved();
          F.toast("Daily bug closed. +10 XP", "success");
        } else {
          attempts += 1;
          btn.classList.add("is-wrong");
          btn.disabled = true;
          feedback.hidden = false;
          feedback.style.borderColor = "rgba(251, 113, 133, 0.4)";
          feedback.style.background = "rgba(251, 113, 133, 0.05)";
          feedback.style.color = "#fda4af";
          feedback.textContent = attempts === 1
            ? "Not quite. Watch the direction of i and ask what the guard expects."
            : "Still not it. The guard waits for i to reach 3, but i is walking away from it.";
        }
      });
    });
  }

  function trackProgress(track) {
    const state = F.state();
    const done = track.lessons.filter(function (lesson) {
      return state.lessons.indexOf(lesson.id) !== -1;
    }).length;
    return {
      done: done,
      total: track.lessons.length,
      pct: Math.round((done / track.lessons.length) * 100)
    };
  }

  function renderTracks() {
    const wrap = document.getElementById("landingTracks");
    if (!wrap) return;
    wrap.innerHTML = D.tracks.map(function (track, index) {
      const p = trackProgress(track);
      const meta = D.languages[track.lang];
      return (
        '<article class="track-card" data-accent="' + track.accent + '" data-reveal data-delay="' + (index % 2) * 90 + '">' +
          '<div class="track-card-head">' +
            '<span class="track-lang">' + meta.short + '</span>' +
            '<span class="track-index">' + (track.pro ? '<span class="tag-premium">PRO</span> ' : "") + 'TRACK ' + track.index + ' / ' + String(D.tracks.length).padStart(2, "0") + '</span>' +
          '</div>' +
          '<div>' +
            '<h3>' + track.title + '</h3>' +
            '<p>' + track.description + '</p>' +
          '</div>' +
          '<div class="track-meta">' +
            '<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p.pct + '" aria-label="' + meta.name + ' track progress"><i style="width:' + p.pct + '%"></i></div>' +
            '<span class="track-pct">' + p.done + '/' + p.total + ' · ' + p.pct + '%</span>' +
          '</div>' +
          '<a class="text-link" href="lab.html#course">' + (track.pro ? "Unlock with the pass" : "Enter the track") + ' ' + F.icon("arrow") + '</a>' +
        '</article>'
      );
    }).join("");

    // newly injected blocks need reveal treatment
    wrap.querySelectorAll("[data-reveal]").forEach(function (n) { n.classList.add("is-in"); });
  }

  function init() {
    initDaily();
    renderTracks();
    document.addEventListener("foundry:change", renderTracks);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
