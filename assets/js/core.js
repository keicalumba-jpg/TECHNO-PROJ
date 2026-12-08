/* ============================================================
   FOUNDRY, core: state, chrome, rendering helpers
   ============================================================ */

window.Foundry = (function () {
  "use strict";

  const KEY = "foundry.state.v1";
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const icons = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 6"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10" width="15" height="10.5" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 20h14"/></svg>'
  };

  function icon(name) { return icons[name] || icons.info; }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function defaultState() {
    return {
      xp: 0,
      solved: [],
      lessons: [],
      missions: {},
      badges: {},
      premium: false,
      streak: { count: 0, last: null },
      daily: null
    };
  }

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      const data = window.FOUNDRY_DATA;
      if (data) {
        const challengeIds = new Set(data.challenges.map(function (c) { return c.id; }));
        const lessonIds = new Set();
        data.tracks.forEach(function (track) {
          track.lessons.forEach(function (lesson) { lessonIds.add(lesson.id); });
        });
        parsed.solved = (parsed.solved || []).filter(function (id) { return challengeIds.has(id); });
        parsed.lessons = (parsed.lessons || []).filter(function (id) { return lessonIds.has(id); });
      }
      return Object.assign(base, parsed, {
        streak: Object.assign(base.streak, parsed.streak || {}),
        missions: Object.assign({}, parsed.missions || {}),
        badges: Object.assign({}, parsed.badges || {})
      });
    } catch (err) {
      return defaultState();
    }
  }

  function save() {
    const fresh = syncBadges();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) { /* storage may be unavailable */ }
    document.dispatchEvent(new CustomEvent("foundry:change", { detail: state }));
    updateGlobalXP();
    if (fresh.length) announceBadges(fresh);
  }

  function dateKey(d) {
    const dt = d || new Date();
    return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  }

  function touchStreak() {
    const today = dateKey();
    if (state.streak.last === today) return;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (state.streak.last === dateKey(yesterday)) state.streak.count += 1;
    else state.streak.count = 1;
    state.streak.last = today;
  }

  function addXP(amount) {
    state.xp = Math.max(0, state.xp + amount);
  }

  function markSolved(id, xp) {
    if (!id || state.solved.indexOf(id) !== -1) return false;
    state.solved.push(id);
    addXP(xp || 20);
    touchStreak();
    save();
    return true;
  }

  function markLesson(id, xp) {
    if (!id || state.lessons.indexOf(id) !== -1) return false;
    state.lessons.push(id);
    addXP(xp || 25);
    touchStreak();
    save();
    return true;
  }

  function claimMission(id, xp) {
    if (!id || state.missions[id]) return false;
    state.missions[id] = true;
    addXP(xp || 15);
    save();
    return true;
  }

  function isPremium() { return !!state.premium; }

  function unlockPremium() {
    state.premium = true;
    save();
  }


  function resetDemo() {
    try { localStorage.removeItem(KEY); } catch (err) { /* ignore */ }
    window.location.reload();
  }

  function levelInfo() {
    const level = Math.floor(state.xp / 100) + 1;
    const into = state.xp % 100;
    return { level, into, next: 100, pct: into };
  }

  function totalSolved() { return state.solved.length; }
  function totalLessons() { return state.lessons.length; }

  /* ---------------- rewards ---------------- */

  const BADGE_XP = 20;
  const DATA = window.FOUNDRY_DATA || { challenges: [], tracks: [] };

  function allLessonCount() {
    return DATA.tracks.reduce(function (sum, track) { return sum + track.lessons.length; }, 0);
  }

  function completeTracks(s) {
    return DATA.tracks.filter(function (track) {
      return track.lessons.every(function (lesson) { return s.lessons.indexOf(lesson.id) !== -1; });
    }).length;
  }

  const BADGES = [
    { id: "first-contact", name: "First contact", glyph: "01", desc: "Clear any challenge or lesson.", test: function (s) { return s.solved.length + s.lessons.length >= 1; } },
    { id: "ten-rounds", name: "Ten rounds", glyph: "02", desc: "Solve 10 code challenges.", test: function (s) { return s.solved.length >= 10; } },
    { id: "gym-cleared", name: "Gym cleared", glyph: "03", desc: "Solve every code challenge.", test: function (s) { return s.solved.length >= DATA.challenges.length; } },
    { id: "ten-lessons", name: "Ten lessons", glyph: "04", desc: "Finish 10 course lessons.", test: function (s) { return s.lessons.length >= 10; } },
    { id: "course-complete", name: "Course complete", glyph: "05", desc: "Finish every lesson in every track.", test: function (s) { return s.lessons.length >= allLessonCount(); } },
    { id: "polyglot", name: "Polyglot", glyph: "06", desc: "Complete three full tracks.", test: function (s) { return completeTracks(s) >= 3; } },
    { id: "streak-3", name: "Three-day streak", glyph: "07", desc: "Practise three days in a row.", test: function (s) { return s.streak.count >= 3; } },
    { id: "streak-7", name: "Week-long streak", glyph: "08", desc: "Practise seven days in a row.", test: function (s) { return s.streak.count >= 7; } },
    { id: "daily-bug", name: "Bug hunter", glyph: "09", desc: "Close a daily bug.", test: function (s) { return !!s.daily; } },
    { id: "level-5", name: "Level 5", glyph: "10", desc: "Reach level 5.", test: function (s) { return Math.floor(s.xp / 100) + 1 >= 5; } },
    { id: "level-10", name: "Level 10", glyph: "11", desc: "Reach level 10.", test: function (s) { return Math.floor(s.xp / 100) + 1 >= 10; } },
    { id: "bench-open", name: "Bench pass", glyph: "12", desc: "Unlock the full Arduino bench.", test: function (s) { return !!s.premium; } }
  ];

  function syncBadges() {
    const fresh = [];
    BADGES.forEach(function (badge) {
      if (state.badges[badge.id]) return;
      if (!badge.test(state)) return;
      state.badges[badge.id] = true;
      addXP(BADGE_XP);
      fresh.push(badge);
    });
    return fresh;
  }

  let badgeTimer = null;
  function announceBadges(list) {
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(function () {
      const names = list.map(function (badge) { return badge.name; });
      toast("Badge unlocked: " + names.join(", ") + " · +" + (list.length * BADGE_XP) + " XP", "success");
    }, 900);
  }

  function settleBadges() {
    if (!syncBadges().length) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) { /* ignore */ }
    updateGlobalXP();
  }

  let toastTimer = null;
  function toast(message, tone) {
    const el = $("#toast");
    if (!el) return;
    const slot = $(".toast-text", el);
    if (slot) slot.textContent = message;
    el.classList.toggle("is-success", tone === "success");
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-visible"); }, 3600);
  }

  function openModal(id) {
    const dialog = document.getElementById(id);
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    const focusable = dialog.querySelector("button, a, input");
    if (focusable) setTimeout(function () { focusable.focus(); }, 40);
  }

  function closeModal(dialog) {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    document.body.classList.remove("modal-open");
  }

  function updateGlobalXP() {
    const info = levelInfo();
    $$("[data-xp-level]").forEach(function (el) {
      el.textContent = "LVL " + String(info.level).padStart(2, "0");
    });
    $$("[data-xp-bar]").forEach(function (el) { el.style.width = info.pct + "%"; });
    $$("[data-xp-value]").forEach(function (el) { el.textContent = state.xp + " XP"; });
    $$("[data-pass-badge]").forEach(function (el) { el.hidden = !state.premium; });
    $$("[data-gate-cta]").forEach(function (el) {
      const label = el.querySelector("[data-gate-label]");
      if (state.premium) {
        el.classList.add("is-unlocked");
        if (label) label.textContent = "Bench unlocked: open it";
        if (el.tagName === "A") el.setAttribute("href", "lab.html#bench");
      }
    });
    $$("[data-solved-count]").forEach(function (el) { el.textContent = totalSolved(); });
    $$("[data-streak-count]").forEach(function (el) { el.textContent = state.streak.count; });
  }

  /* ---------------- syntax highlighting ---------------- */

  const KEYWORDS = {
    cpp: "include int void return for while if else const std cout endl vector using namespace class public private new delete bool double float char auto true false nullptr unsigned break continue switch case define".split(" "),
    python: "def class return for in if elif else import from as True False None and or not lambda while with try except pass raise yield print range len str int list dict".split(" "),
    java: "public class static void main String int double boolean new return if else for while extends implements interface private protected final this super null true false System out println args".split(" "),
    js: "const let var function return if else for while new class extends import export from default async await true false null undefined typeof console log setTimeout Promise resolve then filter map reduce".split(" "),
    ts: "const let var function return if else for while new class extends implements interface type enum import export from default async await true false null undefined unknown any never string number boolean void typeof keyof readonly as satisfies declare namespace console log".split(" "),
    rust: "fn let mut pub use mod struct enum impl trait match if else while for in loop return true false Some None Ok Err String Vec str usize i32 u32 u64 self Self println format ref move const type where break continue".split(" "),
    go: "package import func var const type struct interface map chan go defer return if else for range switch case default nil true false make new string int int32 int64 float64 bool byte rune error fmt Println Printf Sprintf close select".split(" "),
    c: "include define int void char return for while if else const struct sizeof unsigned long short float double printf malloc free NULL true false break continue switch case".split(" "),
    git: "git add commit switch branch checkout merge rebase reset log status stash diff remote origin push pull clone main HEAD soft mixed hard".split(" "),
    sql: "select from where join inner left right outer on group by having order limit offset insert into values update set delete create table primary key foreign references as distinct count sum avg min max null not and or in like between exists case when then end".split(" "),
    bash: "echo cd ls pwd export source if then else elif fi for in do done while read function return exit grep cat wc head tail chmod sudo mkdir rm cp mv true false".split(" ")
  };

  function highlightLine(line, lang) {
    if (lang === "db") lang = "sql";
    const keys = KEYWORDS[lang] || KEYWORDS.js;
    const kw = new Set(keys);
    const hashComments = lang === "python" || lang === "git" || lang === "bash";
    let re;
    if (lang === "sql") {
      re = /--[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*/g;
    } else if (hashComments) {
      re = /#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*/g;
    } else {
      re = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*/g;
    }
    let out = "";
    let last = 0;
    let m;
    while ((m = re.exec(line)) !== null) {
      const token = m[0];
      out += escapeHTML(line.slice(last, m.index));
      let cls = "";
      if (token.indexOf("//") === 0 || token.indexOf("/*") === 0 || token.indexOf("--") === 0 || (hashComments && token.indexOf("#") === 0)) cls = "tok-com";
      else if (token.charAt(0) === '"' || token.charAt(0) === "'") cls = "tok-str";
      else if (/^\d/.test(token)) cls = "tok-num";
      else if (kw.has(token)) cls = "tok-kw";
      else if (line.charAt(m.index + token.length) === "(") cls = "tok-fn";
      out += cls ? '<span class="' + cls + '">' + escapeHTML(token) + "</span>" : escapeHTML(token);
      last = m.index + token.length;
    }
    out += escapeHTML(line.slice(last));
    return out;
  }

  function highlight(code, lang) {
    return String(code).split("\n").map(function (line) {
      return '<span class="code-line">' + (line ? highlightLine(line, lang) : "&nbsp;") + "</span>";
    }).join("");
  }

  function setCode(el, code, lang) {
    if (!el) return;
    el.innerHTML = highlight(code, lang || "js");
  }

  /* ---------------- chrome ---------------- */

  function initNav() {
    const nav = $(".site-nav");
    if (nav) {
      const onScroll = function () { nav.classList.toggle("is-scrolled", window.scrollY > 12); };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    const toggle = $("[data-nav-toggle]");
    if (toggle) {
      toggle.addEventListener("click", function () {
        const open = document.body.classList.toggle("nav-open");
        toggle.setAttribute("aria-expanded", String(open));
        toggle.innerHTML = open ? icon("close") : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
      });
      $$(".nav-drawer a").forEach(function (a) {
        a.addEventListener("click", function () {
          document.body.classList.remove("nav-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
          document.body.classList.remove("nav-open");
          toggle.setAttribute("aria-expanded", "false");
          toggle.focus();
        }
      });
    }
  }

  function initReveal() {
    const nodes = $$("[data-reveal]");
    if (!nodes.length) return;
    if (REDUCED || !("IntersectionObserver" in window)) {
      nodes.forEach(function (n) { n.classList.add("is-in"); });
      return;
    }
    nodes.forEach(function (n, i) {
      if (n.dataset.delay) n.style.setProperty("--reveal-delay", n.dataset.delay + "ms");
      else if (i % 3) n.style.setProperty("--reveal-delay", (i % 3) * 90 + "ms");
    });
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    nodes.forEach(function (n) { io.observe(n); });
  }

  function initCounters() {
    const nodes = $$("[data-count]");
    if (!nodes.length) return;
    const run = function (el) {
      const target = parseInt(el.getAttribute("data-count"), 10) || 0;
      if (REDUCED) { el.textContent = target; return; }
      const start = performance.now();
      const dur = 1000;
      const tick = function (now) {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(target * eased);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.4 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  function initDialogs() {
    $$("dialog.modal").forEach(function (dialog) {
      dialog.addEventListener("click", function (e) {
        if (e.target === dialog) closeModal(dialog);
      });
      $$("[data-close]", dialog).forEach(function (btn) {
        btn.addEventListener("click", function () { closeModal(dialog); });
      });
    });
    document.addEventListener("click", function (e) {
      const trigger = e.target.closest("[data-open-gate]");
      if (trigger) {
        e.preventDefault();
        if (isPremium()) { window.location.href = "lab.html#bench"; return; }
        openModal("gateModal");
      }
    });
    const unlock = $("[data-unlock-demo]");
    if (unlock) {
      unlock.addEventListener("click", function () {
        unlockPremium();
        closeModal(document.getElementById("gateModal"));
        toast("Demo Pass unlocked. The full bench is open.", "success");
        if (typeof window.onPremiumUnlock === "function") window.onPremiumUnlock();
      });
    }
  }

  function init() {
    settleBadges();
    initNav();
    initReveal();
    initCounters();
    initDialogs();
    updateGlobalXP();
  }

  document.addEventListener("DOMContentLoaded", init);

  return {
    state: function () { return state; },
    save: save,
    markSolved: markSolved,
    markLesson: markLesson,
    claimMission: claimMission,
    isPremium: isPremium,
    unlockPremium: unlockPremium,
    resetDemo: resetDemo,
    levelInfo: levelInfo,
    totalSolved: totalSolved,
    totalLessons: totalLessons,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    updateGlobalXP: updateGlobalXP,
    icon: icon,
    escapeHTML: escapeHTML,
    highlight: highlight,
    setCode: setCode,
    dateKey: dateKey,
    badges: BADGES,
    reduced: REDUCED,
    $: $,
    $$: $$
  };
})();
