/* ============================================================
   FOUNDRY - compact 2D rigid-body sandbox
   Circles + axis-aligned boxes, walls, impulses, fixed step.
   ============================================================ */

window.Physics = (function () {
  "use strict";

  let uid = 0;

  class Body {
    constructor(opts) {
      const o = opts || {};
      this.id = ++uid;
      this.type = o.type === "box" ? "box" : "circle";
      this.x = o.x || 0;
      this.y = o.y || 0;
      this.r = o.r || 18;
      this.w = o.w || 38;
      this.h = o.h || 38;
      this.vx = o.vx || 0;
      this.vy = o.vy || 0;
      this.tone = o.tone || "gold";
      this.density = o.density || 1;
      this.restitution = o.restitution == null ? 0.52 : o.restitution;
      this.friction = o.friction == null ? 0.32 : o.friction;
      this.grabbed = false;
      this.born = performance.now();
      this.flash = 0;

      const area = this.type === "circle" ? Math.PI * this.r * this.r : this.w * this.h;
      this.mass = Math.max(0.25, (area * this.density) / 900);
      this.invMass = 1 / this.mass;
    }

    get radius() { return this.type === "circle" ? this.r : Math.max(this.w, this.h) / 2; }
    get halfW() { return this.type === "circle" ? this.r : this.w / 2; }
    get halfH() { return this.type === "circle" ? this.r : this.h / 2; }

    contains(px, py) {
      if (this.type === "circle") {
        const dx = px - this.x;
        const dy = py - this.y;
        return dx * dx + dy * dy <= this.r * this.r;
      }
      return px >= this.x - this.w / 2 && px <= this.x + this.w / 2 &&
        py >= this.y - this.h / 2 && py <= this.y + this.h / 2;
    }
  }

  class World {
    constructor(opts) {
      const o = opts || {};
      this.width = o.width || 600;
      this.height = o.height || 400;
      this.gravity = o.gravity == null ? 1600 : o.gravity;
      this.bounce = o.bounce == null ? 0.46 : o.bounce;
      this.friction = o.friction == null ? 0.5 : o.friction;
      this.timeScale = 1;
      this.bodies = [];
      this.accumulator = 0;
      this.fixed = 1 / 120;
      this.maxBodies = o.maxBodies || 90;
    }

    add(body) {
      if (!(body instanceof Body)) return null;
      if (this.bodies.length >= this.maxBodies) this.bodies.shift();
      this.bodies.push(body);
      return body;
    }

    remove(body) {
      const i = this.bodies.indexOf(body);
      if (i !== -1) this.bodies.splice(i, 1);
    }

    clear() { this.bodies.length = 0; this.accumulator = 0; }

    setSize(w, h) {
      this.width = w;
      this.height = h;
      const pad = 3;
      this.bodies.forEach(function (b) {
        b.x = Math.max(b.halfW + pad, Math.min(w - b.halfW - pad, b.x));
        b.y = Math.max(b.halfH + pad, Math.min(h - b.halfH - pad, b.y));
      });
    }

    findAt(x, y) {
      for (let i = this.bodies.length - 1; i >= 0; i--) {
        if (this.bodies[i].contains(x, y)) return this.bodies[i];
      }
      return null;
    }

    shake(force) {
      const f = force || 380;
      this.bodies.forEach(function (b) {
        if (b.grabbed) return;
        b.vx += (Math.random() - 0.5) * f;
        b.vy += (Math.random() - 0.5) * f - f * 0.18;
      });
    }

    update(dt) {
      const scaled = Math.max(0, Math.min(0.05, dt)) * this.timeScale;
      this.accumulator += scaled;
      let steps = 0;
      while (this.accumulator >= this.fixed && steps < 8) {
        this.substep(this.fixed);
        this.accumulator -= this.fixed;
        steps += 1;
      }
      if (steps === 8) this.accumulator = 0;
      for (let i = 0; i < this.bodies.length; i++) {
        const b = this.bodies[i];
        if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 3.4);
      }
    }

    substep(dt) {
      const bodies = this.bodies;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (b.grabbed) continue;
        b.vy += this.gravity * dt;
        b.vx *= 0.9995;
        b.vy *= 0.9995;
        const cap = 3000;
        b.vx = Math.max(-cap, Math.min(cap, b.vx));
        b.vy = Math.max(-cap, Math.min(cap, b.vy));
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        this.wall(b);
      }
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            this.pair(bodies[i], bodies[j]);
          }
        }
      }
    }

    wall(b) {
      const pw = 1;
      let hitFloor = false;
      if (b.x - b.halfW < pw) {
        b.x = b.halfW + pw;
        if (b.vx < 0) b.vx = -b.vx * this.restitutionOf(b);
      } else if (b.x + b.halfW > this.width - pw) {
        b.x = this.width - b.halfW - pw;
        if (b.vx > 0) b.vx = -b.vx * this.restitutionOf(b);
      }
      if (b.y - b.halfH < pw) {
        b.y = b.halfH + pw;
        if (b.vy < 0) b.vy = -b.vy * this.restitutionOf(b);
      } else if (b.y + b.halfH > this.height - pw) {
        b.y = this.height - b.halfH - pw;
        if (b.vy > 0) {
          if (Math.abs(b.vy) > 26) {
            b.vy = -b.vy * this.restitutionOf(b);
            b.flash = Math.min(1, Math.abs(b.vy) / 900);
          } else {
            b.vy = 0;
          }
          b.vx *= 1 - Math.min(0.5, b.friction * this.friction * 0.16);
          hitFloor = true;
        }
      }
      if (hitFloor && Math.abs(b.vx) < 2.2) b.vx = 0;
    }

    restitutionOf(b) {
      return Math.min(0.985, b.restitution * this.bounce * 1.45);
    }

    pair(a, b) {
      if (a.type === "circle" && b.type === "circle") this.circleCircle(a, b);
      else if (a.type === "box" && b.type === "box") this.boxBox(a, b);
      else if (a.type === "circle" && b.type === "box") this.circleBox(a, b);
      else this.circleBox(b, a, true);
    }

    resolve(a, b, nx, ny, pen) {
      const inv = a.invMass + b.invMass;
      if (inv <= 0) return;
      const correction = Math.max(pen - 0.01, 0) / inv * 0.72;
      a.x -= nx * correction * a.invMass;
      a.y -= ny * correction * a.invMass;
      b.x += nx * correction * b.invMass;
      b.y += ny * correction * b.invMass;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const velNormal = rvx * nx + rvy * ny;
      if (velNormal > 0) return;

      const e = Math.min(this.restitutionOf(a), this.restitutionOf(b));
      const j = -(1 + e) * velNormal / inv;
      a.vx -= j * nx * a.invMass;
      a.vy -= j * ny * a.invMass;
      b.vx += j * nx * b.invMass;
      b.vy += j * ny * b.invMass;

      const tx = -ny;
      const ty = nx;
      const velTangent = rvx * tx + rvy * ty;
      const mu = Math.sqrt(a.friction * b.friction) * this.friction;
      let jt = -velTangent / inv;
      const maxF = Math.abs(j) * mu;
      jt = Math.max(-maxF, Math.min(maxF, jt));
      a.vx -= jt * tx * a.invMass;
      a.vy -= jt * ty * a.invMass;
      b.vx += jt * tx * b.invMass;
      b.vy += jt * ty * b.invMass;

      a.flash = Math.max(a.flash, Math.min(0.9, Math.abs(velNormal) / 1100));
      b.flash = Math.max(b.flash, Math.min(0.9, Math.abs(velNormal) / 1100));
    }

    circleCircle(a, b) {
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const rsum = a.r + b.r;
      let distSq = dx * dx + dy * dy;
      if (distSq >= rsum * rsum) return;
      let dist = Math.sqrt(distSq);
      if (dist < 0.0001) {
        dx = 1; dy = 0; dist = 0.0001;
      }
      this.resolve(a, b, dx / dist, dy / dist, rsum - dist);
    }

    boxBox(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const ox = (a.w + b.w) / 2 - Math.abs(dx);
      const oy = (a.h + b.h) / 2 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) return;
      if (ox < oy) this.resolve(a, b, dx < 0 ? -1 : 1, 0, ox);
      else this.resolve(a, b, 0, dy < 0 ? -1 : 1, oy);
    }

    circleBox(a, b, flipped) {
      const circle = flipped ? b : a;
      const box = flipped ? a : b;
      const hw = box.w / 2;
      const hh = box.h / 2;
      const cx = Math.max(box.x - hw, Math.min(box.x + hw, circle.x));
      const cy = Math.max(box.y - hh, Math.min(box.y + hh, circle.y));
      let dx = cx - circle.x;
      let dy = cy - circle.y;
      let dist = Math.hypot(dx, dy);

      if (dist < 0.0001) {
        const left = circle.x - (box.x - hw);
        const right = (box.x + hw) - circle.x;
        const top = circle.y - (box.y - hh);
        const bottom = (box.y + hh) - circle.y;
        const min = Math.min(left, right, top, bottom);
        let ox = 0, oy = 0;
        if (min === left) ox = -1;
        else if (min === right) ox = 1;
        else if (min === top) oy = -1;
        else oy = 1;
        // circle center is inside the box: push to the nearest edge
        const pen = circle.r + min;
        if (flipped) this.resolve(a, b, -ox, -oy, pen);
        else this.resolve(a, b, ox, oy, pen);
        return;
      }

      if (dist >= circle.r) return;
      const nx = dx / dist;
      const ny = dy / dist;
      if (flipped) this.resolve(a, b, -nx, -ny, circle.r - dist);
      else this.resolve(a, b, nx, ny, circle.r - dist);
    }
  }

  return { World: World, Body: Body };
})();
