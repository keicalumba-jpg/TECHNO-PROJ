/* ============================================================
   FOUNDRY, coursework player
   ============================================================ */

(function () {
  "use strict";

  const D = window.FOUNDRY_DATA;
  const F = window.Foundry;

  let currentId = null;
  let selection = null;
  let checked = false;
  let wasPremium = null;

  function isLocked(track) {
    return !!track.pro && !F.isPremium();
  }

  function allLessons() {
    const list = [];
    D.tracks.forEach(function (track) {
      track.lessons.forEach(function (lesson) { list.push({ track: track, lesson: lesson }); });
    });
    return list;
  }

  function openLessons() {
    return allLessons().filter(function (item) { return !isLocked(item.track); });
  }

  function trackStats(track) {
    const state = F.state();
    const done = track.lessons.filter(function (l) { return state.lessons.indexOf(l.id) !== -1; }).length;
    return { done: done, total: track.lessons.length, pct: Math.round((done / track.lessons.length) * 100) };
  }

  function awardTrack(track) {
    const state = F.state();
    const done = track.lessons.every(function (l) { return state.lessons.indexOf(l.id) !== -1; });
    if (!done) return false;
    return F.claimMission("track-" + track.id, 50);
  }

  function currentLesson() {
    return D.tracks.reduce(function (found, track) {
      if (found) return found;
      const lesson = track.lessons.find(function (l) { return l.id === currentId; });
      return lesson ? { track: track, lesson: lesson } : null;
    }, null);
  }

  function updateCourseMeta() {
    const total = F.state().lessons.length;
    const all = allLessons().length;
    F.$$("[data-course-progress]").forEach(function (el) { el.textContent = total + " / " + all + " lessons"; });
    const rail = F.$("[data-track-rail]");
    if (rail) {
      D.tracks.forEach(function (track) {
        const group = rail.querySelector('[data-track-group="' + track.id + '"]');
        if (!group) return;
        const p = trackStats(track);
        const ring = group.querySelector(".track-ring");
        if (ring) {
          ring.style.setProperty("--p", p.pct + "%");
          const label = ring.querySelector("span");
          if (label) label.textContent = p.pct + "%";
        }
        const sub = group.querySelector(".track-head-text span");
        if (sub) {
          sub.textContent = isLocked(track)
            ? D.languages[track.lang].name + " / PRO track"
            : D.languages[track.lang].name + " / " + p.done + " of " + p.total;
        }
        group.querySelectorAll(".lesson-link").forEach(function (link) {
          link.classList.toggle("is-done", F.state().lessons.indexOf(link.getAttribute("data-lesson")) !== -1);
        });
      });
    }
  }

  function renderRail() {
    const rail = F.$("[data-track-rail]");
    if (!rail) return;
    rail.innerHTML = D.tracks.map(function (track) {
      const p = trackStats(track);
      const locked = isLocked(track);
      return (
        '<div class="track-group' + (locked ? " is-locked" : "") + '" data-track-group="' + track.id + '">' +
          '<button class="track-head" type="button" data-track-toggle="' + track.id + '" data-accent="' + track.accent + '" aria-expanded="true">' +
            '<span class="lang-square">' + D.languages[track.lang].short + "</span>" +
            '<span class="track-head-text"><strong>' + F.escapeHTML(track.title) + "</strong><span>" + (locked ? D.languages[track.lang].name + " / PRO track" : D.languages[track.lang].name + " / " + p.done + " of " + p.total) + "</span></span>" +
            (locked ? '<span class="tag-premium track-pro">PRO</span>' : "") +
            '<span class="track-ring" style="--p:' + p.pct + '%"><span>' + p.pct + "%</span></span>" +
          "</button>" +
          '<div class="lesson-links">' +
            track.lessons.map(function (lesson) {
              const solved = F.state().lessons.indexOf(lesson.id) !== -1;
              return (
                '<button class="lesson-link' + (solved ? " is-done" : "") + '" data-lesson="' + lesson.id + '" type="button">' +
                  '<span class="dot"></span><span>' + F.escapeHTML(lesson.title) + '</span><span class="time">' + lesson.time + "m</span>" +
                "</button>"
              );
            }).join("") +
          "</div>" +
        "</div>"
      );
    }).join("");

    rail.querySelectorAll("[data-lesson]").forEach(function (btn) {
      if (btn.getAttribute("data-lesson") === currentId) btn.classList.add("is-active");
      btn.addEventListener("click", function () {
        currentId = btn.getAttribute("data-lesson");
        selection = null;
        checked = false;
        renderRail();
        renderPlayer();
        if (window.innerWidth < 981) {
          const player = F.$("[data-lesson-player]");
          if (player) player.scrollIntoView({ behavior: F.reduced ? "auto" : "smooth", block: "start" });
        }
      });
    });

    rail.querySelectorAll("[data-track-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const group = btn.closest(".track-group");
        const collapsed = group.classList.toggle("is-collapsed");
        btn.setAttribute("aria-expanded", String(!collapsed));
      });
    });
  }

  function renderLock(wrap, track) {
    const meta = D.languages[track.lang];
    const proTracks = D.tracks.filter(function (t) { return t.pro; });
    const included = proTracks.map(function (t) {
      return '<li>' + F.escapeHTML(t.name) + " · " + t.lessons.length + " lessons</li>";
    }).join("");
    wrap.innerHTML =
      '<div class="lesson-head">' +
        '<p class="lesson-crumb"><span>' + meta.name + "</span><span>/</span><b>" + F.escapeHTML(track.title) + "</b><span>/</span><span>locked</span></p>" +
        "<h2>" + F.escapeHTML(track.title) + "</h2>" +
        '<div class="lesson-head-meta">' +
          '<span class="tag-premium">PRO</span>' +
          '<span class="chip chip--gold">' + track.lessons.length + " lessons</span>" +
          '<span class="chip">' + F.escapeHTML(meta.name) + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="lesson-body lesson-lock">' +
        '<p class="lesson-summary">' + F.escapeHTML(track.description) + " This track sits in the Bench Pass. Unlock the demo to open it, the same local pass that opens the Arduino bench and Mentor, with no payment taken.</p>" +
        '<p class="lock-heading">The pass opens ' + proTracks.length + " tracks</p>" +
        '<ul class="lesson-points">' + included + "</ul>" +
        '<div class="lock-actions">' +
          '<button class="btn btn--gold" type="button" data-course-unlock>Unlock demo pass (free)' + F.icon("arrow") + "</button>" +
          '<span class="quiz-hint">stored in this browser only</span>' +
        "</div>" +
      "</div>";

    const unlock = wrap.querySelector("[data-course-unlock]");
    if (unlock) unlock.addEventListener("click", function () {
      F.unlockPremium();
      selection = null;
      checked = false;
      renderRail();
      renderPlayer();
      updateCourseMeta();
      F.toast("Demo Pass unlocked. PRO tracks are open.", "success");
    });
  }

  function renderPlayer() {
    const wrap = F.$("[data-lesson-player]");
    if (!wrap) return;
    const item = currentLesson();
    if (!item) return;
    const track = item.track;
    if (isLocked(track)) { renderLock(wrap, track); return; }
    const lesson = item.lesson;
    const solved = F.state().lessons.indexOf(lesson.id) !== -1;
    if (solved) checked = true;
    const meta = D.languages[track.lang];
    const lessonIndex = track.lessons.indexOf(lesson) + 1;
    const selected = solved ? lesson.quiz.answer : selection;

    const options = lesson.quiz.options.map(function (text, i) {
      let cls = "option";
      if (solved || checked) {
        if (i === lesson.quiz.answer) cls += " is-correct";
        else if (selection === i) cls += " is-wrong";
        if (selection === i) cls += " is-selected";
      } else if (selection === i) {
        cls += " is-selected";
      }
      return (
        '<button class="' + cls + '" type="button" role="radio" aria-checked="' + (selected === i) + '">' +
          '<span class="opt-key">' + String.fromCharCode(65 + i) + "</span>" +
          '<span>' + F.escapeHTML(text) + "</span>" +
        "</button>"
      );
    }).join("");

    let feedback = "";
    if (solved) {
      feedback = '<div class="feedback is-correct">' + F.icon("check") + "<div><b>Checkpoint cleared.</b> " + F.escapeHTML(lesson.quiz.explain) + "</div></div>";
    } else if (checked && selection != null) {
      const right = selection === lesson.quiz.answer;
      feedback = '<div class="feedback ' + (right ? "is-correct" : "is-wrong") + '">' + F.icon(right ? "check" : "info") +
        "<div><b>" + (right ? "Correct." : "Not quite. The answer is " + String.fromCharCode(65 + lesson.quiz.answer) + ".") + "</b> " +
        F.escapeHTML(lesson.quiz.explain) + "</div></div>";
    }

    const complete = solved
      ? '<div class="lesson-complete">' + F.icon("check") + "<div><b>+25 XP banked.</b> One more system you can explain. Take it to the challenges or keep the track moving.</div></div>"
      : "";

    wrap.innerHTML =
      '<div class="lesson-head">' +
        '<p class="lesson-crumb"><span>' + meta.name + "</span><span>/</span><b>" + F.escapeHTML(track.title) + "</b><span>/</span><span>lesson " + lessonIndex + " of " + track.lessons.length + "</span></p>" +
        "<h2>" + F.escapeHTML(lesson.title) + "</h2>" +
        '<div class="lesson-head-meta">' +
          '<span class="chip chip--gold">' + lesson.time + " min</span>" +
          '<span class="chip">' + F.escapeHTML(lesson.tag) + "</span>" +
          '<span class="chip chip--patina">' + (solved ? "complete" : "+25 XP") + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="lesson-body">' +
        '<p class="lesson-summary">' + F.escapeHTML(lesson.summary) + "</p>" +
        '<ul class="lesson-points">' + lesson.points.map(function (p) { return "<li>" + F.escapeHTML(p) + "</li>"; }).join("") + "</ul>" +
        '<pre class="code-block" aria-label="Lesson code"><code>' + F.highlight(lesson.code, track.lang) + "</code></pre>" +
        '<div class="lesson-quiz">' +
          "<h3>Checkpoint</h3>" +
          '<p class="q-text">' + F.escapeHTML(lesson.quiz.q) + "</p>" +
          '<div class="options" role="radiogroup" aria-label="Checkpoint question">' + options + "</div>" +
          '<div data-lesson-feedback>' + feedback + "</div>" +
          '<div class="lesson-actions">' +
            '<button class="btn ' + (solved || checked ? "btn--ghost" : "btn--gold") + ' btn--sm" type="button" data-lesson-action>' +
              (solved || checked ? "Next lesson" : "Check checkpoint") + F.icon("arrow") +
            "</button>" +
            '<span class="quiz-hint">' + (solved ? "already banked" : "commit before you peek") + "</span>" +
          "</div>" +
        "</div>" +
        complete +
      "</div>";

    wrap.querySelectorAll(".option").forEach(function (btn, i) {
      btn.disabled = solved || checked;
      btn.addEventListener("click", function () {
        if (solved || checked) return;
        selection = i;
        renderPlayer();
      });
    });

    const action = wrap.querySelector("[data-lesson-action]");
    if (action) {
      if (!solved && !checked) action.disabled = selection == null;
      action.addEventListener("click", function () {
        if (solved || checked) { goNext(); return; }
        if (selection == null) return;
        checked = true;
        if (selection === lesson.quiz.answer) {
          const isNew = F.markLesson(lesson.id, 25);
          if (isNew) F.toast("Lesson complete. +25 XP", "success");
          updateCourseMeta();
          renderRail();
          if (isNew && awardTrack(track)) F.toast("Track finished: " + track.title + ". +50 XP", "success");
        }
        renderPlayer();
      });
    }
  }

  function goNext() {
    const list = openLessons();
    const idx = list.findIndex(function (item) { return item.lesson.id === currentId; });
    const next = list[(idx + 1) % list.length];
    currentId = next.lesson.id;
    selection = null;
    checked = false;
    renderRail();
    renderPlayer();
    if (!F.reduced) {
      const player = F.$("[data-lesson-player]");
      if (player && window.innerWidth >= 981) player.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function init() {
    const wrap = F.$("[data-lesson-player]");
    if (!wrap) return;
    const list = allLessons();
    const state = F.state();
    const pool = openLessons();
    const firstUnsolved = pool.find(function (item) { return state.lessons.indexOf(item.lesson.id) === -1; });
    currentId = (firstUnsolved || pool[0] || list[0]).lesson.id;
    renderRail();
    renderPlayer();
    updateCourseMeta();
    wasPremium = F.isPremium();

    document.addEventListener("foundry:change", function () {
      const premium = F.isPremium();
      if (premium !== wasPremium) {
        wasPremium = premium;
        renderRail();
        renderPlayer();
      }
      updateCourseMeta();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
