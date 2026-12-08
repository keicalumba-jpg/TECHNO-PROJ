/* ============================================================
   FOUNDRY, mentor: on-device curriculum assistant (premium)
   ============================================================ */

(function () {
  "use strict";

  const F = window.Foundry;
  const DATA = window.FOUNDRY_DATA || { languages: {}, challenges: [], tracks: [] };

  const STOP = ("the a an and or of in on to for with about what whats how why does do did is are was were " +
    "this that these those my me i you your it its can could should would please tell show give want need " +
    "some any there here from at by as be been being get got into out up down").split(" ");

  const LANG_CUES = [
    ["c++", "cpp"], ["cpp", "cpp"], ["python", "python"], ["py", "python"], ["javascript", "js"],
    ["java", "java"], ["typescript", "ts"], ["rust", "rust"], ["golang", "go"], ["sql", "sql"],
    ["git", "git"], ["bash", "bash"], ["shell", "bash"]
  ];

  const CHIPS = ["My progress", "What should I study next?", "Explain pointers", "Random challenge"];

  let els = null;
  let messages = [];
  let introShown = false;
  let busyTimer = null;

  const POS_KEY = "foundry.mentor.pos";
  let fabPos = null;
  let drag = null;
  let suppressClick = false;

  const TIP_FIRST = 11000;
  const TIP_EVERY = 42000;
  const TIP_VISIBLE = 9000;
  let tipEl = null;
  let tipText = null;
  let tipFirstTimer = null;
  let tipInterval = null;
  let tipHideTimer = null;
  let tipsMuted = false;
  let lastTip = "";

  const lessonList = (DATA.tracks || []).reduce(function (acc, track) {
    track.lessons.forEach(function (lesson) { acc.push({ track: track, lesson: lesson }); });
    return acc;
  }, []);

  function tokens(q) {
    return q.split(" ").filter(function (t) { return t.length > 2 && STOP.indexOf(t) === -1; });
  }

  function detectLang(q) {
    for (let i = 0; i < LANG_CUES.length; i++) {
      const cue = LANG_CUES[i][0];
      if (new RegExp("(^|\\s)" + cue.replace(/\+/g, "\\+") + "(\\s|$)").test(q)) return LANG_CUES[i][1];
    }
    return null;
  }

  function langName(id) {
    return (DATA.languages[id] && DATA.languages[id].name) || id;
  }

  function scoreChallenge(ch, words, lang) {
    const title = ch.title.toLowerCase();
    const prompt = ch.prompt.toLowerCase();
    const explain = ch.explain.toLowerCase();
    let score = 0;
    words.forEach(function (w) {
      if (title.indexOf(w) !== -1) score += 3;
      if (prompt.indexOf(w) !== -1) score += 1;
      if (explain.indexOf(w) !== -1) score += 1;
    });
    if (lang && ch.lang === lang) score += 1;
    return score;
  }

  function bestChallenge(q) {
    const words = tokens(q);
    if (!words.length) return null;
    const lang = detectLang(q);
    let best = null;
    DATA.challenges.forEach(function (ch) {
      const score = scoreChallenge(ch, words, lang);
      if (!best || score > best.score) best = { item: ch, score: score };
    });
    return best && best.score >= 3 ? best : null;
  }

  function scoreLesson(entry, words) {
    const l = entry.lesson;
    const title = l.title.toLowerCase();
    const summary = l.summary.toLowerCase();
    const tag = l.tag.toLowerCase();
    const points = l.points.join(" ").toLowerCase();
    let score = 0;
    words.forEach(function (w) {
      if (title.indexOf(w) !== -1) score += 4;
      if (tag.indexOf(w) !== -1) score += 1;
      if (summary.indexOf(w) !== -1) score += 1;
      if (points.indexOf(w) !== -1) score += 1;
    });
    return score;
  }

  function bestLesson(q) {
    const words = tokens(q);
    if (!words.length) return null;
    let best = null;
    lessonList.forEach(function (entry) {
      const score = scoreLesson(entry, words);
      if (!best || score > best.score) best = { item: entry, score: score };
    });
    return best && best.score >= 4 ? best : null;
  }

  function firstUnsolved(lang) {
    const solved = F.state().solved;
    return DATA.challenges.find(function (c) {
      return solved.indexOf(c.id) === -1 && (!lang || c.lang === lang);
    }) || null;
  }

  function firstUnfinishedLesson() {
    const done = F.state().lessons;
    const entry = lessonList.find(function (e) { return done.indexOf(e.lesson.id) === -1; });
    return entry || null;
  }

  /* ---------------- replies ---------------- */

  function replyProgress() {
    const s = F.state();
    const info = F.levelInfo();
    const lines = [];
    lines.push("Level " + info.level + " · " + s.xp + " XP · " + info.into + "/100 toward level " + (info.level + 1) + ".");
    lines.push("Challenges cleared: " + s.solved.length + "/" + DATA.challenges.length + ". Lessons finished: " + s.lessons.length + "/" + lessonList.length + ".");
    lines.push("Streak: " + s.streak.count + (s.streak.count === 1 ? " day." : " days."));
    const earned = F.badges.filter(function (b) { return s.badges[b.id]; });
    lines.push("Badges: " + earned.length + "/" + F.badges.length + (earned.length ? ", " + earned.map(function (b) { return b.name; }).join(", ") + "." : "."));
    const next = F.badges.find(function (b) { return !s.badges[b.id]; });
    if (next) lines.push("Next badge: " + next.name + ", " + next.desc);

    const ch = firstUnsolved();
    const entry = firstUnfinishedLesson();
    lines.push("");
    lines.push("Next best moves:");
    if (ch) lines.push("1. Challenge: \"" + ch.title + "\" (" + langName(ch.lang) + ", +" + ch.xp + " XP)");
    if (entry) lines.push((ch ? "2. " : "1. ") + "Lesson: \"" + entry.lesson.title + "\" in the " + entry.track.name + " track");
    if (!ch && !entry) lines.push("Everything is cleared. Keep the streak alive with a random challenge.");
    return lines.join("\n");
  }

  function replyBadges() {
    const s = F.state();
    const lines = ["All twelve badges:"];
    F.badges.forEach(function (b) {
      lines.push((s.badges[b.id] ? "✓ " : "· ") + b.name + ", " + b.desc);
    });
    return lines.join("\n");
  }

  function replyNext() {
    const ch = firstUnsolved();
    const entry = firstUnfinishedLesson();
    const lines = ["Here is the shortest path from where you are:"];
    if (ch) lines.push("Challenge, \"" + ch.title + "\" (" + langName(ch.lang) + ", +" + ch.xp + " XP).");
    if (entry) lines.push("Lesson: \"" + entry.lesson.title + "\" in the " + entry.track.name + " track (" + entry.lesson.time + " min).");
    if (!ch && !entry) lines.push("The curriculum is fully cleared, try a random challenge or the Playground.");
    lines.push("");
    lines.push("If you want to experiment first, the Playground tab runs JavaScript and Python for free.");
    return lines.join("\n");
  }

  function replyChallenge(ch) {
    const s = F.state();
    const solved = s.solved.indexOf(ch.id) !== -1;
    const lines = [];
    lines.push("\"" + ch.title + "\" · " + langName(ch.lang) + " · " + ch.type + " · level " + ch.level + "/3 · +" + ch.xp + " XP" + (solved ? " · already cleared" : ""));
    lines.push("");
    ch.prompt.split("\n").forEach(function (line) { lines.push(line); });
    lines.push("");
    String(ch.code).split("\n").forEach(function (line) { lines.push("  " + line); });
    lines.push("");
    ch.options.forEach(function (opt, i) {
      lines.push(String.fromCharCode(65 + i) + ") " + opt);
    });
    lines.push("");
    lines.push("Answer: " + String.fromCharCode(65 + ch.answer) + " (" + ch.options[ch.answer] + ")");
    lines.push("Why: " + ch.explain);
    return lines.join("\n");
  }

  function replyLesson(entry) {
    const l = entry.lesson;
    const done = F.state().lessons.indexOf(l.id) !== -1;
    const lines = [];
    lines.push("\"" + l.title + "\" · " + entry.track.name + " / " + l.tag + " · " + l.time + " min" + (done ? " · finished" : ""));
    lines.push("");
    lines.push(l.summary);
    lines.push("");
    lines.push("Key points:");
    l.points.forEach(function (p) { lines.push("• " + p); });
    return lines.join("\n");
  }

  function replyLanguage(id) {
    const meta = DATA.languages[id];
    if (!meta) return replyFallback();
    const challenges = DATA.challenges.filter(function (c) { return c.lang === id; });
    const track = DATA.tracks.find(function (t) { return t.lang === id; });
    const next = firstUnsolved(id);
    const entry = track ? track.lessons.find(function (l) { return F.state().lessons.indexOf(l.id) === -1; }) : null;
    const lines = [];
    lines.push(meta.name + ", " + meta.tagline);
    lines.push(meta.description);
    lines.push("");
    lines.push(challenges.length + " challenges and " + (track ? track.lessons.length : 0) + " lessons in this track.");
    if (next) lines.push("Next round to clear: \"" + next.title + "\" (+" + next.xp + " XP).");
    else lines.push("Every " + meta.name + " challenge is cleared.");
    if (entry) lines.push("Next lesson: \"" + entry.title + "\" in " + track.title + ".");
    return lines.join("\n");
  }

  function replyRandom() {
    const pool = DATA.challenges.length ? DATA.challenges : [];
    if (!pool.length) return replyFallback();
    const ch = pool[Math.floor(Math.random() * pool.length)];
    return replyChallenge(ch);
  }

  function replyPass() {
    return [
      "The pass is ₱499 per month and unlocks:",
      "• The full Arduino bench, servos, OLED, ultrasonic, piezo, RGB, DC motor",
      "• Every premium sketch with live serial output",
      "• Mentor, this chat, it reads the whole curriculum and your progress on this device",
      "",
      "There is a free demo unlock in the gate dialog. It activates instantly and stores locally; nothing is charged."
    ].join("\n");
  }

  function replyPlayground() {
    return [
      "The Playground tab is free for everyone.",
      "Pick JavaScript or Python from the language menu, press Run (or Ctrl+Enter), and read the console. Code executes in a sandboxed frame with a two-second budget, so infinite loops get stopped and nothing leaves your browser.",
      "The Python engine is a vendored interpreter, so it works offline once the page has loaded.",
      "It is the quickest way to test an idea before committing an answer in the gym."
    ].join("\n");
  }

  function replyFallback() {
    return [
      "I can talk about three things:",
      "• Challenges: ask for a hint or a full walkthrough by title, e.g. \"explain the pointer outlives the block\"",
      "• Lessons: e.g. \"what is the event loop\" or \"explain pointers\"",
      "• Your progress: XP, level, streak, badges, and what to study next",
      "",
      "You can also ask about the pass, the Playground, or say \"random challenge\"."
    ].join("\n");
  }

  function respond(input) {
    const q = input.toLowerCase().replace(/c\+\+/g, " cpp ").replace(/[^\w\s+#-]/g, " ").replace(/\s+/g, " ").trim();
    const qWords = q.split(" ").filter(Boolean);
    const has = function () {
      const keys = Array.prototype.slice.call(arguments);
      return keys.some(function (w) {
        if (w.indexOf(" ") !== -1) return q.indexOf(w) !== -1;
        return qWords.some(function (word) {
          if (word === w) return true;
          return word.length >= 4 && w.length >= 4 && (word.indexOf(w) === 0 || w.indexOf(word) === 0);
        });
      });
    };

    if (!q) return replyFallback();
    if (/^(hi|hey|hello|yo|sup)\b/.test(q)) {
      return "Hey. I am Mentor, I read every challenge, lesson and track in the lab, plus your live progress. Ask me for a hint, an explanation, or where to go next.";
    }
    if (has("progress", "xp", "level", "streak", "stats", "rank", "doing")) return replyProgress();
    if (has("badge")) {
      if (has("list", "all", "which", "show")) return replyBadges();
      return replyProgress();
    }
    if (has("pass", "premium", "unlock", "price", "payment", "subscribe", "bench")) return replyPass();
    if (has("playground", "compiler", "sandbox", "run code", "test output", "execute")) return replyPlayground();
    if (has("random", "surprise")) return replyRandom();
    if (has("next", "study", "recommend", "begin", "start", "path", "learn next")) return replyNext();

    const ch = bestChallenge(q);
    const lesson = bestLesson(q);
    if (ch && (!lesson || ch.score >= lesson.score)) return replyChallenge(ch.item);
    if (lesson) return replyLesson(lesson.item);

    const lang = detectLang(q);
    if (lang) {
      const next = firstUnsolved(lang);
      if (next && has("hint", "challenge", "round", "help")) return replyChallenge(next);
      return replyLanguage(lang);
    }

    if (has("hint", "challenge", "answer", "explain", "question", "predict")) {
      const fallbackCh = firstUnsolved();
      if (fallbackCh) return "Here is your next unsolved round.\n\n" + replyChallenge(fallbackCh);
    }
    return replyFallback();
  }

  /* ---------------- placement & drag ---------------- */

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function fabBox() {
    if (fabPos) return { x: fabPos.x, y: fabPos.y, w: els.fab.offsetWidth, h: els.fab.offsetHeight };
    const rect = els.fab.getBoundingClientRect();
    return { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
  }

  function setFabPos(x, y) {
    const w = els.fab.offsetWidth || 54;
    const h = els.fab.offsetHeight || 54;
    fabPos = {
      x: Math.round(clamp(x, 8, Math.max(8, window.innerWidth - w - 8))),
      y: Math.round(clamp(y, 8, Math.max(8, window.innerHeight - h - 8)))
    };
    els.fab.style.left = fabPos.x + "px";
    els.fab.style.top = fabPos.y + "px";
    els.fab.style.right = "auto";
    els.fab.style.bottom = "auto";
    els.fab.classList.toggle("is-flipped", fabPos.x < 110);
    positionTip();
    positionPanel();
  }

  function positionTip() {
    if (!tipEl || tipEl.hidden) return;
    const f = fabBox();
    const tw = tipEl.offsetWidth;
    const th = tipEl.offsetHeight;
    if (!tw || !th) return;
    const pad = 8;
    const gap = 12;
    const left = clamp(f.x + f.w - tw, pad, Math.max(pad, window.innerWidth - tw - pad));
    let top = f.y - gap - th;
    const below = top < pad;
    if (below) top = f.y + f.h + gap;
    top = clamp(top, pad, Math.max(pad, window.innerHeight - th - pad));
    tipEl.style.left = Math.round(left) + "px";
    tipEl.style.top = Math.round(top) + "px";
    tipEl.style.right = "auto";
    tipEl.style.bottom = "auto";
    tipEl.classList.toggle("is-below", below);
    const arrowX = clamp(f.x + f.w / 2 - left - 4, 8, Math.max(8, tw - 16));
    tipEl.style.setProperty("--tip-arrow-x", Math.round(arrowX) + "px");
  }

  function positionPanel() {
    if (!els || els.panel.hidden) return;
    const f = fabBox();
    const pw = els.panel.offsetWidth;
    const ph = els.panel.offsetHeight;
    if (!pw || !ph) return;
    const pad = 10;
    const gap = 12;
    els.panel.style.left = Math.round(clamp(f.x + f.w - pw, pad, Math.max(pad, window.innerWidth - pw - pad))) + "px";
    els.panel.style.right = "auto";
    if (f.y - gap - ph >= pad) {
      els.panel.style.top = "auto";
      els.panel.style.bottom = Math.round(window.innerHeight - (f.y - gap)) + "px";
    } else if (f.y + f.h + gap + ph <= window.innerHeight - pad) {
      els.panel.style.top = Math.round(f.y + f.h + gap) + "px";
      els.panel.style.bottom = "auto";
    } else {
      els.panel.style.top = Math.round(Math.max(pad, window.innerHeight - ph - pad)) + "px";
      els.panel.style.bottom = "auto";
    }
  }

  function savePos() {
    try { localStorage.setItem(POS_KEY, JSON.stringify(fabPos)); } catch (err) { /* storage may be unavailable */ }
  }

  function loadPos() {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (!raw) return null;
      const pos = JSON.parse(raw);
      if (pos && typeof pos.x === "number" && typeof pos.y === "number") return pos;
    } catch (err) { /* malformed stored position */ }
    return null;
  }

  function initDrag() {
    const fab = els.fab;

    fab.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const box = fabBox();
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: box.x, oy: box.y, moved: false };
      try { fab.setPointerCapture(e.pointerId); } catch (err) { /* pointer capture unsupported */ }
    });

    fab.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.sx;
      const dy = e.clientY - drag.sy;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!drag.moved) {
        drag.moved = true;
        fab.classList.add("is-dragging");
      }
      setFabPos(drag.ox + dx, drag.oy + dy);
    });

    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const moved = drag.moved;
      drag = null;
      fab.classList.remove("is-dragging");
      try { if (fab.hasPointerCapture(e.pointerId)) fab.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (!moved) return;
      savePos();
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 350);
    }

    fab.addEventListener("pointerup", endDrag);
    fab.addEventListener("pointercancel", endDrag);

    window.addEventListener("resize", function () {
      if (!fabPos) return;
      setFabPos(fabPos.x, fabPos.y);
    });
  }

  /* ---------------- tips ---------------- */

  function tipCandidates() {
    const s = F.state();
    const list = [];
    if (!F.isPremium()) list.push("Mentor is a pass feature. Unlock the free demo, no payment.");
    if (DATA.dailyBug && s.daily !== DATA.dailyBug.id) list.push("Today's bug is still open, one read, +10 XP.");
    const entry = firstUnfinishedLesson();
    if (entry) list.push("Next lesson: \"" + entry.lesson.title + "\" · " + entry.lesson.time + " min.");
    const ch = firstUnsolved();
    if (ch) list.push("Next round: \"" + ch.title + "\" · +" + ch.xp + " XP.");
    const logic = (DATA.tracks || []).find(function (t) { return t.id === "track-logic"; });
    if (logic && logic.lessons.some(function (l) { return s.lessons.indexOf(l.id) === -1; })) {
      list.push("New track: Bits & Logic, binary, masks and gates in three lessons.");
    }
    list.push("Finish all three lessons in a track for a +50 XP bonus.");
    list.push("The Playground runs JavaScript and Python, free.");
    list.push("Ask Mentor \"what should I study next?\" for a one-line plan.");
    return list;
  }

  function hideTip() {
    clearTimeout(tipHideTimer);
    if (tipEl) tipEl.hidden = true;
  }

  function showTip() {
    if (!tipEl || !tipText || tipsMuted) return;
    if (!els || !els.panel.hidden) return;
    if (document.visibilityState === "hidden") return;
    if (document.querySelector("dialog[open]")) return;
    const pool = tipCandidates();
    if (!pool.length) return;
    let text = pool[Math.floor(Math.random() * pool.length)];
    let guard = 0;
    while (pool.length > 1 && text === lastTip && guard < 5) {
      text = pool[Math.floor(Math.random() * pool.length)];
      guard += 1;
    }
    lastTip = text;
    tipText.textContent = text;
    tipEl.hidden = false;
    positionTip();
    clearTimeout(tipHideTimer);
    tipHideTimer = setTimeout(hideTip, TIP_VISIBLE);
  }

  function startTips() {
    clearTimeout(tipFirstTimer);
    clearInterval(tipInterval);
    tipFirstTimer = setTimeout(showTip, TIP_FIRST);
    tipInterval = setInterval(showTip, TIP_EVERY);
  }

  /* ---------------- chat UI ---------------- */

  function push(role, text) {
    messages.push({ role: role, text: text });
    if (!els || !els.log) return;
    const row = document.createElement("div");
    row.className = "mentor-msg mentor-msg--" + role;
    const bubble = document.createElement("div");
    bubble.className = "mentor-bubble";
    bubble.textContent = text.replace(/`/g, "");
    row.appendChild(bubble);
    els.log.appendChild(row);
    els.log.scrollTop = els.log.scrollHeight;
  }

  function think(reply) {
    if (!els || !els.log) return;
    const typing = document.createElement("div");
    typing.className = "mentor-msg mentor-msg--bot mentor-typing";
    typing.innerHTML = "<span></span><span></span><span></span>";
    els.log.appendChild(typing);
    els.log.scrollTop = els.log.scrollHeight;
    clearTimeout(busyTimer);
    busyTimer = setTimeout(function () {
      typing.remove();
      push("bot", reply);
    }, F.reduced ? 0 : 420);
  }

  function introText() {
    return [
      "Hey, Mentor here. I read every challenge, lesson and track in the lab, plus your live progress.",
      "",
      "Try: \"hint for the Rust challenge\", \"explain pointers\", \"how am I doing?\", or \"what's in the pass?\""
    ].join("\n");
  }

  function renderChips() {
    if (!els.chips) return;
    els.chips.innerHTML = "";
    if (!F.isPremium()) return;
    CHIPS.forEach(function (label) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "mentor-chip";
      chip.textContent = label;
      chip.addEventListener("click", function () { send(label); });
      els.chips.appendChild(chip);
    });
  }

  function renderLocked() {
    els.panel.classList.add("is-locked");
    els.form.hidden = true;
    els.chips.innerHTML = "";
    els.log.innerHTML =
      '<div class="mentor-lock">' +
        '<span class="mentor-lock-tag">Pass feature</span>' +
        "<h3>Meet your mentor.</h3>" +
        "<p>Mentor reads the entire curriculum, all " + DATA.challenges.length + " challenges, " + lessonList.length + " lessons and your live XP, and answers right here on this device. No network, no account, nothing sent anywhere.</p>" +
        "<ul>" +
          "<li>Hints and full walkthroughs for any challenge</li>" +
          "<li>Lesson explanations tied to your unfinished tracks</li>" +
          "<li>Progress reads: XP, streak, badges, what to study next</li>" +
        "</ul>" +
        '<button class="btn btn--gold btn--sm" type="button" data-mentor-unlock>Unlock the demo pass</button>' +
        '<p class="mentor-lock-note">The demo unlock is free and activates instantly. It also opens the full Arduino bench.</p>' +
      "</div>";
  }

  function renderChat() {
    els.panel.classList.remove("is-locked");
    els.form.hidden = false;
    els.log.innerHTML = "";
    messages = [];
    renderChips();
    if (!introShown) {
      introShown = true;
      push("bot", introText());
    } else {
      push("bot", "Welcome back. Ask for a hint, an explanation, or a progress read.");
    }
  }

  function send(text) {
    const value = String(text || "").trim();
    if (!value) return;
    if (!F.isPremium()) {
      renderLocked();
      return;
    }
    push("user", value);
    if (els.input) {
      els.input.value = "";
      if (!("ontouchstart" in window)) els.input.focus();
    }
    think(respond(value));
  }

  function open() {
    hideTip();
    els.panel.hidden = false;
    els.fab.setAttribute("aria-expanded", "true");
    if (!F.isPremium()) renderLocked();
    else if (!els.panel.dataset.opened || els.panel.classList.contains("is-locked")) {
      els.panel.dataset.opened = "1";
      renderChat();
    }
    positionPanel();
    if (F.isPremium() && els.input) setTimeout(function () { els.input.focus(); }, 60);
  }

  function close() {
    els.panel.hidden = true;
    els.fab.setAttribute("aria-expanded", "false");
    els.fab.focus();
  }

  function refresh() {
    if (!els) return;
    if (!F.isPremium()) {
      if (!els.panel.hidden) renderLocked();
      return;
    }
    renderChips();
    if (!els.panel.hidden && els.panel.classList.contains("is-locked")) renderChat();
  }

  function init() {
    const panel = document.getElementById("mentorPanel");
    const fab = F.$("[data-mentor-open]");
    if (!panel || !fab) return;
    els = {
      panel: panel,
      fab: fab,
      log: F.$("[data-mentor-log]", panel),
      chips: F.$("[data-mentor-chips]", panel),
      form: F.$("[data-mentor-form]", panel),
      input: F.$("[data-mentor-input]", panel)
    };

    fab.addEventListener("click", function () {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      if (panel.hidden) open(); else close();
    });

    const closeBtn = F.$("[data-mentor-close]", panel);
    if (closeBtn) closeBtn.addEventListener("click", close);

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (tipEl && !tipEl.hidden) hideTip();
      else if (!panel.hidden) close();
    });

    els.form.addEventListener("submit", function (e) {
      e.preventDefault();
      send(els.input.value);
    });

    tipEl = document.createElement("div");
    tipEl.className = "mentor-tip";
    tipEl.hidden = true;
    tipEl.innerHTML =
      '<button class="mentor-tip-body" type="button">' +
        '<span class="mentor-tip-kicker">Mentor · AI</span>' +
        '<span class="mentor-tip-text"></span>' +
      '</button>' +
      '<button class="mentor-tip-close" type="button" aria-label="Turn off mentor tips">×</button>';
    document.body.appendChild(tipEl);
    tipText = tipEl.querySelector(".mentor-tip-text");
    tipEl.querySelector(".mentor-tip-body").addEventListener("click", function () {
      hideTip();
      if (panel.hidden) open();
      if (F.isPremium() && els.input) els.input.focus();
    });
    tipEl.querySelector(".mentor-tip-close").addEventListener("click", function () {
      tipsMuted = true;
      hideTip();
      clearTimeout(tipFirstTimer);
      clearInterval(tipInterval);
    });
    startTips();

    panel.addEventListener("click", function (e) {
      const unlock = e.target.closest("[data-mentor-unlock]");
      if (!unlock) return;
      F.unlockPremium();
      F.toast("Demo pass unlocked. Mentor is live.", "success");
    });

    document.addEventListener("foundry:change", refresh);
    if (F.state().premium) refresh();

    initDrag();
    const storedPos = loadPos();
    if (storedPos) setFabPos(storedPos.x, storedPos.y);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
