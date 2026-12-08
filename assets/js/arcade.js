/* ============================================================
   EIGENPLAY, Bounce & Bit minigames
   ============================================================ */

window.EigenArcade = (function () {
  "use strict";

  const F = window.Foundry;
  const BEST_KEY = "eigen.bounce.best";

  let active = false;
  let inited = false;

  /* ------------------------------- Bounce ------------------------------- */

  const bounce = {
    canvas: null,
    ctx: null,
    running: false,
    over: false,
    raf: 0,
    last: 0,
    score: 0,
    best: 0,
    timeLeft: 90,
    ball: { x: 280, y: 80, vx: 40, vy: 170, r: 7 },
    paddle: { x: 280, w: 92, h: 10 },
    gates: [],
    gateClock: 0,
    keys: { left: false, right: false },
    pointerX: null
  };

  function readBest() {
    try {
      const v = Number(localStorage.getItem(BEST_KEY));
      return isFinite(v) && v > 0 ? v : 0;
    } catch (err) {
      return 0;
    }
  }

  function writeBest(value) {
    try { localStorage.setItem(BEST_KEY, String(value)); } catch (err) { /* ignore */ }
  }

  function syncBounceHud() {
    const scoreEl = document.querySelector("[data-bounce-score]");
    const bestEl = document.querySelector("[data-bounce-best]");
    const timeEl = document.querySelector("[data-bounce-time]");
    if (scoreEl) scoreEl.textContent = bounce.score;
    if (bestEl) bestEl.textContent = bounce.best;
    if (timeEl) {
      const total = Math.max(0, Math.ceil(bounce.timeLeft));
      timeEl.textContent = Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
    }
  }

  function showOverlay(title, copy, button) {
    const overlay = document.querySelector("[data-bounce-overlay]");
    if (!overlay) return;
    overlay.hidden = false;
    overlay.querySelector("h3").textContent = title;
    overlay.querySelector("p:not(.arcade-eyebrow)").textContent = copy;
    const btn = overlay.querySelector("[data-bounce-start]");
    if (btn) btn.textContent = button;
  }

  function hideOverlay() {
    const overlay = document.querySelector("[data-bounce-overlay]");
    if (overlay) overlay.hidden = true;
  }

  function resetBounce() {
    bounce.score = 0;
    bounce.timeLeft = 90;
    bounce.over = false;
    bounce.gates = [];
    bounce.gateClock = 0;
    bounce.ball = { x: 280, y: 70, vx: 40, vy: 170, r: 7 };
    bounce.paddle.x = 280;
    syncBounceHud();
  }

  function startBounce() {
    resetBounce();
    bounce.running = true;
    hideOverlay();
    const fb = document.querySelector("[data-bit-feedback]");
    if (fb) fb.textContent = "";
  }

  function endBounce() {
    bounce.running = false;
    bounce.over = true;
    if (bounce.score > bounce.best) {
      bounce.best = bounce.score;
      writeBest(bounce.best);
    }
    syncBounceHud();
    if (bounce.score >= 8 && !F.state().solved.includes("arcade-bounce")) {
      F.markSolved("arcade-bounce", 20);
      F.toast("Bounce cleared. +20 XP", "success");
    }
    showOverlay(
      "Round over.",
      "Score " + bounce.score + ". Best " + bounce.best + ". Every cyan gate buys three more seconds.",
      "Play again"
    );
  }

  function spawnGate() {
    const x = 60 + Math.random() * 440;
    bounce.gates.push({ x: x, y: -40, w: 9, h: 54, drift: 24 + Math.random() * 26 });
  }

  function updateBounce(dt) {
    const b = bounce;
    if (!b.running) return;

    b.timeLeft -= dt;
    if (b.timeLeft <= 0) {
      b.timeLeft = 0;
      endBounce();
      return;
    }

    // paddle
    const half = b.paddle.w / 2;
    if (b.pointerX != null) b.paddle.x += (b.pointerX - b.paddle.x) * Math.min(1, dt * 16);
    if (b.keys.left) b.paddle.x -= 460 * dt;
    if (b.keys.right) b.paddle.x += 460 * dt;
    b.paddle.x = Math.max(half + 4, Math.min(560 - half - 4, b.paddle.x));

    // ball
    const ball = b.ball;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x - ball.r < 4) { ball.x = 4 + ball.r; ball.vx = Math.abs(ball.vx); }
    if (ball.x + ball.r > 556) { ball.x = 556 - ball.r; ball.vx = -Math.abs(ball.vx); }
    if (ball.y - ball.r < 4) { ball.y = 4 + ball.r; ball.vy = Math.abs(ball.vy); }

    // paddle collision
    const py = 298;
    if (ball.vy > 0 &&
        ball.y + ball.r >= py &&
        ball.y - ball.r <= py + b.paddle.h &&
        Math.abs(ball.x - b.paddle.x) <= half + ball.r) {
      ball.y = py - ball.r;
      const offset = (ball.x - b.paddle.x) / half;
      const speed = Math.min(470, Math.hypot(ball.vx, ball.vy) + 9);
      const angle = offset * 0.85;
      ball.vx = Math.sin(angle) * speed;
      ball.vy = -Math.cos(angle) * speed;
      b.score += 1;
      syncBounceHud();
    }

    // gates
    b.gateClock -= dt;
    if (b.gateClock <= 0) {
      spawnGate();
      b.gateClock = 1.35 + Math.random() * 0.9;
    }
    for (let i = b.gates.length - 1; i >= 0; i--) {
      const g = b.gates[i];
      g.y += g.drift * dt;
      g.x += Math.sin(g.y / 46) * 14 * dt;
      const hitX = ball.x + ball.r > g.x - g.w / 2 && ball.x - ball.r < g.x + g.w / 2;
      const hitY = ball.y + ball.r > g.y - g.h / 2 && ball.y - ball.r < g.y + g.h / 2;
      if (hitX && hitY) {
        b.gates.splice(i, 1);
        b.score += 2;
        b.timeLeft = Math.min(120, b.timeLeft + 3);
        syncBounceHud();
        continue;
      }
      if (g.y - g.h / 2 > 330) b.gates.splice(i, 1);
    }

    // floor
    if (ball.y - ball.r > 330) {
      endBounce();
    }
  }

  function drawBounce() {
    const ctx = bounce.ctx;
    if (!ctx) return;
    const w = 560;
    const h = 320;

    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0F0F0F");
    bg.addColorStop(1, "#080808");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(37, 99, 235, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 40; x < w; x += 40) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
    for (let y = 40; y < h; y += 40) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
    ctx.stroke();

    // gates
    bounce.gates.forEach(function (g) {
      ctx.save();
      ctx.shadowColor = "rgba(96, 165, 250, 0.6)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#60A5FA";
      ctx.globalAlpha = 0.85;
      ctx.fillRect(g.x - g.w / 2, g.y - g.h / 2, g.w, g.h);
      ctx.restore();
      ctx.strokeStyle = "rgba(191, 219, 254, 0.5)";
      ctx.lineWidth = 1;
      ctx.strokeRect(g.x - g.w / 2 - 3, g.y - g.h / 2 - 3, g.w + 6, g.h + 6);
    });

    // paddle
    const p = bounce.paddle;
    const pg = ctx.createLinearGradient(p.x - p.w / 2, 0, p.x + p.w / 2, 0);
    pg.addColorStop(0, "#1E3A8A");
    pg.addColorStop(0.5, "#BFDBFE");
    pg.addColorStop(1, "#1E3A8A");
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(p.x - p.w / 2, 298, p.w, p.h, 5) : ctx.rect(p.x - p.w / 2, 298, p.w, p.h);
    ctx.fill();

    // ball
    const ball = bounce.ball;
    ctx.save();
    ctx.shadowColor = "rgba(37, 99, 235, 0.9)";
    ctx.shadowBlur = 16;
    const bg2 = ctx.createLinearGradient(ball.x - ball.r, ball.y - ball.r, ball.x + ball.r, ball.y + ball.r);
    bg2.addColorStop(0, "#BFDBFE");
    bg2.addColorStop(1, "#1D4ED8");
    ctx.fillStyle = bg2;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // floor line
    ctx.strokeStyle = "rgba(37, 99, 235, 0.35)";
    ctx.beginPath();
    ctx.moveTo(0, 316.5);
    ctx.lineTo(w, 316.5);
    ctx.stroke();
  }

  function bounceFrame(now) {
    const dt = bounce.last ? Math.min(0.045, (now - bounce.last) / 1000) : 0;
    bounce.last = now;
    if (active && bounce.running) updateBounce(dt);
    drawBounce();
    bounce.raf = requestAnimationFrame(bounceFrame);
  }

  function initBounce() {
    bounce.canvas = document.getElementById("bounceCanvas");
    if (!bounce.canvas) return;
    bounce.ctx = bounce.canvas.getContext("2d");
    bounce.best = readBest();
    syncBounceHud();

    const start = document.querySelector("[data-bounce-start]");
    if (start) start.addEventListener("click", startBounce);

    const pointerPos = function (e) {
      const rect = bounce.canvas.getBoundingClientRect();
      return (e.clientX - rect.left) / rect.width * 560;
    };
    bounce.canvas.addEventListener("pointermove", function (e) {
      bounce.pointerX = pointerPos(e);
    });
    bounce.canvas.addEventListener("pointerdown", function (e) {
      bounce.pointerX = pointerPos(e);
      if (!bounce.running) startBounce();
    });
    bounce.canvas.addEventListener("pointerleave", function () {
      bounce.pointerX = null;
    });

    window.addEventListener("keydown", function (e) {
      if (!active) return;
      if (e.key === "ArrowLeft") { bounce.keys.left = true; e.preventDefault(); }
      if (e.key === "ArrowRight") { bounce.keys.right = true; e.preventDefault(); }
    });
    window.addEventListener("keyup", function (e) {
      if (e.key === "ArrowLeft") bounce.keys.left = false;
      if (e.key === "ArrowRight") bounce.keys.right = false;
    });

    bounce.raf = requestAnimationFrame(bounceFrame);
  }

  /* -------------------------------- Bit -------------------------------- */

  const bit = {
    round: 0,
    score: 0,
    streak: 0,
    correct: 0,
    answer: 0,
    playing: false,
    gate: "AND"
  };

  const GATES = {
    AND: function (a, b) { return a & b; },
    OR: function (a, b) { return a | b; },
    XOR: function (a, b) { return a ^ b; },
    NAND: function (a, b) { return a & b ? 0 : 1; }
  };

  function bitHud() {
    const roundEl = document.querySelector("[data-bit-round]");
    const streakEl = document.querySelector("[data-bit-streak]");
    const scoreEl = document.querySelector("[data-bit-score]");
    if (roundEl) roundEl.textContent = bit.round + "/10";
    if (streakEl) streakEl.textContent = bit.streak;
    if (scoreEl) scoreEl.textContent = bit.score;
  }

  function bitFeedback(text, tone) {
    const el = document.querySelector("[data-bit-feedback]");
    if (!el) return;
    el.textContent = text;
    el.className = "bit-feedback" + (tone ? " is-" + tone : "");
  }

  function nextBit() {
    if (bit.round >= 10) return finishBit();
    bit.round += 1;
    const a = Math.random() < 0.5 ? 0 : 1;
    const b = Math.random() < 0.5 ? 0 : 1;
    const names = Object.keys(GATES);
    bit.gate = names[Math.floor(Math.random() * names.length)];
    bit.answer = GATES[bit.gate](a, b);

    const aEl = document.querySelector("[data-bit-a]");
    const bEl = document.querySelector("[data-bit-b]");
    const gEl = document.querySelector("[data-bit-gate]");
    const oEl = document.querySelector("[data-bit-out]");
    if (aEl) aEl.textContent = a;
    if (bEl) bEl.textContent = b;
    if (gEl) gEl.textContent = bit.gate;
    if (oEl) oEl.textContent = "?";
    bitHud();
    bitFeedback("");
  }

  function startBit() {
    bit.round = 0;
    bit.score = 0;
    bit.streak = 0;
    bit.correct = 0;
    bit.playing = true;
    const board = document.querySelector("[data-bit-board]");
    const answers = document.querySelector("[data-bit-answers]");
    const prompt = document.querySelector("[data-bit-prompt]");
    if (board) board.hidden = false;
    if (answers) answers.hidden = false;
    if (prompt) prompt.textContent = "Compute the output. Twelve seconds each, no pressure.";
    bitHud();
    nextBit();
  }

  function finishBit() {
    bit.playing = false;
    const answers = document.querySelector("[data-bit-answers]");
    if (answers) answers.hidden = true;
    const prompt = document.querySelector("[data-bit-prompt]");
    if (prompt) {
      prompt.textContent = "Round complete. " + bit.correct + "/10 correct, " + bit.score + " points.";
    }
    const start = document.querySelector("[data-bit-start]");
    if (start) start.textContent = "Play again";
    if (bit.correct >= 8 && !F.state().solved.includes("arcade-bit")) {
      F.markSolved("arcade-bit", 25);
      F.toast("Bit cleared. +25 XP", "success");
    }
  }

  function answerBit(value) {
    if (!bit.playing) return;
    const out = document.querySelector("[data-bit-out]");
    if (out) out.textContent = bit.answer;
    if (value === bit.answer) {
      bit.streak += 1;
      bit.correct += 1;
      bit.score += 10 + Math.min(10, bit.streak * 2);
      bitFeedback("Correct. " + bit.gate + " of the inputs is " + bit.answer + ".", "good");
      setTimeout(function () {
        if (bit.playing) nextBit();
      }, 620);
    } else {
      bit.streak = 0;
      bitFeedback(bit.gate + " returns " + bit.answer + ", not " + value + ".", "bad");
      setTimeout(function () {
        if (bit.playing) nextBit();
      }, 1050);
    }
    bitHud();
  }

  function initBit() {
    const start = document.querySelector("[data-bit-start]");
    if (start) start.addEventListener("click", startBit);
    F.$$("[data-bit-answer]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        answerBit(Number(btn.getAttribute("data-bit-answer")));
      });
    });
  }

  /* ------------------------------- shell ------------------------------- */

  function setActive(value) {
    active = !!value;
    if (!active) bounce.running = false;
  }

  function init() {
    if (inited) return;
    inited = true;
    initBounce();
    initBit();
  }

  return { init: init, setActive: setActive };
})();
