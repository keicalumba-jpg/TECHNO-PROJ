/* ============================================================
   FOUNDRY, playground: sandboxed JavaScript + Python runner
   ============================================================ */

(function () {
  "use strict";

  const F = window.Foundry;

  const BUDGET_MS = 2000;
  const LOAD_MS = 8000;
  const EMPTY = '<div class="play-empty">Run a snippet to see its output here.</div>';

  const LANGS = {
    js: {
      name: "JavaScript",
      file: "editor.js",
      hint: "console.log to inspect",
      indent: "  ",
      sample: [
        "const scores = [42, 17, 88, 5];",
        "",
        "const doubled = scores.filter(n => n > 10).map(n => n * 2);",
        'console.log("doubled:", doubled);',
        'console.log("total:", doubled.reduce((a, b) => a + b, 0));',
        "",
        "for (let i = 0; i < 3; i++) {",
        "  console.log(`tick ${i}`);",
        "}"
      ].join("\n")
    },
    python: {
      name: "Python",
      file: "main.py",
      hint: "print() to inspect",
      indent: "    ",
      sample: [
        "scores = [42, 17, 88, 5]",
        "",
        "doubled = [n * 2 for n in scores if n > 10]",
        'print("doubled:", doubled)',
        'print("total:", sum(doubled))',
        "",
        "for i in range(3):",
        '    print("tick", i)'
      ].join("\n")
    }
  };

  const ENGINE_BASE = new URL("assets/vendor/skulpt/", document.baseURI).href;

  let area = null;
  let output = null;
  let stateEl = null;
  let hintEl = null;
  let langSelect = null;
  let frame = null;
  let timer = null;
  let watchdog = null;
  let runId = 0;
  let lastState = "ready";
  let started = 0;
  let lang = "js";
  const drafts = {};

  /* ---------- formatting (mirrored inside the sandbox) ---------- */

  function fmt(value) {
    if (typeof value === "string") return value;
    if (typeof value === "undefined") return "undefined";
    if (value === null) return "null";
    if (typeof value === "function") return "ƒ " + (value.name || "anonymous") + "()";
    if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") return String(value);
    if (value instanceof Error) return value.name + ": " + value.message;
    try {
      const seen = [];
      return JSON.stringify(value, function (key, val) {
        if (typeof val === "object" && val !== null) {
          if (seen.indexOf(val) !== -1) return "[Circular]";
          seen.push(val);
        }
        if (typeof val === "function") return "ƒ " + (val.name || "");
        if (typeof val === "undefined") return "undefined";
        return val;
      });
    } catch (err) {
      return String(value);
    }
  }

  const FMT_SOURCE = fmt.toString();

  /* ---------- sandbox documents ---------- */

  const SEND_SOURCE =
    "var RUN=" + "__RUN__" + ";" +
    "function send(level, parts){ parent.postMessage({eigenplay:1, run:RUN, level:level, parts:parts}, '*'); }";

  function buildJsFrame(code, id) {
    // The snippet travels base64-encoded and is executed by a script element
    // inside a sandboxed frame, so our own code never calls eval.
    const encoded = btoa(encodeURIComponent(code));
    return (
      "<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head><body><script>" +
      SEND_SOURCE.replace("__RUN__", String(id)) +
      "var fmt=" + FMT_SOURCE + ";" +
      "['log','info','warn','error'].forEach(function(k){ console[k]=function(){ send(k, Array.prototype.map.call(arguments, fmt)); }; });" +
      "window.addEventListener('error', function(e){ send('error', [String(e.message) + (e.lineno ? ' (line ' + e.lineno + ')' : '')]); });" +
      "window.addEventListener('unhandledrejection', function(e){ send('error', ['Unhandled promise rejection: ' + fmt(e.reason)]); });" +
      "send('go', []);" +
      "try { var s=document.createElement('script'); s.textContent=decodeURIComponent(atob('" + encoded + "')); document.body.appendChild(s); }" +
      "catch (err) { send('error', [String((err && err.stack) || err)]); }" +
      "send('done', []);" +
      "<\/script></body></html>"
    );
  }

  function buildPyFrame(code, id) {
    // Skulpt (MIT) is vendored; it compiles Python to JS inside this frame only.
    const encoded = btoa(encodeURIComponent(code));
    return (
      "<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head><body>" +
      '<script src="' + ENGINE_BASE + 'skulpt.min.js"><\/script>' +
      '<script src="' + ENGINE_BASE + 'skulpt-stdlib.js"><\/script>' +
      "<script>" +
      SEND_SOURCE.replace("__RUN__", String(id)) +
      "var buf='';" +
      "function out(text){ buf += text.replace(/\\r/g, ''); var i; while((i=buf.indexOf('\\n'))!==-1){ send('log',[buf.slice(0,i)]); buf=buf.slice(i+1); } }" +
      "function flush(){ if(buf){ send('log',[buf]); buf=''; } }" +
      "function finish(){ flush(); send('done', []); }" +
      "function fail(err){ flush(); send('error', [String(err && err.toString ? err.toString() : err)]); finish(); }" +
      "send('go', []);" +
      "try {" +
      "Sk.configure({ output: out, read: function(x){ if(!Sk.builtinFiles || !Sk.builtinFiles['files'][x]){ throw 'File not found: ' + x; } return Sk.builtinFiles['files'][x]; }, __future__: Sk.python3 });" +
      "var res = Sk.importMainWithBody('<stdin>', false, decodeURIComponent(atob('" + encoded + "')), true);" +
      "if (res && typeof res.then === 'function') { res.then(finish, fail); } else { finish(); }" +
      "} catch (err) { fail(err); }" +
      "<\/script></body></html>"
    );
  }

  function destroyFrame() {
    if (frame) {
      frame.remove();
      frame = null;
    }
  }

  /* ---------- console rendering ---------- */

  function setState(value) {
    lastState = value;
    if (!stateEl) return;
    stateEl.textContent = value;
    stateEl.dataset.state = value;
  }

  function clearOutput() {
    if (!output) return;
    output.innerHTML = "";
  }

  function resetConsole() {
    if (!output) return;
    output.innerHTML = EMPTY;
  }

  function appendLine(level, parts) {
    if (!output) return;
    const empty = output.querySelector(".play-empty");
    if (empty) empty.remove();
    const line = document.createElement("div");
    line.className = "play-line play-line--" + (level === "done" ? "log" : level);
    const prefix = document.createElement("span");
    prefix.className = "play-prefix";
    prefix.textContent = level === "error" ? "✕" : level === "warn" ? "!" : level === "time" ? "⏱" : "›";
    const text = document.createElement("span");
    text.className = "play-text";
    text.textContent = parts.length ? parts.join(" ") : " ";
    line.appendChild(prefix);
    line.appendChild(text);
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  }

  /* ---------- run ---------- */

  function clearTimers() {
    clearTimeout(timer);
    clearTimeout(watchdog);
    timer = null;
    watchdog = null;
  }

  function killStuck() {
    if (!frame) return;
    const stuck = lastState === "running";
    destroyFrame();
    if (stuck) {
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      appendLine("time", ["Stopped after " + seconds + "s. The code never finished. Check for an infinite loop."]);
      setState("stopped");
    }
  }

  function budget() {
    clearTimeout(timer);
    started = Date.now();
    timer = setTimeout(killStuck, BUDGET_MS + 400);
  }

  function run() {
    if (!area) return;
    clearTimers();
    destroyFrame();
    runId += 1;
    const id = runId;
    clearOutput();
    setState("running");
    started = Date.now();

    const sandbox = document.createElement("iframe");
    sandbox.className = "play-frame";
    sandbox.setAttribute("sandbox", "allow-scripts");
    sandbox.setAttribute("title", "Playground sandbox");
    sandbox.setAttribute("aria-hidden", "true");
    sandbox.tabIndex = -1;
    sandbox.srcdoc = lang === "python" ? buildPyFrame(area.value, id) : buildJsFrame(area.value, id);
    document.body.appendChild(sandbox);
    frame = sandbox;

    // Python must fetch and parse the vendored engine first; if the frame blocks
    // before reporting readiness, this fallback still stops it.
    timer = setTimeout(killStuck, lang === "python" ? BUDGET_MS + 3400 : BUDGET_MS + 400);

    watchdog = setTimeout(function () {
      if (!frame || lastState !== "running") return;
      destroyFrame();
      appendLine("warn", ["The " + LANGS[lang].name + " engine did not start. Serve the site over HTTP and check assets/vendor/skulpt."]);
      setState("stopped");
    }, LOAD_MS);
  }

  function resetCode() {
    if (!area) return;
    area.value = LANGS[lang].sample;
    drafts[lang] = area.value;
    resetConsole();
    setState("ready");
  }

  /* ---------- language ---------- */

  function applyLangMeta() {
    const meta = LANGS[lang];
    if (hintEl) hintEl.textContent = meta.file + " · " + meta.hint;
    if (area) area.setAttribute("aria-label", meta.name + " editor");
    const resetBtn = F.$("[data-play-reset]");
    if (resetBtn) resetBtn.title = "Restore the " + meta.name + " sample";
  }

  function selectLang(next) {
    if (!LANGS[next] || next === lang) return;
    clearTimers();
    destroyFrame();
    drafts[lang] = area.value;
    lang = next;
    area.value = drafts[lang] != null ? drafts[lang] : LANGS[lang].sample;
    applyLangMeta();
    resetConsole();
    setState("ready");
  }

  function init() {
    area = F.$("[data-play-code]");
    output = F.$("[data-play-output]");
    stateEl = F.$("[data-play-state]");
    hintEl = F.$("[data-play-hint]");
    langSelect = F.$("[data-play-lang]");
    if (!area) return;

    area.value = LANGS[lang].sample;
    applyLangMeta();
    setState("ready");

    if (langSelect) {
      langSelect.value = lang;
      langSelect.addEventListener("change", function () { selectLang(langSelect.value); });
    }

    const runBtn = F.$("[data-play-run]");
    if (runBtn) runBtn.addEventListener("click", run);

    const resetBtn = F.$("[data-play-reset]");
    if (resetBtn) resetBtn.addEventListener("click", resetCode);

    F.$$("[data-play-clear]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        resetConsole();
      });
    });

    area.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        run();
      } else if (e.key === "Tab") {
        e.preventDefault();
        const unit = LANGS[lang].indent;
        const start = area.selectionStart;
        const end = area.selectionEnd;
        area.value = area.value.slice(0, start) + unit + area.value.slice(end);
        area.selectionStart = area.selectionEnd = start + unit.length;
      }
    });

    window.addEventListener("message", function (e) {
      if (!frame || e.source !== frame.contentWindow) return;
      const data = e.data;
      if (!data || data.eigenplay !== 1 || data.run !== runId) return;
      if (data.level === "go") {
        budget();
        return;
      }
      if (data.level === "done") {
        clearTimers();
        if (lastState === "running") setState("finished");
        destroyFrame();
        return;
      }
      appendLine(data.level, Array.isArray(data.parts) ? data.parts : []);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
