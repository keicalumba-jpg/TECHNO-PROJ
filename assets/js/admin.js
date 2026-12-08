/* ============================================================
   EIGENPLAY, owner-only admin console
   Reached at ?admin=1 or #admin. Client is only the shell:
   credentials and the role check live in server.js.
   ============================================================ */

window.EigenAdmin = (function () {
  "use strict";

  const F = window.Foundry;

  let dialog = null;
  let els = null;
  let busy = false;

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

  function fmtDate(iso) {
    if (!iso) return "-";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  function build() {
    if (dialog) return;
    dialog = document.createElement("dialog");
    dialog.className = "modal admin-modal";
    dialog.id = "adminModal";
    dialog.setAttribute("aria-label", "Admin console");
    dialog.innerHTML = [
      '<div class="modal-inner">',
      '  <button class="modal-close" type="button" data-admin-close aria-label="Close">',
      '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
      "  </button>",
      '  <p class="modal-tag"><i></i> Admin / restricted</p>',
      '  <section data-admin-login>',
      '    <h2>Operator access.</h2>',
      '    <p class="auth-lede">This door only opens for the configured admin identity. Credentials are verified by the Node server, nothing is stored in this page.</p>',
      '    <form class="auth-form" data-admin-form>',
      '      <label class="auth-field"><span>Admin email</span><input name="email" type="email" autocomplete="username" required maxlength="190" placeholder="you@example.com"></label>',
      '      <label class="auth-field"><span>Password</span><input name="password" type="password" autocomplete="current-password" required maxlength="200" placeholder="Admin password"></label>',
      '      <button class="btn btn--gold btn--block auth-submit" type="submit">Unlock admin</button>',
      "    </form>",
      "  </section>",
      '  <section data-admin-panel hidden>',
      '    <p class="admin-kicker" data-admin-who></p>',
      "    <h2>Overview.</h2>",
      '    <div class="admin-stats" data-admin-stats></div>',
      '    <p class="admin-sub">Accounts · newest first · <span data-admin-total></span></p>',
      '    <div class="admin-table-wrap">',
      '      <table class="admin-table">',
      "        <thead><tr><th>Account</th><th>Role</th><th>Created</th><th>Revision</th><th>Live</th></tr></thead>",
      '        <tbody data-admin-rows></tbody>',
      "      </table>",
      "    </div>",
      '    <div class="auth-actions">',
      '      <button class="btn btn--ghost btn--block" type="button" data-admin-refresh>Refresh</button>',
      '      <button class="btn btn--ghost btn--block" type="button" data-admin-logout>Log out</button>',
      "    </div>",
      "  </section>",
      '  <p class="auth-status" data-admin-status role="status" aria-live="polite"></p>',
      '  <p class="modal-note">Read-only view of account and save-queue records. Admin access is granted only through server environment variables.</p>',
      "</div>"
    ].join("");
    document.body.appendChild(dialog);

    els = {
      login: dialog.querySelector("[data-admin-login]"),
      panel: dialog.querySelector("[data-admin-panel]"),
      form: dialog.querySelector("[data-admin-form]"),
      who: dialog.querySelector("[data-admin-who]"),
      stats: dialog.querySelector("[data-admin-stats]"),
      total: dialog.querySelector("[data-admin-total]"),
      rows: dialog.querySelector("[data-admin-rows]"),
      status: dialog.querySelector("[data-admin-status]")
    };

    dialog.querySelector("[data-admin-close]").addEventListener("click", close);
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog) close();
    });
    dialog.addEventListener("close", function () {
      document.body.classList.remove("modal-open");
    });
    els.form.addEventListener("submit", function (e) {
      e.preventDefault();
      submit();
    });
    dialog.querySelector("[data-admin-refresh]").addEventListener("click", function () {
      setStatus("Refreshing…");
      loadOverview();
    });
    dialog.querySelector("[data-admin-logout]").addEventListener("click", logout);
  }

  function setStatus(text, tone) {
    if (!els) return;
    els.status.textContent = text || "";
    els.status.className = "auth-status" + (tone ? " is-" + tone : "");
  }

  function showLogin() {
    els.login.hidden = false;
    els.panel.hidden = true;
  }

  function showPanel() {
    els.login.hidden = true;
    els.panel.hidden = false;
  }

  function open() {
    build();
    setStatus("");
    if (!dialog.open) {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    }
    document.body.classList.add("modal-open");
    api("/api/auth/me").then(function (res) {
      if (res.offline) {
        showLogin();
        setStatus("Sync server unreachable. Start it with “npm start”, then reload.", "error");
        return;
      }
      if (res.ok && res.data.authenticated && res.data.user && res.data.user.role === "admin") {
        showPanel();
        loadOverview();
      } else {
        showLogin();
        if (res.status === 404) {
          setStatus("Admin login needs the Node server. Run “npm start” with the admin env vars set.", "error");
        }
        setTimeout(function () {
          const input = els.form.querySelector('input[name="email"]');
          if (input) input.focus();
        }, 50);
      }
    });
  }

  function close() {
    if (!dialog || !dialog.open) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    document.body.classList.remove("modal-open");
  }

  function submit() {
    if (busy) return;
    const data = new FormData(els.form);
    busy = true;
    setStatus("Verifying…");
    api("/api/auth/admin/login", {
      method: "POST",
      body: {
        email: String(data.get("email") || ""),
        password: String(data.get("password") || "")
      }
    }).then(function (res) {
      busy = false;
      if (res.offline) {
        setStatus("Sync server unreachable. Start it with “npm start”, then reload.", "error");
        return;
      }
      if (res.status === 404) {
        setStatus("No admin endpoint on this server. Run it through the Node server with ADMIN_EMAIL and ADMIN_PASSWORD_HASH set.", "error");
        return;
      }
      if (!res.ok && res.status >= 500) {
        setStatus("The admin endpoint is unreachable. Start the site with “npm start”.", "error");
        return;
      }
      if (!res.ok) {
        setStatus(res.data.error || "Email or password is incorrect.", "error");
        return;
      }
      els.form.reset();
      showPanel();
      setStatus("");
      loadOverview();
      if (window.EigenAuth && typeof window.EigenAuth.refresh === "function") window.EigenAuth.refresh();
      if (F && typeof F.toast === "function") F.toast("Admin session active.", "success");
    });
  }

  function statCard(label, value, tone) {
    const card = document.createElement("div");
    card.className = "admin-stat" + (tone ? " is-" + tone : "");
    const n = document.createElement("strong");
    n.textContent = String(value);
    const l = document.createElement("span");
    l.textContent = label;
    card.appendChild(n);
    card.appendChild(l);
    return card;
  }

  function cell(text, cls) {
    const td = document.createElement("td");
    if (cls) td.className = cls;
    td.textContent = text;
    return td;
  }

  function renderOverview(data) {
    const counts = data.counts || {};
    const jobs = data.jobs || {};
    els.stats.textContent = "";
    els.stats.appendChild(statCard("Accounts", counts.users || 0));
    els.stats.appendChild(statCard("Live sessions", counts.sessions || 0));
    els.stats.appendChild(statCard("Saved works", counts.works || 0));
    els.stats.appendChild(statCard("Queued saves", (jobs.pending || 0) + (jobs.running || 0)));
    els.stats.appendChild(statCard("Failed saves", jobs.failed || 0, jobs.failed ? "bad" : ""));

    const users = Array.isArray(data.users) ? data.users : [];
    els.who.textContent = "Signed in as " + ((data.admin && data.admin.name) || "Admin");
    els.total.textContent = users.length >= 100 ? "latest 100 shown" : users.length + " total";
    els.rows.textContent = "";

    if (!users.length) {
      const tr = document.createElement("tr");
      const td = cell("No accounts yet.", "admin-empty");
      td.colSpan = 5;
      tr.appendChild(td);
      els.rows.appendChild(tr);
      return;
    }

    users.forEach(function (u) {
      const tr = document.createElement("tr");
      const account = document.createElement("td");
      account.className = "admin-account";
      const name = document.createElement("strong");
      name.textContent = u.name || "-";
      const mail = document.createElement("span");
      mail.textContent = u.email || "";
      account.appendChild(name);
      account.appendChild(mail);
      tr.appendChild(account);

      const role = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "admin-role" + (u.role === "admin" ? " is-admin" : "");
      badge.textContent = u.role || "user";
      role.appendChild(badge);
      tr.appendChild(role);

      tr.appendChild(cell(fmtDate(u.createdAt), "admin-muted"));
      tr.appendChild(cell(u.revision === null ? "-" : "rev " + u.revision, "admin-mono"));
      tr.appendChild(cell(String(u.liveSessions || 0), "admin-mono"));
      els.rows.appendChild(tr);
    });
  }

  function loadOverview() {
    return api("/api/admin/overview").then(function (res) {
      if (res.offline) {
        setStatus("Sync server unreachable.", "error");
        return;
      }
      if (res.status === 403) {
        showLogin();
        setStatus("Admin session expired. Sign in again.", "error");
        return;
      }
      if (!res.ok) {
        setStatus(res.data.error || "Could not load the overview.", "error");
        return;
      }
      renderOverview(res.data);
      setStatus("Loaded " + new Date().toLocaleTimeString() + ".", "ok");
    });
  }

  function logout() {
    api("/api/auth/logout", { method: "POST" }).then(function () {
      showLogin();
      setStatus("Logged out of the admin session.", "ok");
      if (window.EigenAuth && typeof window.EigenAuth.refresh === "function") window.EigenAuth.refresh();
    });
  }

  function requested() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("admin") === "1" || window.location.hash === "#admin";
    } catch (err) {
      return false;
    }
  }

  function init() {
    if (requested()) open();
  }

  window.addEventListener("hashchange", function () {
    if (requested() && !(dialog && dialog.open)) open();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  return { open: open, close: close };
})();
