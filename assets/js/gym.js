/* ============================================================
   FOUNDRY, code gym
   ============================================================ */

(function () {
  "use strict";

  const D = window.FOUNDRY_DATA;
  const F = window.Foundry;

  let lang = "cpp";
  let currentId = null;
  let selection = null;
  let checked = false;

  function langChallenges(id) {
    return D.challenges.filter(function (c) { return c.lang === id; });
  }

  function currentChallenge() {
    return D.challenges.find(function (c) { return c.id === currentId; }) || langChallenges(lang)[0];
  }

  function pickInitial(id) {
    const list = langChallenges(id);
    const unsolved = list.find(function (c) { return F.state().solved.indexOf(c.id) === -1; });
    return (unsolved || list[0]).id;
  }

  function updateStats() {
    const solved = F.state().solved.length;
    const info = F.levelInfo();
    F.$$("[data-gym-xp]").forEach(function (el) { el.textContent = F.state().xp; });
    F.$$("[data-gym-solved]").forEach(function (el) { el.textContent = solved + "/" + D.challenges.length; });
    F.$$("[data-gym-streak]").forEach(function (el) { el.textContent = F.state().streak.count; });
    F.$$("[data-gym-level]").forEach(function (el) { el.textContent = "LVL " + String(info.level).padStart(2, "0"); });
  }

  function renderLangTabs() {
    F.$$(".lang-tab").forEach(function (tab) {
      const on = tab.getAttribute("data-lang") === lang;
      tab.setAttribute("aria-selected", String(on));
    });
  }

  function renderList() {
    const wrap = F.$("[data-challenge-list]");
    if (!wrap) return;
    const state = F.state();
    wrap.innerHTML = langChallenges(lang).map(function (c, i) {
      const solved = state.solved.indexOf(c.id) !== -1;
      const active = c.id === currentId;
      return (
        '<button class="challenge-row' + (active ? " is-active" : "") + (solved ? " is-solved" : "") + '" type="button" data-challenge="' + c.id + '">' +
          '<span class="row-num">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<span class="row-title">' + F.escapeHTML(c.title) + "</span>" +
          '<span class="row-state" aria-label="' + (solved ? "solved" : "unsolved") + '">' + (solved ? F.icon("check") : "") + "</span>" +
        "</button>"
      );
    }).join("");
    wrap.querySelectorAll("[data-challenge]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        currentId = btn.getAttribute("data-challenge");
        selection = null;
        checked = false;
        renderList();
        renderChallenge();
      });
    });
  }

  function optionClass(i, ch, solved) {
    const classes = ["option"];
    if (solved || checked) {
      if (i === ch.answer) classes.push("is-correct");
      else if (selection === i) classes.push("is-wrong");
      if (selection === i) classes.push("is-selected");
      classes.push("is-disabled");
    } else if (selection === i) {
      classes.push("is-selected");
    }
    return classes.join(" ");
  }

  function renderChallenge() {
    const wrap = F.$("[data-challenge-main]");
    if (!wrap) return;
    const ch = currentChallenge();
    if (!ch) return;
    currentId = ch.id;
    const solved = F.state().solved.indexOf(ch.id) !== -1;
    if (solved) checked = true;
    const meta = D.languages[ch.lang];
    const selected = solved ? ch.answer : selection;

    const dots = [1, 2, 3].map(function (n) {
      return '<i class="' + (n <= ch.level ? "on" : "") + '"></i>';
    }).join("");

    const options = ch.options.map(function (text, i) {
      return (
        '<button class="' + optionClass(i, ch, solved) + '" type="button" role="radio" aria-checked="' + (selected === i) + '">' +
          '<span class="opt-key">' + String.fromCharCode(65 + i) + "</span>" +
          '<span>' + F.escapeHTML(text) + "</span>" +
        "</button>"
      );
    }).join("");

    let feedback = "";
    if (solved) {
      feedback = '<div class="feedback is-correct">' + F.icon("check") + '<div><b>Correct.</b> ' + F.escapeHTML(ch.explain) + "</div></div>";
    } else if (checked && selection != null) {
      const right = selection === ch.answer;
      feedback = '<div class="feedback ' + (right ? "is-correct" : "is-wrong") + '">' + F.icon(right ? "check" : "info") +
        "<div><b>" + (right ? "Correct." : "Not quite. The answer is " + String.fromCharCode(65 + ch.answer) + ".") + "</b> " +
        F.escapeHTML(ch.explain) + "</div></div>";
    }

    const actionLabel = solved || checked ? "Next challenge" : "Check answer";

    wrap.innerHTML =
      '<div class="challenge-top">' +
        '<div class="challenge-tags">' +
          '<span class="chip chip--gold">' + meta.name + "</span>" +
          '<span class="chip">' + ch.type + "</span>" +
          (solved ? '<span class="chip chip--patina">solved</span>' : "") +
          '<span class="level-dots" aria-label="Difficulty ' + ch.level + ' of 3">' + dots + "</span>" +
        "</div>" +
        '<span class="xp-pill">+' + ch.xp + " XP</span>" +
      "</div>" +
      '<div class="challenge-body">' +
        "<h2>" + F.escapeHTML(ch.title) + "</h2>" +
        '<p class="challenge-prompt">' + F.escapeHTML(ch.prompt) + "</p>" +
        '<pre class="code-block" aria-label="Code sample"><code>' + F.highlight(ch.code, ch.lang) + "</code></pre>" +
        '<div class="options" role="radiogroup" aria-label="Answer choices">' + options + "</div>" +
        '<div class="quiz-actions">' +
          '<button class="btn btn--gold btn--sm" type="button" data-check>' + actionLabel + "</button>" +
          '<span class="quiz-hint">' + (solved ? "XP already banked" : "one commit per read") + "</span>" +
        "</div>" +
        '<div data-quiz-feedback>' + feedback + "</div>" +
      "</div>";

    wrap.querySelectorAll(".option").forEach(function (btn, i) {
      btn.disabled = solved || checked;
      btn.addEventListener("click", function () {
        if (solved || checked) return;
        selection = i;
        renderChallenge();
      });
    });

    const checkBtn = wrap.querySelector("[data-check]");
    if (checkBtn) {
      if (!solved && !checked) checkBtn.disabled = selection == null;
      checkBtn.addEventListener("click", function () {
        if (solved || checked) { nextChallenge(); return; }
        if (selection == null) return;
        checked = true;
        const correct = selection === ch.answer;
        if (correct) {
          const isNew = F.markSolved(ch.id, ch.xp);
          if (isNew) F.toast("Challenge cleared. +" + ch.xp + " XP", "success");
          updateStats();
          renderList();
        }
        renderChallenge();
        const fb = wrap.querySelector(".feedback");
        if (fb) fb.scrollIntoView({ block: "nearest", behavior: F.reduced ? "auto" : "smooth" });
      });
    }
  }

  function nextChallenge() {
    const list = langChallenges(lang);
    const idx = list.findIndex(function (c) { return c.id === currentId; });
    const next = list[(idx + 1) % list.length];
    currentId = next.id;
    selection = null;
    checked = false;
    renderList();
    renderChallenge();
  }

  function init() {
    if (!F.$("[data-challenge-main]")) return;
    currentId = pickInitial(lang);
    renderLangTabs();
    renderList();
    renderChallenge();
    updateStats();
    F.$$(".lang-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        lang = tab.getAttribute("data-lang");
        currentId = pickInitial(lang);
        selection = null;
        checked = false;
        renderLangTabs();
        renderList();
        renderChallenge();
      });
    });
    document.addEventListener("foundry:change", function () {
      updateStats();
      renderList();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
