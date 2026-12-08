/* ============================================================
   FOUNDRY, Arduino bench (simulated)
   ============================================================ */

(function () {
  "use strict";

  const D = window.FOUNDRY_DATA;
  const F = window.Foundry;

  const MAX_PARTS = 6;
  const GOLD = "#2563EB";
  const GOLD_PALE = "#BFDBFE";
  const GOLD_RICH = "#1D4ED8";
  const PATINA = "#60A5FA";
  const PATINA_PALE = "#BFDBFE";
  const INK = "#FFFFFF";
  const MUTED = "#9CA3AF";
  const FAINT = "#6B7280";

  const SKETCHES = {
    button: {
      name: "Button → LED",
      pin: "D13 / D2",
      code: [
        "const int LED = 13;",
        "const int BTN = 2;",
        "",
        "void setup() {",
        "  pinMode(LED, OUTPUT);",
        "  pinMode(BTN, INPUT_PULLUP);",
        "  Serial.begin(9600);",
        "}",
        "",
        "void loop() {",
        "  bool pressed = !digitalRead(BTN);",
        "  digitalWrite(LED, pressed);",
        "  Serial.println(pressed ? \"pressed\" : \"released\");",
        "  delay(120);",
        "}"
      ].join("\n"),
      serial: ["[btn] released", "[btn] pressed → LED HIGH", "[btn] released → LED LOW", "[btn] pressed → LED HIGH"]
    },
    blink: {
      name: "Blink",
      pin: "D13",
      code: [
        "const int LED = 13;",
        "",
        "void setup() {",
        "  pinMode(LED, OUTPUT);",
        "  Serial.begin(9600);",
        "}",
        "",
        "void loop() {",
        "  digitalWrite(LED, HIGH);",
        "  Serial.println(\"LED on\");",
        "  delay(450);",
        "  digitalWrite(LED, LOW);",
        "  Serial.println(\"LED off\");",
        "  delay(450);",
        "}"
      ].join("\n"),
      serial: ["[pwm] LED HIGH", "[pwm] LED LOW", "[pwm] LED HIGH", "[pwm] LED LOW"]
    },
    analog: {
      name: "Analog read",
      pin: "A0",
      code: [
        "const int POT = A0;",
        "",
        "void setup() {",
        "  Serial.begin(9600);",
        "}",
        "",
        "void loop() {",
        "  int raw = analogRead(POT);",
        "  int volts = map(raw, 0, 1023, 0, 5000);",
        "  Serial.print(raw);",
        "  Serial.print(\" → \");",
        "  Serial.print(volts / 1000.0);",
        "  Serial.println(\" V\");",
        "  delay(250);",
        "}"
      ].join("\n"),
      serial: ["[adc] A0 = 512 → 2.50 V", "[adc] A0 = 733 → 3.58 V", "[adc] A0 = 920 → 4.49 V", "[adc] A0 = 118 → 0.58 V"]
    },
    servo: {
      name: "Servo sweep",
      pin: "D9 / PWM",
      code: [
        "#include <Servo.h>",
        "Servo arm;",
        "",
        "void setup() {",
        "  arm.attach(9);",
        "  Serial.begin(9600);",
        "}",
        "",
        "void loop() {",
        "  for (int a = 20; a <= 160; a += 2) {",
        "    arm.write(a);",
        "    Serial.println(a);",
        "    delay(15);",
        "  }",
        "}"
      ].join("\n"),
      serial: ["[servo] angle = 20", "[servo] angle = 65", "[servo] angle = 110", "[servo] angle = 160"]
    },
    oled: {
      name: "Status display",
      pin: "I2C / A4:A5",
      code: [
        "#include <Wire.h>",
        "#include <Adafruit_SSD1306.h>",
        "",
        "Adafruit_SSD1306 screen(128, 64, &Wire, -1);",
        "",
        "void setup() {",
        "  screen.begin(SSD1306_SWITCHCAPVCC, 0x3C);",
        "  screen.setTextSize(2);",
        "  screen.setTextColor(WHITE);",
        "}",
        "",
        "void loop() {",
        "  screen.clearDisplay();",
        "  screen.setCursor(0, 8);",
        "  screen.print(\"EIGENPLAY\");",
        "  screen.display();",
        "  delay(300);",
        "}"
      ].join("\n"),
      serial: ["[i2c] display ready 128×64", "[draw] EIGENPLAY LAB", "[draw] uptime 00:12", "[i2c] frame flushed"]
    },
    sonar: {
      name: "Radar ping",
      pin: "D9 / D10",
      code: [
        "const int TRIG = 9;",
        "const int ECHO = 10;",
        "",
        "void setup() {",
        "  pinMode(TRIG, OUTPUT);",
        "  pinMode(ECHO, INPUT);",
        "  Serial.begin(9600);",
        "}",
        "",
        "void loop() {",
        "  digitalWrite(TRIG, LOW);",
        "  delayMicroseconds(2);",
        "  digitalWrite(TRIG, HIGH);",
        "  delayMicroseconds(10);",
        "  digitalWrite(TRIG, LOW);",
        "  long cm = pulseIn(ECHO, HIGH) / 58;",
        "  Serial.print(cm);",
        "  Serial.println(\" cm\");",
        "  delay(300);",
        "}"
      ].join("\n"),
      serial: ["[ping] 42 cm", "[ping] 39 cm", "[ping] 88 cm", "[ping] 117 cm"]
    },
    buzzer: {
      name: "Alarm tone",
      pin: "D8",
      code: [
        "const int BUZZER = 8;",
        "",
        "void setup() {",
        "  pinMode(BUZZER, OUTPUT);",
        "}",
        "",
        "void loop() {",
        "  tone(BUZZER, 440);",
        "  delay(180);",
        "  tone(BUZZER, 880);",
        "  delay(180);",
        "  noTone(BUZZER);",
        "  delay(260);",
        "}"
      ].join("\n"),
      serial: ["[tone] 440 Hz", "[tone] 880 Hz", "[tone] off", "[tone] 440 Hz"]
    },
    rgb: {
      name: "Night rider",
      pin: "D3 / D5 / D6",
      code: [
        "const int R = 3, G = 5, B = 6;",
        "",
        "void setup() {",
        "  pinMode(R, OUTPUT);",
        "  pinMode(G, OUTPUT);",
        "  pinMode(B, OUTPUT);",
        "}",
        "",
        "void loop() {",
        "  analogWrite(R, 180);",
        "  analogWrite(G, 40);",
        "  analogWrite(B, 10);",
        "  delay(400);",
        "  analogWrite(R, 20);",
        "  analogWrite(G, 160);",
        "  analogWrite(B, 180);",
        "  delay(400);",
        "}"
      ].join("\n"),
      serial: ["[pwm] R 180 / G 40 / B 10", "[pwm] R 20 / G 160 / B 180", "[pwm] R 40 / G 40 / B 200", "[pwm] R 210 / G 120 / B 20"]
    },
    motor: {
      name: "Motor spin",
      pin: "D5 / H-bridge",
      code: [
        "const int ENA = 5;",
        "const int IN1 = 4;",
        "const int IN2 = 7;",
        "",
        "void setup() {",
        "  pinMode(ENA, OUTPUT);",
        "  pinMode(IN1, OUTPUT);",
        "  pinMode(IN2, OUTPUT);",
        "  Serial.begin(9600);",
        "}",
        "",
        "void loop() {",
        "  digitalWrite(IN1, HIGH);",
        "  digitalWrite(IN2, LOW);",
        "  analogWrite(ENA, 180);",
        "  Serial.println(180);",
        "  delay(500);",
        "}"
      ].join("\n"),
      serial: ["[pwm] ENA = 80 / 255", "[pwm] ENA = 140 / 255", "[pwm] ENA = 200 / 255", "[pwm] ENA = 240 / 255"]
    }
  };

  const SLOTS = [
    [0.13, 0.31], [0.13, 0.69],
    [0.87, 0.31], [0.87, 0.69],
    [0.34, 0.895], [0.66, 0.895]
  ];

  let selected = ["led", "button"];
  let running = false;
  let t = 0;
  let active = false;
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let lastFrame = 0;
  let serialClock = 0;
  let serialIdx = 0;
  let runToken = 0;
  let currentSketchId = "button";

  let canvas, ctx, out, stateEl, runLabel, shelf, lockNote;

  function byId(id) { return document.getElementById(id); }

  function isLocked(part) {
    return part.tier === "premium" && !F.isPremium();
  }

  function getSketchId() {
    const has = function (id) { return selected.indexOf(id) !== -1; };
    if (has("sonar")) return "sonar";
    if (has("oled")) return "oled";
    if (has("servo")) return "servo";
    if (has("motor")) return "motor";
    if (has("rgb")) return "rgb";
    if (has("buzzer")) return "buzzer";
    if (has("button") && has("led")) return "button";
    if (has("pot")) return "analog";
    if (has("led")) return "blink";
    if (has("button")) return "button";
    return "blink";
  }

  function updateMeta() {
    const premium = F.isPremium();
    const selectedText = selected.length + (selected.length === 1 ? " part selected" : " parts selected");
    F.$$("[data-bench-selected]").forEach(function (el) { el.textContent = selectedText; });
    F.$$("[data-bench-tier]").forEach(function (el) {
      el.textContent = premium ? "Lab Pass / 10 of 10 parts" : "Free bench / 4 of 10 parts";
    });
    if (lockNote) lockNote.hidden = premium;
    const shelfCount = document.querySelector(".shelf-head span");
    if (shelfCount) {
      shelfCount.textContent = premium
        ? "10 parts open · click to add or remove"
        : "4 open · 6 premium · click to add or remove";
    }
  }

  function renderShelf() {
    if (!shelf) return;
    shelf.innerHTML = D.parts.map(function (part) {
      const added = selected.indexOf(part.id) !== -1;
      const locked = isLocked(part);
      const classes = "part-card" + (added ? " is-added" : "") + (locked ? " is-locked" : "");
      const meta = added
        ? part.pin + " · added"
        : (locked ? "pass required" : part.pin + " · open");
      return (
        '<button class="' + classes + '" type="button" data-part="' + part.id + '" aria-pressed="' + added + '" title="' + F.escapeHTML(part.blurb) + '" aria-label="' +
          (locked ? "Locked premium part: " : (added ? "Remove " : "Add ")) + F.escapeHTML(part.name) + '">' +
          (part.tier === "premium" ? '<span class="premium-flag">PASS</span>' : "") +
          '<span class="check-flag">' + F.icon("check") + "</span>" +
          '<span class="part-glyph">' + part.glyph + "</span>" +
          '<span class="part-name">' + F.escapeHTML(part.name) + "</span>" +
          '<span class="part-meta">' + (locked ? F.icon("lock") : "") + meta + "</span>" +
        "</button>"
      );
    }).join("");

    shelf.querySelectorAll("[data-part]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const part = D.parts.find(function (p) { return p.id === btn.getAttribute("data-part"); });
        if (!part) return;
        if (isLocked(part)) { F.openModal("gateModal"); return; }
        const index = selected.indexOf(part.id);
        if (index !== -1) {
          selected.splice(index, 1);
        } else {
          if (selected.length >= MAX_PARTS) {
            F.toast("The board is full. Remove a part first.", "");
            return;
          }
          selected.push(part.id);
        }
        if (running) setRunning(false, true);
        renderShelf();
        updateMeta();
        renderSketch();
      });
    });
  }

  function updateBenchState() {
    if (!stateEl) return;
    stateEl.classList.toggle("is-running", running);
    const label = stateEl.querySelector("span");
    if (label) label.textContent = running ? "sketch running" : "idle";
    F.$$("[data-bench-run-label]").forEach(function (el) { el.textContent = running ? "Stop sketch" : "Run sketch"; });
  }

  function renderSketch() {
    currentSketchId = getSketchId();
    const sketch = SKETCHES[currentSketchId];
    const name = document.querySelector("[data-sketch-name]");
    const pin = document.querySelector("[data-sketch-pin]");
    const code = document.querySelector("[data-bench-code]");
    if (name) name.textContent = sketch.name;
    if (pin) pin.textContent = sketch.pin;
    if (code) F.setCode(code, sketch.code, "cpp");
    updateMeta();
  }

  function appendSerial(text, cls) {
    if (!out) return;
    const empty = out.querySelector(".serial-empty");
    if (empty) empty.remove();
    const div = document.createElement("div");
    if (cls) div.className = cls;
    div.textContent = text;
    out.appendChild(div);
    while (out.children.length > 36) out.removeChild(out.firstChild);
    out.scrollTop = out.scrollHeight;
  }

  function setRunning(next, silent) {
    if (next && !selected.length) {
      F.toast("Add a part from the shelf first.", "");
      return;
    }
    if (next === running) return;
    running = next;
    runToken += 1;
    const token = runToken;
    if (running) {
      t = 0;
      serialClock = 0;
      serialIdx = 0;
      if (out) out.innerHTML = "";
      appendSerial("> avrdude: compiling sketch…", "ser-sys");
      appendSerial("> upload complete. listening at 9600 baud.", "ser-sys");
      renderSketch();
      setTimeout(function () {
        if (running && token === runToken) appendSerial("> " + SKETCHES[currentSketchId].name + " started.", "ser-sys");
      }, 480);
    } else if (!silent) {
      appendSerial("> sketch stopped.", "ser-sys");
    }
    updateBenchState();
  }

  /* ---------------- canvas ---------------- */

  function roundRect(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function fit() {
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cssW = w;
    cssH = h;
  }

  function boardRect(w, h) {
    const bw = Math.min(310, w * 0.47);
    const bh = bw * 0.64;
    return { x: w / 2 - bw / 2, y: h / 2 - bh / 2, w: bw, h: bh };
  }

  function drawBoard(c, w, h, board, sketch) {
    const { x, y, w: bw, h: bh } = board;
    if (running) {
      c.save();
      c.shadowColor = "rgba(37, 99, 235, 0.22)";
      c.shadowBlur = 30;
      roundRect(c, x, y, bw, bh, 14);
      c.fillStyle = "#0F0F0F";
      c.fill();
      c.restore();
    }
    const grad = c.createLinearGradient(x, y, x + bw, y + bh);
    grad.addColorStop(0, "#181818");
    grad.addColorStop(1, "#080808");
    roundRect(c, x, y, bw, bh, 14);
    c.fillStyle = grad;
    c.fill();
    c.strokeStyle = "rgba(37, 99, 235, 0.36)";
    c.lineWidth = 1;
    c.stroke();

    c.save();
    roundRect(c, x + 8, y + 8, bw - 16, bh - 16, 9);
    c.strokeStyle = "rgba(37, 99, 235, 0.1)";
    c.stroke();
    c.restore();

    // decorative PCB traces
    c.save();
    c.strokeStyle = "rgba(37, 99, 235, 0.15)";
    c.lineWidth = 1;
    const cy = y + bh * 0.46;
    for (let i = 0; i < 5; i++) {
      const yy = y + 24 + i * ((bh - 48) / 4.4);
      c.beginPath();
      c.moveTo(x + 16, yy);
      c.lineTo(x + bw * 0.22, yy);
      c.lineTo(x + bw * 0.22 + 10, yy + 8);
      c.lineTo(x + bw * 0.4, yy + 8);
      c.stroke();
      c.beginPath();
      c.moveTo(x + bw - 16, yy);
      c.lineTo(x + bw * 0.78, yy);
      c.lineTo(x + bw * 0.78 - 10, yy + 8);
      c.lineTo(x + bw * 0.6, yy + 8);
      c.stroke();
    }
    c.restore();

    // pin headers
    for (let i = 0; i < 8; i++) {
      const pinX = x + bw * 0.3 + i * (bw * 0.056);
      c.fillStyle = "rgba(37, 99, 235, 0.38)";
      c.beginPath();
      c.arc(pinX, y + 10, 1.4, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(pinX, y + bh - 10, 1.4, 0, Math.PI * 2);
      c.fill();
    }

    // chip
    const chipW = bw * 0.3;
    const chipH = bh * 0.23;
    const chipX = x + bw / 2 - chipW / 2;
    const chipY = y + bh * 0.36;
    roundRect(c, chipX, chipY, chipW, chipH, 4);
    c.fillStyle = "#080808";
    c.fill();
    c.strokeStyle = "rgba(229, 229, 229, 0.16)";
    c.stroke();
    c.strokeStyle = "rgba(37, 99, 235, 0.22)";
    for (let i = 0; i < 4; i++) {
      const px = chipX + 7 + i * (chipW - 14) / 3;
      c.beginPath();
      c.moveTo(px, chipY - 6);
      c.lineTo(px, chipY);
      c.stroke();
      c.beginPath();
      c.moveTo(px, chipY + chipH);
      c.lineTo(px, chipY + chipH + 6);
      c.stroke();
    }

    // logo + status
    c.save();
    c.textAlign = "center";
    c.fillStyle = GOLD_PALE;
    c.font = "600 10px 'JetBrains Mono', monospace";
    c.fillText("EIGEN", x + bw / 2, y + bh * 0.24);
    c.fillStyle = FAINT;
    c.font = "500 7px 'JetBrains Mono', monospace";
    c.fillText("UNO / REV 01", x + bw / 2, y + bh * 0.24 + 12);
    c.textAlign = "left";
    c.fillStyle = "rgba(96, 165, 250, 0.9)";
    c.beginPath();
    c.arc(x + 20, y + bh - 20, 2.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = FAINT;
    c.font = "500 7px 'JetBrains Mono', monospace";
    c.fillText(running ? "ON" : "IDLE", x + 26, y + bh - 18);
    c.textAlign = "right";
    c.fillStyle = FAINT;
    c.fillText(sketch.pin, x + bw - 18, y + bh - 18);
    c.restore();
  }

  function wirePath(c, ax, ay, bx, by) {
    const mx = ax + (bx - ax) * 0.55;
    c.beginPath();
    c.moveTo(ax, ay);
    c.bezierCurveTo(mx, ay, mx, by, bx, by);
  }

  function drawWire(c, part, px, py, board, index) {
    let ax, ay;
    if (px < board.x) {
      ax = board.x;
      ay = Math.max(board.y + 20, Math.min(board.y + board.h - 20, py));
    } else if (px > board.x + board.w) {
      ax = board.x + board.w;
      ay = Math.max(board.y + 20, Math.min(board.y + board.h - 20, py));
    } else {
      ax = Math.max(board.x + 18, Math.min(board.x + board.w - 18, px));
      ay = py < board.y ? board.y : board.y + board.h;
    }

    const premium = part.tier === "premium";
    const tone = premium ? PATINA : GOLD;
    c.save();
    c.strokeStyle = premium ? "rgba(96, 165, 250, 0.42)" : "rgba(37, 99, 235, 0.4)";
    c.lineWidth = 1.2;
    if (running) c.setLineDash([5, 6]);
    wirePath(c, ax, ay, px, py);
    c.stroke();
    if (running) {
      c.setLineDash([]);
      const s = (t * 0.32 + index * 0.17) % 1;
      const mx = ax + (px - ax) * 0.55;
      const bx = px;
      const x1 = ax, y1 = ay, x2 = mx, y2 = ay, x3 = mx, y3 = py, x4 = bx, y4 = py;
      const u = 1 - s;
      const bxPt = u * u * u * x1 + 3 * u * u * s * x2 + 3 * u * s * s * x3 + s * s * s * x4;
      const byPt = u * u * u * y1 + 3 * u * u * s * y2 + 3 * u * s * s * y3 + s * s * s * y4;
      c.fillStyle = tone;
      c.shadowColor = tone;
      c.shadowBlur = 6;
      c.beginPath();
      c.arc(bxPt, byPt, 1.9, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    c.fillStyle = tone;
    c.beginPath();
    c.arc(ax, ay, 2.2, 0, Math.PI * 2);
    c.fill();
  }

  function drawPlate(c, size, accent) {
    const half = size / 2;
    roundRect(c, -half, -half, size, size, 11);
    c.fillStyle = "rgba(17, 17, 17, 0.92)";
    c.fill();
    c.strokeStyle = accent;
    c.globalAlpha = 0.34;
    c.stroke();
    c.globalAlpha = 1;
  }

  function drawPart(c, part, px, py, board, index, state) {
    const size = Math.max(46, Math.min(60, cssW * 0.075));
    const accent = part.tier === "premium" ? PATINA : GOLD;
    const labelY = py > cssH * 0.74 ? -size / 2 - 22 : size / 2 + 15;

    c.save();
    c.translate(px, py);
    drawPlate(c, size, accent);

    const level = state.ledLevel;
    const pressed = state.pressed;

    if (part.kind === "led") {
      if (level > 0.03) {
        const glow = c.createRadialGradient(0, 0, 2, 0, 0, 28);
        glow.addColorStop(0, "rgba(191, 219, 254, " + (0.55 * level) + ")");
        glow.addColorStop(0.5, "rgba(37, 99, 235, " + (0.2 * level) + ")");
        glow.addColorStop(1, "rgba(37, 99, 235, 0)");
        c.fillStyle = glow;
        c.beginPath();
        c.arc(0, 0, 28, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#181818";
      c.beginPath();
      c.arc(0, 2, 9, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(37, 99, 235, 0.5)";
      c.stroke();
      c.fillStyle = level > 0.05 ? "rgba(191, 219, 254, " + (0.35 + 0.65 * level) + ")" : "#374151";
      c.beginPath();
      c.arc(0, 2, 5.5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = MUTED;
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(-4, 10); c.lineTo(-4, 17); c.stroke();
      c.beginPath(); c.moveTo(4, 10); c.lineTo(4, 17); c.stroke();
    } else if (part.kind === "button") {
      roundRect(c, -13, -8 + (pressed ? 1.5 : 0), 26, 16, 4);
      c.fillStyle = "#181818";
      c.fill();
      c.strokeStyle = "rgba(37, 99, 235, 0.45)";
      c.stroke();
      c.fillStyle = pressed ? GOLD_PALE : "#374151";
      c.beginPath();
      c.arc(0, -5 + (pressed ? 1.5 : 0), 6.5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = MUTED;
      c.beginPath(); c.moveTo(-10, 8); c.lineTo(-10, 15); c.stroke();
      c.beginPath(); c.moveTo(10, 8); c.lineTo(10, 15); c.stroke();
    } else if (part.kind === "pot") {
      c.fillStyle = "#0F0F0F";
      c.beginPath();
      c.arc(0, 0, 11, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(37, 99, 235, 0.45)";
      c.stroke();
      const angle = -1.9 + (running ? (0.5 + 0.5 * Math.sin(t * 0.9)) * 3.4 : 1.4);
      c.strokeStyle = GOLD;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(angle) * 7.5, Math.sin(angle) * 7.5);
      c.stroke();
      c.fillStyle = "#202020";
      c.beginPath();
      c.arc(0, 0, 4, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = MUTED;
      c.lineWidth = 1;
      for (let i = -1; i <= 1; i++) {
        c.beginPath(); c.moveTo(i * 6, 11); c.lineTo(i * 6, 17); c.stroke();
      }
    } else if (part.kind === "resistor") {
      c.strokeStyle = MUTED;
      c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(-19, 0); c.lineTo(-13, 0); c.stroke();
      c.beginPath(); c.moveTo(13, 0); c.lineTo(19, 0); c.stroke();
      roundRect(c, -13, -5.5, 26, 11, 5);
      c.fillStyle = "#E5E7EB";
      c.fill();
      c.strokeStyle = "rgba(37, 99, 235, 0.4)";
      c.stroke();
      const stripes = [GOLD_RICH, PATINA, "#374151"];
      stripes.forEach(function (color, i) {
        c.fillStyle = color;
        c.fillRect(-6 + i * 5, -5.5, 2, 11);
      });
    } else if (part.kind === "servo") {
      roundRect(c, -14, -8, 28, 21, 4);
      c.fillStyle = "#0F0F0F";
      c.fill();
      c.strokeStyle = "rgba(96, 165, 250, 0.45)";
      c.stroke();
      const angle = running ? (0.35 + Math.sin(t * 1.5) * 1.15) : 0.8;
      c.strokeStyle = PATINA_PALE;
      c.lineWidth = 3;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(0, 2);
      c.lineTo(Math.cos(angle) * 17, -Math.abs(Math.sin(angle)) * 8 - 8);
      c.stroke();
      c.fillStyle = GOLD;
      c.beginPath();
      c.arc(0, 2, 3.4, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = MUTED;
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(-10, 13); c.lineTo(-10, 18); c.stroke();
      c.beginPath(); c.moveTo(10, 13); c.lineTo(10, 18); c.stroke();
    } else if (part.kind === "oled") {
      roundRect(c, -19, -13, 38, 26, 3);
      c.fillStyle = "#060606";
      c.fill();
      c.strokeStyle = "rgba(96, 165, 250, 0.5)";
      c.stroke();
      c.save();
      c.beginPath();
      c.rect(-17.5, -11.5, 35, 20);
      c.clip();
      c.fillStyle = running ? PATINA_PALE : "rgba(96, 165, 250, 0.55)";
      c.font = "600 7px 'JetBrains Mono', monospace";
      c.textAlign = "left";
      const showSonar = selected.indexOf("sonar") !== -1;
      if (showSonar) {
        c.fillText("RANGE", -14, -3);
        c.font = "600 12px 'JetBrains Mono', monospace";
        c.fillText((42 + Math.round(Math.sin(t) * 8)) + "cm", -14, 9);
      } else {
        c.fillText("EIGEN", -14, -2);
        c.font = "500 6px 'JetBrains Mono', monospace";
        c.fillText(running ? "BENCH / OK" : "STANDBY", -14, 8);
      }
      if (running) {
        const blink = Math.sin(t * 3) > 0;
        if (blink) {
          c.fillStyle = GOLD;
          c.fillRect(12, 12, 4, 1.5);
        }
      }
      c.restore();
      c.strokeStyle = MUTED;
      c.beginPath(); c.moveTo(-13, 13); c.lineTo(-13, 18); c.stroke();
      c.beginPath(); c.moveTo(-5, 13); c.lineTo(-5, 18); c.stroke();
      c.beginPath(); c.moveTo(5, 13); c.lineTo(5, 18); c.stroke();
      c.beginPath(); c.moveTo(13, 13); c.lineTo(13, 18); c.stroke();
    } else if (part.kind === "sonar") {
      roundRect(c, -15, -13, 30, 26, 5);
      c.fillStyle = "#0F0F0F";
      c.fill();
      c.strokeStyle = "rgba(96, 165, 250, 0.48)";
      c.stroke();
      [-7, 7].forEach(function (dx) {
        c.fillStyle = "#080808";
        c.beginPath();
        c.arc(dx, 0, 5.5, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "rgba(96, 165, 250, 0.55)";
        c.stroke();
        c.fillStyle = PATINA;
        c.beginPath();
        c.arc(dx, 0, 1.8, 0, Math.PI * 2);
        c.fill();
      });
      if (running) {
        const phase = (t * 1.4) % 1;
        c.save();
        c.strokeStyle = "rgba(96, 165, 250, " + (0.5 * (1 - phase)) + ")";
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(-20, 0, 8 + phase * 26, Math.PI * 0.55, Math.PI * 1.45);
        c.stroke();
        c.restore();
      }
    } else if (part.kind === "buzzer") {
      c.fillStyle = "#0F0F0F";
      c.beginPath();
      c.arc(0, 0, 11, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(37, 99, 235, 0.45)";
      c.stroke();
      c.fillStyle = "#080808";
      c.beginPath();
      c.arc(0, -2, 2.4, 0, Math.PI * 2);
      c.fill();
      if (running) {
        c.strokeStyle = "rgba(37, 99, 235, " + (0.4 + 0.3 * Math.sin(t * 7)) + ")";
        c.lineWidth = 1;
        [14, 19].forEach(function (r) {
          c.beginPath();
          c.arc(0, 0, r, -0.6, 0.6);
          c.stroke();
        });
      }
      c.strokeStyle = MUTED;
      c.beginPath(); c.moveTo(-6, 11); c.lineTo(-6, 17); c.stroke();
      c.beginPath(); c.moveTo(6, 11); c.lineTo(6, 17); c.stroke();
    } else if (part.kind === "rgb") {
      const hue = running ? (t * 60) % 360 : 40;
      if (running) {
        const glow = c.createRadialGradient(0, 0, 2, 0, 0, 24);
        glow.addColorStop(0, "hsla(" + hue + ", 80%, 65%, .45)");
        glow.addColorStop(1, "hsla(" + hue + ", 80%, 65%, 0)");
        c.fillStyle = glow;
        c.beginPath();
        c.arc(0, 0, 24, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#0F0F0F";
      c.beginPath();
      c.arc(0, 0, 12, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(37, 99, 235, 0.4)";
      c.stroke();
      [[-6, "255, 90, 80"], [0, "120, 230, 140"], [6, "90, 150, 255"]].forEach(function (item, i) {
        const alpha = running ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4 + i * 2)) : 0.35;
        c.fillStyle = "rgba(" + item[1] + "," + alpha + ")";
        c.beginPath();
        c.arc(item[0], 0, 3.2, 0, Math.PI * 2);
        c.fill();
      });
    } else if (part.kind === "motor") {
      const spin = running ? t * 5 : 0.7;
      c.fillStyle = "#0F0F0F";
      c.beginPath();
      c.arc(0, 0, 13, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "rgba(37, 99, 235, 0.45)";
      c.stroke();
      c.save();
      c.rotate(spin);
      c.strokeStyle = GOLD;
      c.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        c.beginPath();
        c.moveTo(2, 0);
        c.lineTo(9, 0);
        c.stroke();
      }
      c.restore();
      c.fillStyle = GOLD_PALE;
      c.beginPath();
      c.arc(0, 0, 2.6, 0, Math.PI * 2);
      c.fill();
    }

    // labels
    c.textAlign = "center";
    c.fillStyle = MUTED;
    c.font = "500 8px 'JetBrains Mono', monospace";
    c.fillText(part.name.toUpperCase(), 0, labelY);
    c.fillStyle = FAINT;
    c.font = "500 7px 'JetBrains Mono', monospace";
    c.fillText(part.pin, 0, labelY + 10);

    c.restore();

    if (state.running) {
      c.save();
      c.strokeStyle = "rgba(37, 99, 235, 0.16)";
      c.beginPath();
      c.arc(px, py, size / 2 + 3, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }

  function draw() {
    if (!ctx || !cssW) return;
    const c = ctx;
    const w = cssW;
    const h = cssH;

    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#0A0A0A");
    bg.addColorStop(1, "#060606");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    c.save();
    c.strokeStyle = "rgba(37, 99, 235, 0.045)";
    c.lineWidth = 1;
    const step = 34;
    for (let x = step; x < w; x += step) {
      c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, h); c.stroke();
    }
    for (let y = step; y < h; y += step) {
      c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); c.stroke();
    }
    c.restore();

    const glow = c.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, Math.max(w, h) * 0.55);
    glow.addColorStop(0, running ? "rgba(37, 99, 235, 0.085)" : "rgba(37, 99, 235, 0.04)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);

    const board = boardRect(w, h);
    const sketch = SKETCHES[currentSketchId];
    drawBoard(c, w, h, board, sketch);

    const pressed = running && currentSketchId === "button" && Math.sin(t * 2.6) > 0.15;
    const ledLevel = running
      ? (currentSketchId === "button" ? (pressed ? 1 : 0.08) : 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 4.2)))
      : 0;
    const state = { running: running, ledLevel: ledLevel, pressed: pressed };

    const parts = selected.map(function (id) {
      return D.parts.find(function (p) { return p.id === id; });
    }).filter(Boolean);

    parts.forEach(function (part, i) {
      const slot = SLOTS[i % SLOTS.length];
      const px = w * slot[0];
      const py = h * slot[1];
      drawWire(c, part, px, py, board, i);
    });

    parts.forEach(function (part, i) {
      const slot = SLOTS[i % SLOTS.length];
      drawPart(c, part, w * slot[0], h * slot[1], board, i, state);
    });

    if (!parts.length) {
      c.save();
      c.textAlign = "center";
      c.fillStyle = FAINT;
      c.font = "500 9px 'JetBrains Mono', monospace";
      c.fillText("NO PARTS WIRED", w / 2, h * 0.13);
      c.fillStyle = "rgba(168, 155, 134, 0.55)";
      c.font = "400 8px 'Space Grotesk', sans-serif";
      c.fillText("add a component from the shelf below", w / 2, h * 0.13 + 15);
      c.restore();
    }
  }

  function loop(now) {
    const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;
    if (active) {
      if (running) {
        t += dt;
        serialClock += dt;
        if (serialClock > 0.95) {
          const sketch = SKETCHES[currentSketchId];
          appendSerial("> " + sketch.serial[serialIdx % sketch.serial.length]);
          serialIdx += 1;
          serialClock = 0;
        }
      }
      draw();
    }
    requestAnimationFrame(loop);
  }

  function setActive(next) {
    active = next;
    if (next) setTimeout(fit, 30);
  }

  function init() {
    canvas = byId("benchCanvas");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    out = document.querySelector("[data-serial-output]");
    stateEl = document.querySelector("[data-bench-state]");
    shelf = document.querySelector("[data-parts-grid]");
    lockNote = document.querySelector("[data-lock-note]");

    renderShelf();
    renderSketch();
    updateMeta();
    updateBenchState();
    fit();

    const runBtn = document.querySelector("[data-bench-run]");
    if (runBtn) runBtn.addEventListener("click", function () { setRunning(!running, false); });

    const clearBtn = document.querySelector("[data-serial-clear]");
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (!out) return;
      out.innerHTML = '<div class="serial-empty">serial cleared</div>';
    });

    let wasPremium = F.isPremium();
    document.addEventListener("foundry:change", function () {
      if (F.isPremium() !== wasPremium) {
        wasPremium = F.isPremium();
        if (wasPremium && running) setRunning(false, true);
        renderShelf();
        updateMeta();
        renderSketch();
        if (wasPremium) F.toast("Premium bench unlocked. Six more parts are live.", "success");
      }
    });

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(function () { fit(); });
      ro.observe(canvas.parentElement || canvas);
    } else {
      window.addEventListener("resize", fit);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") lastFrame = 0;
    });

    requestAnimationFrame(loop);
  }

  window.FoundryBench = {
    setActive: setActive,
    refresh: function () { renderShelf(); renderSketch(); updateMeta(); },
    stop: function () { if (running) setRunning(false, true); }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
