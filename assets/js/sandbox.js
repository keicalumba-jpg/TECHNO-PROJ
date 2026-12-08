/* ============================================================
   FOUNDRY - canvas scenes for the hero chamber and sandbox
   ============================================================ */

window.FoundryScenes = (function () {
  "use strict";

  const TONES = {
    gold: {
      light: "#BFDBFE",
      mid: "#2563EB",
      deep: "#1E3A8A",
      edge: "rgba(191, 219, 254, 0.55)",
      glow: "rgba(37, 99, 235, 0.5)"
    },
    patina: {
      light: "#BFDBFE",
      mid: "#60A5FA",
      deep: "#1E3A8A",
      edge: "rgba(191, 219, 254, 0.55)",
      glow: "rgba(96, 165, 250, 0.45)"
    },
    cream: {
      light: "#E5E5E5",
      mid: "#9CA3AF",
      deep: "#525252",
      edge: "rgba(229, 229, 229, 0.4)",
      glow: "rgba(229, 229, 229, 0.22)"
    }
  };

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  class Scene {
    constructor(opts) {
      this.canvas = opts.canvas;
      this.ctx = this.canvas.getContext("2d");
      this.mode = opts.mode || "sandbox";
      this.world = new Physics.World({
        width: 600,
        height: 400,
        gravity: opts.gravity == null ? 1600 : opts.gravity,
        bounce: opts.bounce == null ? 0.46 : opts.bounce,
        maxBodies: opts.maxBodies || 90
      });
      this.onStats = opts.onStats || null;
      this.dotMatrix = !!opts.dotMatrix;
      this.spawnKind = "circle-gold";
      this.paused = false;
      this.visible = true;
      this.active = true;
      this.drag = null;
      this.pointer = { x: 0, y: 0, px: 0, py: 0, t: 0 };
      this.fps = 60;
      this.lastFrame = 0;
      this.statsAt = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.onSpawn = opts.onSpawn || null;
      this.setupInput();
      this.fit();
      if ("ResizeObserver" in window) {
        const ro = new ResizeObserver(() => this.fit());
        ro.observe(this.canvas.parentElement || this.canvas);
      } else {
        window.addEventListener("resize", () => this.fit());
      }
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }

    fit() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (!w || !h) return;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(w * this.dpr);
      this.canvas.height = Math.round(h * this.dpr);
      this.canvas.style.width = "100%";
      this.canvas.style.height = "100%";
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.world.setSize(w, h);
      this.cssW = w;
      this.cssH = h;
      this.drawBackground();
    }

    setupInput() {
      const canvas = this.canvas;
      const pos = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };

      canvas.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        const p = pos(e);
        const body = this.world.findAt(p.x, p.y);
        this.pointer = { x: p.x, y: p.y, px: p.x, py: p.y, t: performance.now() };
        if (body) {
          e.preventDefault();
          canvas.setPointerCapture(e.pointerId);
          body.grabbed = true;
          this.drag = { body: body, ox: body.x - p.x, oy: body.y - p.y, id: e.pointerId };
          canvas.style.cursor = "grabbing";
          this.hideHint();
        } else if (this.mode === "sandbox" && !this.paused) {
          const b = this.spawnAt(p.x, p.y, this.spawnKind);
          if (b) {
            this.pointer = { x: p.x, y: p.y, px: p.x, py: p.y, t: performance.now() };
            this.drag = { body: b, ox: 0, oy: 0, id: e.pointerId, tossed: true };
            canvas.setPointerCapture(e.pointerId);
          }
          this.hideHint();
        }
      });

      canvas.addEventListener("pointermove", (e) => {
        const p = pos(e);
        this.pointer.px = this.pointer.x;
        this.pointer.py = this.pointer.y;
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        this.pointer.t = performance.now();
        if (this.drag && this.drag.body) {
          e.preventDefault();
          const b = this.drag.body;
          b.x = Math.max(b.halfW, Math.min(this.world.width - b.halfW, p.x + this.drag.ox));
          b.y = Math.max(b.halfH, Math.min(this.world.height - b.halfH, p.y + this.drag.oy));
          b.vx = 0;
          b.vy = 0;
        } else {
          const hover = this.world.findAt(p.x, p.y);
          canvas.style.cursor = hover ? "grab" : (this.mode === "sandbox" ? "crosshair" : "default");
        }
      });

      const release = (e) => {
        if (!this.drag) return;
        const b = this.drag.body;
        const now = performance.now();
        const dt = Math.max(12, now - this.pointer.t);
        b.grabbed = false;
        if (b) {
          const vx = ((this.pointer.x - this.pointer.px) / dt) * 1000 * 0.55;
          const vy = ((this.pointer.y - this.pointer.py) / dt) * 1000 * 0.55;
          b.vx = Math.max(-1700, Math.min(1700, vx));
          b.vy = Math.max(-1700, Math.min(1700, vy));
        }
        this.drag = null;
        canvas.style.cursor = "grab";
        try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* already released */ }
      };
      canvas.addEventListener("pointerup", release);
      canvas.addEventListener("pointercancel", release);
      canvas.addEventListener("pointerleave", (e) => {
        if (!this.drag) canvas.style.cursor = "grab";
      });
    }

    hideHint() {
      const hint = this.mode === "hero"
        ? document.querySelector(".chamber-hint")
        : document.querySelector(".canvas-hint-sandbox");
      if (hint) hint.style.opacity = "0";
    }

    spawnAt(x, y, kind) {
      const k = kind || this.spawnKind;
      let body;
      if (k === "circle-gold") {
        body = new Physics.Body({ type: "circle", r: 20 + Math.random() * 8, x: x, y: y, tone: "gold", density: 1, restitution: 0.6, friction: 0.3 });
      } else if (k === "circle-patina") {
        body = new Physics.Body({ type: "circle", r: 13 + Math.random() * 7, x: x, y: y, tone: "patina", density: 0.8, restitution: 0.74, friction: 0.24 });
      } else if (k === "box") {
        body = new Physics.Body({ type: "box", w: 38 + Math.random() * 20, h: 38 + Math.random() * 14, x: x, y: y, tone: "cream", density: 1.15, restitution: 0.34, friction: 0.45 });
      } else if (k === "heavy") {
        body = new Physics.Body({ type: "box", w: 62, h: 30, x: x, y: y, tone: "gold", density: 2.4, restitution: 0.2, friction: 0.6 });
      } else {
        body = new Physics.Body({ type: "circle", r: 20, x: x, y: y, tone: "gold" });
      }
      this.world.add(body);
      if (this.onSpawn) this.onSpawn(body);
      return body;
    }

    seedHero() {
      const w = this.world.width;
      const h = this.world.height;
      if (!w || !h) return;
      const list = [
        { type: "circle", r: 30, tone: "gold", d: 0 },
        { type: "box", w: 52, h: 52, tone: "cream", d: 120 },
        { type: "circle", r: 18, tone: "patina", d: 240 },
        { type: "circle", r: 13, tone: "gold", d: 360 },
        { type: "box", w: 70, h: 26, tone: "patina", d: 470 },
        { type: "circle", r: 24, tone: "cream", d: 610 },
        { type: "box", w: 34, h: 34, tone: "gold", d: 760 },
        { type: "circle", r: 16, tone: "patina", d: 900 }
      ];
      const world = this.world;
      list.forEach((item, i) => {
        const spawn = () => {
          const x = w * (0.16 + Math.random() * 0.68);
          const y = -30 - Math.random() * 120;
          const body = new Physics.Body({
            type: item.type,
            r: item.r,
            w: item.w,
            h: item.h,
            x: x,
            y: y,
            tone: item.tone,
            density: item.type === "box" ? 1.2 : 0.9,
            restitution: item.type === "box" ? 0.32 : 0.6,
            friction: item.type === "box" ? 0.4 : 0.28,
            vx: (Math.random() - 0.5) * 130
          });
          world.add(body);
        };
        if (i === 0 || !Foundry.reduced) setTimeout(spawn, item.d);
        else spawn();
      });
    }

    clearAll() {
      this.world.clear();
      this.drag = null;
    }

    shake(force) {
      this.world.shake(force);
    }

    drawBackground() {
      const ctx = this.ctx;
      const w = this.cssW || 0;
      const h = this.cssH || 0;
      if (!w || !h) return;

      if (this.dotMatrix) {
        ctx.fillStyle = "#070707";
        ctx.fillRect(0, 0, w, h);
        const bloom = ctx.createRadialGradient(w * 0.55, h * 0.2, 20, w * 0.55, h * 0.2, Math.max(w, h) * 0.8);
        bloom.addColorStop(0, "rgba(37, 99, 235, 0.11)");
        bloom.addColorStop(0.55, "rgba(96, 165, 250, 0.035)");
        bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, w, h);

        const step = 18;
        ctx.fillStyle = "rgba(148, 163, 184, 0.14)";
        for (let x = step / 2; x < w; x += step) {
          for (let y = step / 2; y < h; y += step) {
            ctx.fillRect(x - 1, y - 1, 2, 2);
          }
        }
        return;
      }

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#0F0F0F");
      bg.addColorStop(0.6, "#0B0B0B");
      bg.addColorStop(1, "#060606");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.5, h * 0.12, 10, w * 0.5, h * 0.12, Math.max(w, h) * 0.75);
      glow.addColorStop(0, "rgba(37, 99, 235, 0.07)");
      glow.addColorStop(0.55, "rgba(96, 165, 250, 0.025)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const step = 46;
      ctx.strokeStyle = "rgba(37, 99, 235, 0.052)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(w, Math.round(y) + 0.5);
      }
      ctx.stroke();

      ctx.strokeStyle = "rgba(37, 99, 235, 0.2)";
      ctx.beginPath();
      ctx.moveTo(0, h - 1);
      ctx.lineTo(w, h - 1);
      ctx.stroke();
    }

    drawBody(b) {
      if (this.dotMatrix) {
        this.drawBodyDots(b);
        return;
      }
      const ctx = this.ctx;
      const tone = TONES[b.tone] || TONES.gold;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 700 && !b.grabbed) {
        ctx.strokeStyle = tone.glow;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - b.vx * 0.035, b.y - b.vy * 0.035);
        ctx.stroke();
      }

      ctx.save();
      if (b.flash > 0.04) {
        ctx.shadowColor = tone.glow;
        ctx.shadowBlur = 16 + b.flash * 26;
      }
      if (b.type === "circle") {
        const grad = ctx.createLinearGradient(b.x - b.r, b.y - b.r, b.x + b.r, b.y + b.r);
        grad.addColorStop(0, tone.light);
        grad.addColorStop(0.55, tone.mid);
        grad.addColorStop(1, tone.deep);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = tone.edge;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.7, Math.PI * 1.08, Math.PI * 1.58);
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.36, Math.max(1.4, b.r * 0.12), 0, Math.PI * 2);
        ctx.fill();
      } else {
        const x = b.x - b.w / 2;
        const y = b.y - b.h / 2;
        const radius = Math.min(10, b.w * 0.22, b.h * 0.28);
        const grad = ctx.createLinearGradient(x, y, x + b.w * 0.4, y + b.h);
        grad.addColorStop(0, tone.light);
        grad.addColorStop(0.5, tone.mid);
        grad.addColorStop(1, tone.deep);
        roundRect(ctx, x, y, b.w, b.h, radius);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = tone.edge;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 1);
        ctx.lineTo(x + b.w - 6, y + 1);
        ctx.stroke();
      }

      if (b.grabbed) {
        ctx.strokeStyle = "rgba(37, 99, 235, 0.9)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        if (b.type === "circle") {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          roundRect(ctx, b.x - b.w / 2 - 6, b.y - b.h / 2 - 6, b.w + 12, b.h + 12, 12);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    drawBodyDots(b) {
      const ctx = this.ctx;
      const tone = TONES[b.tone] || TONES.gold;
      const speed = Math.hypot(b.vx, b.vy);
      const cell = 7;
      const dot = 2.6;

      if (speed > 420 && !b.grabbed) {
        const steps = 6;
        for (let i = 1; i <= steps; i++) {
          ctx.globalAlpha = 0.5 * (1 - i / (steps + 1));
          ctx.fillStyle = tone.mid;
          const tx = b.x - b.vx * 0.0065 * i;
          const ty = b.y - b.vy * 0.0065 * i;
          ctx.fillRect(tx - 1.2, ty - 1.2, 2.4, 2.4);
        }
        ctx.globalAlpha = 1;
      }

      const circle = b.type === "circle";
      const x0 = circle ? b.x - b.r : b.x - b.w / 2;
      const y0 = circle ? b.y - b.r : b.y - b.h / 2;
      const x1 = circle ? b.x + b.r : b.x + b.w / 2;
      const y1 = circle ? b.y + b.r : b.y + b.h / 2;
      const gx0 = Math.floor(x0 / cell) * cell;
      const gy0 = Math.floor(y0 / cell) * cell;
      const edgeBand = cell * 1.2;

      for (let gx = gx0; gx <= x1; gx += cell) {
        for (let gy = gy0; gy <= y1; gy += cell) {
          const px = gx + cell / 2;
          const py = gy + cell / 2;
          let inside;
          let edge;
          if (circle) {
            const d = Math.hypot(px - b.x, py - b.y);
            inside = d <= b.r;
            edge = d > b.r - edgeBand;
          } else {
            inside = px >= x0 && px <= x1 && py >= y0 && py <= y1;
            edge = px < x0 + edgeBand || px > x1 - edgeBand || py < y0 + edgeBand || py > y1 - edgeBand;
          }
          if (!inside) continue;
          const noise = ((gx * 73856093) ^ (gy * 19349663)) >>> 0;
          if (!edge && noise % 100 < 14) continue;
          ctx.fillStyle = edge ? tone.light : (noise % 100 < 30 ? tone.deep : tone.mid);
          ctx.globalAlpha = b.grabbed ? 0.95 : 0.9;
          ctx.fillRect(px - dot / 2, py - dot / 2, dot, dot);
        }
      }
      ctx.globalAlpha = 1;

      if (b.grabbed) {
        ctx.fillStyle = "rgba(191, 219, 254, 0.9)";
        const ringR = (circle ? b.r : Math.max(b.w, b.h) / 2) + 9;
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 10) {
          ctx.fillRect(b.x + Math.cos(a) * ringR - 1.2, b.y + Math.sin(a) * ringR - 1.2, 2.4, 2.4);
        }
      }
    }

    loop(now) {
      const dt = this.lastFrame ? Math.min(0.05, (now - this.lastFrame) / 1000) : 0.016;
      this.lastFrame = now;
      if (this.visible && this.active && document.visibilityState !== "hidden") {
        if (!this.paused) this.world.update(dt);
        if (this.cssW) {
          this.drawBackground();
          for (let i = 0; i < this.world.bodies.length; i++) this.drawBody(this.world.bodies[i]);
        }
        if (dt > 0) this.fps = this.fps * 0.9 + (1 / dt) * 0.1;
        if (this.onStats && now - this.statsAt > 260) {
          this.statsAt = now;
          let maxSpeed = 0;
          for (let i = 0; i < this.world.bodies.length; i++) {
            const b = this.world.bodies[i];
            const speed = Math.hypot(b.vx, b.vy);
            if (speed > maxSpeed) maxSpeed = speed;
          }
          this.onStats({
            bodies: this.world.bodies.length,
            fps: Math.round(this.fps),
            maxSpeed: Math.round(maxSpeed)
          });
        }
      }
      requestAnimationFrame(this.loop);
    }
  }

  return { Scene: Scene };
})();
