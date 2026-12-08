/* ============================================================
   EIGENPLAY, accounts UI, session state, work sync client
   Loads after core.js. Renders its own dialog on both pages.
   ============================================================ */

window.EigenAuth = (function () {
  "use strict";

  const F = window.Foundry;
  const STATE_KEY = "foundry.state.v1";
  const SYNC_DEBOUNCE = 1400;

  let user = null;
  let serverWork = null;
  let dialog = null;
  let els = null;
  let syncTimer = 0;
  let saving = false;
  let queuedAgain = false;

  function api(pathname, options) {
    const opts = options || {};
    const init = { method: opts.method || "GET", credentials: "same-origin", headers: {} };
    if (opts.body !== undefined) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(opts.body);
    }
    return fetch(pathname, init).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        return { ok: res.ok, status: res.status, data: data || {}, offline: false };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: {}, offline: true };
    });
  }

  function timeAgo(iso) {
    if (!iso) return "";
    const t = new Date(iso).getTime();
    if (!isFinite(t)) return "";
    const diff = Date.now() - t;
    if (diff < 45000) return "just now";
    if (diff < 3600000) return Math.round(diff / 60000) + " min ago";
    if (diff < 86400000) return Math.round(diff / 3600000) + " hr ago";
    const d = new Date(t);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function firstName(name) {
    return String(name || "").trim().split(/\s+/)[0] || "Account";
  }

  function buildModal() {
    if (dialog) return;
    dialog = document.createElement("dialog");
    dialog.className = "modal auth-modal";
    dialog.id = "authModal";
    dialog.setAttribute("aria-labelledby", "authTitle");
    dialog.innerHTML = [
      '<div class="modal-inner">',
      '  <button class="modal-close" type="button" data-auth-close aria-label="Close">',
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
      "  </button>",
      '  <p class="modal-tag"><i></i> Accounts / optional sync</p>',
      '  <h2 id="authTitle" data-auth-title>Keep your work.</h2>',
      '  <p class="auth-lede" data-auth-lede></p>',
      '  <div class="auth-tabs" role="tablist" aria-label="Account mode" data-auth-tabs>',
      '    <button class="auth-tab" type="button" role="tab" data-auth-tab="signup" aria-selected="true">Create account</button>',
      '    <button class="auth-tab" type="button" role="tab" data-auth-tab="login" aria-selected="false" tabindex="-1">Log in</button>',
      "  </div>",
      '  <section data-auth-panel="signup">',
      '    <form class="auth-form" data-auth-form="signup">',
      '      <label class="auth-field"><span>Name</span><input name="name" autocomplete="name" required minlength="2" maxlength="60" placeholder="Ada Lovelace"></label>',
      '      <label class="auth-field"><span>Email</span><input name="email" type="email" autocomplete="email" required maxlength="190" placeholder="you@university.edu"></label>',
      '      <label class="auth-field"><span>Password</span><input name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="200" placeholder="At least 8 characters"></label>',
      '      <button class="btn btn--gold btn--block auth-submit" type="submit">Create account</button>',
      "    </form>",
      "  </section>",
      '  <section data-auth-panel="login" hidden>',
      '    <form class="auth-form" data-auth-form="login">',
      '      <label class="auth-field"><span>Email</span><input name="email" type="email" autocomplete="email" required maxlength="190" placeholder="you@university.edu"></label>',
      '      <label class="auth-field"><span>Password</span><input name="password" type="password" autocomplete="current-password" required maxlength="200" placeholder="Your password"></label>',
      '      <button class="btn btn--gold btn--block auth-submit" type="submit">Log in</button>',
      "    </form>",
      "  </section>",
      '  <section data-auth-panel="account" hidden>',
      '    <div class="auth-account-head">',
      '      <span class="auth-avatar" data-auth-avatar aria-hidden="true">E</span>',
      '      <div><strong data-auth-name></strong><span data-auth-email></span></div>',
      "    </div>",
      '    <p class="auth-sync" data-auth-sync>Not synced yet.</p>',
      '    <div class="auth-meta"><span data-auth-rev></span><span data-auth-updated></span></div>',
      '    <div class="auth-actions">',
      '      <button class="btn btn--gold btn--block" type="button" data-auth-sync-now>Sync now</button>',
      '      <button class="btn btn--ghost btn--block" type="button" data-auth-load hidden>Load saved work</button>',
      '      <button class="btn btn--ghost btn--block" type="button" data-auth-logout>Log out</button>',
      "    </div>",
      "  </section>",
      '  <p class="auth-status" data-auth-status role="status" aria-live="polite"></p>',
      '  <p class="modal-note">Passwords are hashed with scrypt. Sessions use an HttpOnly cookie. No tracking.</p>',
      "</div>"
    ].join("");
    document.body.appendChild(dialog);

    els = {
      title: dialog.querySelector("[data-auth-title]"),
      lede: dialog.querySelector("[data-auth-lede]"),
      tabs: dialog.querySelector("[data-auth-tabs]"),
      panels: {
        signup: dialog.querySelector('[data-auth-panel="signup"]'),
        login: dialog.querySelector('[data-auth-panel="login"]'),
        account: dialog.querySelector('[data-auth-panel="account"]')
      },
      tabButtons: Array.prototype.slice.call(dialog.querySelectorAll("[data-auth-tab]")),
      forms: {
        signup: dialog.querySelector('[data-auth-form="signup"]'),
        login: dialog.querySelector('[data-auth-form="login"]')
      },
      avatar: dialog.querySelector("[data-auth-avatar]"),
      name: dialog.querySelector("[data-auth-name]"),
      email: dialog.querySelector("[data-auth-email]"),
      sync: dialog.querySelector("[data-auth-sync]"),
      rev: dialog.querySelector("[data-auth-rev]"),
      updated: dialog.querySelector("[data-auth-updated]"),
      load: dialog.querySelector("[data-auth-load]"),
      status: dialog.querySelector("[data-auth-status]")
    };

    dialog.querySelector("[data-auth-close]").addEventListener("click", close);
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) close();
    });
    dialog.addEventListener("close", function () {
      document.body.classList.remove("modal-open");
    });
    els.tabButtons.forEach(function (btn, i) {
      btn.addEventListener("click", function () { showMode(btn.getAttribute("data-auth-tab")); });
      btn.addEventListener("keydown", function (e) {
        let next = null;
        if (e.key === "ArrowRight") next = els.tabButtons[(i + 1) % els.tabButtons.length];
        else if (e.key === "ArrowLeft") next = els.tabButtons[(i - 1 + els.tabButtons.length) % els.tabButtons.length];
        if (next) {
          e.preventDefault();
          showMode(next.getAttribute("data-auth-tab"));
          next.focus();
        }
      });
    });

    els.forms.signup.addEventListener("submit", function (e) {
      e.preventDefault();
      submitSignup(els.forms.signup);
    });
    els.forms.login.addEventListener("submit", function (e) {
      e.preventDefault();
      submitLogin(els.forms.login);
    });

    dialog.querySelector("[data-auth-sync-now]").addEventListener("click", function () {
      setStatus("Queueing this browser's progress…", "ok");
      queueSave(0);
    });
    dialog.querySelector("[data-auth-load]").addEventListener("click", loadSavedWork);
    dialog.querySelector("[data-auth-logout]").addEventListener("click", logout);
  }

  function showMode(mode) {
    if (!els) return;
    const signedIn = Boolean(user);
    const active = signedIn ? "account" : (mode === "signup" ? "signup" : "login");
    els.tabs.hidden = signedIn;
    els.title.textContent = signedIn ? "You're synced." : "Keep your work.";
    els.lede.textContent = signedIn
      ? "XP, lessons, badges and the bench demo unlock save to this account when you edit."
      : "Accounts sync XP, lessons, badges and the bench state across devices. Passwords are salted and hashed; the local demo needs no account.";
    Object.keys(els.panels).forEach(function (key) {
      els.panels[key].hidden = key !== active;
    });
    els.tabButtons.forEach(function (btn) {
      const on = btn.getAttribute("data-auth-tab") === active;
      btn.setAttribute("aria-selected", String(on));
      btn.setAttribute("tabindex", on ? "0" : "-1");
    });
    if (signedIn) renderAccount();
  }

  function setStatus(text, tone) {
    if (!els) return;
    els.status.textContent = text || "";
    els.status.className = "auth-status" + (tone ? " is-" + tone : "");
  }

  function setSync(text, tone) {
    if (!els) return;
    els.sync.textContent = text;
    els.sync.className = "auth-sync" + (tone ? " is-" + tone : "");
  }

  function renderAccount() {
    if (!els || !user) return;
    els.avatar.textContent = String(user.name || "E").charAt(0).toUpperCase();
    els.name.textContent = user.name;
    els.email.textContent = user.email;
    if (serverWork) {
      els.rev.textContent = "Revision " + serverWork.revision;
      els.updated.textContent = "Saved " + timeAgo(serverWork.updatedAt);
      els.load.hidden = !serverWork.payload;
      els.load.textContent = "Load saved work (rev " + serverWork.revision + ")";
      if (!saving) setSync("Synced · rev " + serverWork.revision);
    } else {
      els.rev.textContent = "No saved revision yet";
      els.updated.textContent = "";
      els.load.hidden = true;
      if (!saving) setSync("Not synced yet.");
    }
  }

  function updateTriggers() {
    const signedIn = Boolean(user);
    document.querySelectorAll(".account-trigger").forEach(function (btn) {
      btn.textContent = signedIn ? firstName(user.name) : "Log in";
      btn.classList.toggle("is-signed", signedIn);
      btn.setAttribute("aria-label", signedIn ? "Account for " + user.name : "Log in or create an account");
    });
    document.querySelectorAll("[data-auth-hero-out]").forEach(function (el) {
      el.hidden = signedIn;
    });
    const heroIn = document.querySelector("[data-auth-hero-in]");
    if (heroIn) {
      heroIn.hidden = !signedIn;
      heroIn.textContent = signedIn ? "Signed in as " + firstName(user.name) + ". Open your account" : "";
    }
    const heroCopy = document.querySelector("[data-auth-hero-copy]");
    if (heroCopy) {
      heroCopy.textContent = signedIn
        ? "Your progress syncs to this account when you edit."
        : "to sync XP, lessons and badges across devices. Optional: the local demo stays free.";
    }
  }

  function setUser(next) {
    user = next || null;
    if (!user) {
      serverWork = null;
      if (els) {
        els.load.hidden = true;
        setSync("Not synced yet.");
      }
    }
    updateTriggers();
    if (user && els) renderAccount();
  }

  function open(mode) {
    buildModal();
    setStatus("");
    showMode(user ? "account" : (mode === "signup" ? "signup" : "login"));
    if (!dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    setTimeout(function () {
      const target = user
        ? dialog.querySelector("[data-auth-sync-now]")
        : dialog.querySelector('[data-auth-panel="' + (mode === "signup" ? "signup" : "login") + '"] input');
      if (target) target.focus();
    }, 50);
  }

  function close() {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    document.body.classList.remove("modal-open");
  }

  function busy(form, on) {
    const btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    if (on) {
      btn.dataset.label = btn.textContent;
      btn.textContent = "Working…";
      btn.disabled = true;
    } else {
      if (btn.dataset.label) btn.textContent = btn.dataset.label;
      btn.disabled = false;
    }
  }

  function offlineMessage() {
    return "Sync server unreachable. Run “npm start” in the project folder, then reload this page.";
  }

  function submitSignup(form) {
    const data = new FormData(form);
    busy(form, true);
    setStatus("Creating account…");
    api("/api/auth/signup", {
      method: "POST",
      body: {
        name: String(data.get("name") || ""),
        email: String(data.get("email") || ""),
        password: String(data.get("password") || "")
      }
    }).then(function (res) {
      busy(form, false);
      if (res.offline || res.status === 404) {
        setStatus(offlineMessage(), "error");
        return;
      }
      if (!res.ok) {
        setStatus(res.data.error || "Could not create that account.", "error");
        return;
      }
      form.reset();
      signedIn(res.data.user, true);
      F.toast("Account created. Sync is on.", "success");
    });
  }

  function submitLogin(form) {
    const data = new FormData(form);
    busy(form, true);
    setStatus("Checking credentials…");
    api("/api/auth/login", {
      method: "POST",
      body: {
        email: String(data.get("email") || ""),
        password: String(data.get("password") || "")
      }
    }).then(function (res) {
      busy(form, false);
      if (res.offline || res.status === 404) {
        setStatus(offlineMessage(), "error");
        return;
      }
      if (!res.ok) {
        setStatus(res.data.error || "Email or password is incorrect.", "error");
        return;
      }
      form.reset();
      signedIn(res.data.user, false);
      F.toast("Logged in. " + firstName(res.data.user.name) + ".", "success");
    });
  }

  function signedIn(nextUser, isNew) {
    setUser(nextUser);
    showMode("account");
    setSync("Checking saved work…");
    api("/api/work").then(function (res) {
      if (res.ok && res.data.authenticated) {
        serverWork = res.data.work || null;
        renderAccount();
        if (serverWork && serverWork.revision > 0) {
          setStatus(
            "This account has saved work from " + timeAgo(serverWork.updatedAt) +
            ". “Load saved work” replaces this browser's progress; “Sync now” keeps it.",
            "ok"
          );
        } else {
          setStatus(isNew ? "Account ready. This browser's progress will sync." : "No saved work yet. Syncing this browser now.", "ok");
          queueSave(400);
        }
      } else {
        setSync("Could not check saved work.");
      }
    });
  }

  function loadSavedWork() {
    if (!serverWork || !serverWork.payload) return;
    if (!window.confirm("Replace this browser's progress with saved revision " + serverWork.revision + "? The page will reload.")) return;
    try {
      const payload = serverWork.payload;
      localStorage.setItem(STATE_KEY, JSON.stringify(payload.state || {}));
    } catch (err) {
      setStatus("Could not write to local storage in this browser.", "error");
      return;
    }
    window.location.reload();
  }

  function logout() {
    api("/api/auth/logout", { method: "POST" }).then(function () {
      setUser(null);
      showMode("login");
      setStatus("Logged out. Local progress stays in this browser.", "ok");
      F.toast("Logged out.", "");
    });
  }

  function queueSave(delay) {
    if (!user) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(flushSave, typeof delay === "number" ? delay : SYNC_DEBOUNCE);
  }

  function flushSave() {
    if (!user) return;
    if (saving) { queuedAgain = true; return; }
    syncTimer = 0;
    saving = true;
    if (els) setSync("Saving…");
    api("/api/work/save", {
      method: "POST",
      body: { state: F.state() }
    }).then(function (res) {
      saving = false;
      if (res.ok) {
        if (els) setSync("Queued · applying save");
        setTimeout(refreshWork, 1100);
      } else if (res.offline || res.status === 404) {
        if (els) setSync("Sync server offline. Work stays local");
      } else if (res.status === 401) {
        setUser(null);
        if (els) setStatus("Session expired. Log in again.", "error");
      } else if (els) {
        setSync(res.data.error || "Save failed. Try Sync now.");
      }
      if (queuedAgain) {
        queuedAgain = false;
        queueSave(1500);
      }
    });
  }

  function refreshWork(manual) {
    if (!user) return Promise.resolve();
    return api("/api/work").then(function (res) {
      if (res.ok && res.data.authenticated) {
        if (res.data.user) user = res.data.user;
        serverWork = res.data.work || null;
        updateTriggers();
        renderAccount();
        if (manual && els) setStatus(serverWork ? "Synced revision " + serverWork.revision + "." : "Nothing saved yet.", "ok");
      } else if (res.ok && !res.data.authenticated) {
        setUser(null);
      }
    });
  }

  function bootstrap() {
    buildModal();
    api("/api/auth/me").then(function (res) {
      if (res.ok && res.data.authenticated) {
        setUser(res.data.user);
        refreshWork(false);
      } else {
        setUser(null);
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get("signin") === "1" || window.location.hash === "#signin") {
        open(params.get("mode") === "signup" ? "signup" : "login");
      }
    });
  }

  document.addEventListener("click", function (e) {
    const trigger = e.target.closest("[data-auth-open]");
    if (!trigger) return;
    e.preventDefault();
    open(trigger.getAttribute("data-auth-mode") || (user ? "account" : "login"));
  });

  document.addEventListener("foundry:change", function () {
    queueSave();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
  } else {
    bootstrap();
  }

  return {
    queueSave: queueSave,
    refresh: refreshWork,
    open: open,
    user: function () { return user; }
  };
})();
