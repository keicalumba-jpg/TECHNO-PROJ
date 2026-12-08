/* ============================================================
   EIGENPLAY - static server + accounts API + durable save queue
   Zero dependencies. Node 23.4+ (node:sqlite, ESM).
   Run: npm start   (PORT / HOST env vars optional)
   ============================================================ */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const env = (typeof process === "object" && process && process.env) ? process.env : {};
const DATA_DIR = path.join(ROOT, "data");
const DB_PATH = env.EIGENPLAY_DB ? path.resolve(env.EIGENPLAY_DB) : path.join(DATA_DIR, "eigenplay.db");
const SCHEMA_PATH = path.join(ROOT, "db", "schema.sql");

const DEFAULT_PORT = Number(env.PORT) || 8765;
const DEFAULT_HOST = env.HOST || "127.0.0.1";

// The admin identity lives only in the environment - never in the repo or DB schema.
const ADMIN_EMAIL = String(env.ADMIN_EMAIL || "").trim().toLowerCase();
const ADMIN_PASSWORD_HASH = String(env.ADMIN_PASSWORD_HASH || "").trim();
const ADMIN_NAME = String(env.ADMIN_NAME || "").trim().replace(/\s+/g, " ").slice(0, 60) || "Admin";
const ADMIN_ENABLED = Boolean(ADMIN_EMAIL) &&
  /^scrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/.test(ADMIN_PASSWORD_HASH);

const SESSION_COOKIE = "eigen_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const BODY_LIMIT = 256 * 1024;
const SCRIPT_LIMIT = 48 * 1024;

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

/* ------------------------------ database ------------------------------ */

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");
db.exec("PRAGMA busy_timeout = 3000;");
db.exec(fs.readFileSync(SCHEMA_PATH, "utf8"));

// Older databases predate the role column; add it in place.
const userColumns = db.prepare("PRAGMA table_info(users)").all().map(function (c) { return c.name; });
if (userColumns.indexOf("role") === -1) {
  db.exec("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");
}

// A crash mid-job leaves rows "running"; requeue them on boot.
db.prepare("UPDATE save_jobs SET status = 'pending', available_at = ? WHERE status = 'running'")
  .run(Date.now());

const q = {
  userByEmail: db.prepare("SELECT * FROM users WHERE email = ?"),
  userById: db.prepare("SELECT * FROM users WHERE id = ?"),
  insertUser: db.prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)"),
  insertSession: db.prepare("INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?)"),
  sessionByToken: db.prepare("SELECT s.id AS session_id, s.expires_at, u.id, u.name, u.email, u.role, u.created_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?"),
  deleteSession: db.prepare("DELETE FROM sessions WHERE id = ?"),
  deleteExpiredSessions: db.prepare("DELETE FROM sessions WHERE expires_at < ?"),
  deleteUserSessions: db.prepare("DELETE FROM sessions WHERE user_id = ?"),
  promoteAdmin: db.prepare("UPDATE users SET role = 'admin', password_hash = ? WHERE id = ?"),
  pendingJob: db.prepare("SELECT id FROM save_jobs WHERE user_id = ? AND kind = 'work.save' AND status = 'pending' ORDER BY id DESC LIMIT 1"),
  touchJob: db.prepare("UPDATE save_jobs SET payload_json = ?, created_at = ? WHERE id = ?"),
  insertJob: db.prepare("INSERT INTO save_jobs (user_id, kind, payload_json, status, attempts, max_attempts, available_at, created_at) VALUES (?, 'work.save', ?, 'pending', 0, 5, 0, ?)"),
  nextJob: db.prepare("SELECT * FROM save_jobs WHERE status = 'pending' AND available_at <= ? ORDER BY id LIMIT 1"),
  claimJob: db.prepare("UPDATE save_jobs SET status = 'running', attempts = attempts + 1, started_at = ? WHERE id = ? AND status = 'pending'"),
  doneJob: db.prepare("UPDATE save_jobs SET status = 'done', finished_at = ?, last_error = NULL WHERE id = ?"),
  retryJob: db.prepare("UPDATE save_jobs SET status = 'pending', available_at = ?, last_error = ? WHERE id = ?"),
  failJob: db.prepare("UPDATE save_jobs SET status = 'failed', finished_at = ?, last_error = ? WHERE id = ?"),
  upsertWork: db.prepare(`INSERT INTO works (user_id, revision, payload_json, updated_at)
      VALUES (?, 1, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        revision = works.revision + 1,
        payload_json = excluded.payload_json,
        updated_at = excluded.updated_at`),
  workByUser: db.prepare("SELECT revision, payload_json, updated_at FROM works WHERE user_id = ?"),
  queuedCount: db.prepare("SELECT COUNT(*) AS n FROM save_jobs WHERE user_id = ? AND status IN ('pending', 'running')"),
  countUsers: db.prepare("SELECT COUNT(*) AS n FROM users"),
  countSessions: db.prepare("SELECT COUNT(*) AS n FROM sessions WHERE expires_at > ?"),
  countWorks: db.prepare("SELECT COUNT(*) AS n FROM works"),
  jobCounts: db.prepare("SELECT status, COUNT(*) AS n FROM save_jobs GROUP BY status"),
  adminUsers: db.prepare(`SELECT u.id, u.name, u.email, u.role, u.created_at,
      w.revision, w.updated_at,
      (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > ?) AS live_sessions
      FROM users u LEFT JOIN works w ON w.user_id = u.id
      ORDER BY u.id DESC LIMIT 100`)
};

// Keep the stored role in step with the environment: only the configured
// address stays admin, and a rotated password invalidates its sessions.
if (ADMIN_ENABLED) {
  db.prepare("UPDATE users SET role = 'user' WHERE role = 'admin' AND email <> ?").run(ADMIN_EMAIL);
  const adminRow = q.userByEmail.get(ADMIN_EMAIL);
  if (adminRow && (adminRow.role !== "admin" || adminRow.password_hash !== ADMIN_PASSWORD_HASH)) {
    q.promoteAdmin.run(ADMIN_PASSWORD_HASH, adminRow.id);
    q.deleteUserSessions.run(adminRow.id);
  }
} else {
  db.prepare("UPDATE users SET role = 'user' WHERE role = 'admin'").run();
}

/* ------------------------------ helpers ------------------------------ */

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function sameText(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function scryptAsync(password, salt) {
  return new Promise(function (resolve, reject) {
    crypto.scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 64 * 1024 * 1024 }, function (err, key) {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scryptAsync(password, salt);
  return "scrypt$" + SCRYPT.N + "$" + SCRYPT.r + "$" + SCRYPT.p + "$" + salt.toString("base64") + "$" + key.toString("base64");
}

async function verifyPassword(password, stored) {
  const parts = String(stored || "").split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (!N || !r || !p) return false;
  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");
  const key = await new Promise(function (resolve, reject) {
    crypto.scrypt(password, salt, expected.length, { N: N, r: r, p: p, maxmem: 64 * 1024 * 1024 }, function (err, out) {
      if (err) reject(err);
      else resolve(out);
    });
  });
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  String(header).split(";").forEach(function (part) {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(value);
  });
  return out;
}

function sessionCookie(token, maxAgeSeconds) {
  return SESSION_COOKIE + "=" + token + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + maxAgeSeconds;
}

function isHttps(req) {
  return Boolean(req.socket && req.socket.encrypted) || req.headers["x-forwarded-proto"] === "https";
}

function cookieFor(req, token, maxAgeSeconds) {
  return sessionCookie(token, maxAgeSeconds) + (isHttps(req) ? "; Secure" : "");
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch (err) { return false; }
}

function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd) return fwd.split(",")[0].trim();
  return (req.socket && req.socket.remoteAddress) || "unknown";
}

function sendJson(res, status, body, extraHeaders) {
  const payload = JSON.stringify(body);
  res.writeHead(status, Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(payload)
  }, extraHeaders || {}));
  res.end(payload);
}

function readJson(req) {
  return new Promise(function (resolve, reject) {
    const declared = Number(req.headers["content-length"] || 0);
    if (declared > BODY_LIMIT) {
      req.resume();
      return reject({ status: 413, message: "That payload is too large." });
    }
    let size = 0;
    let overflow = false;
    const chunks = [];
    req.on("data", function (chunk) {
      if (overflow) return;
      size += chunk.length;
      if (size > BODY_LIMIT) {
        overflow = true;
        chunks.length = 0;
        req.resume();
        reject({ status: 413, message: "That payload is too large." });
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", function () {
      if (overflow) return;
      if (!chunks.length) return resolve({});
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return reject({ status: 400, message: "Expected a JSON object." });
        }
        resolve(parsed);
      } catch (err) {
        reject({ status: 400, message: "Could not read that request." });
      }
    });
    req.on("error", function () {
      reject({ status: 400, message: "Could not read that request." });
    });
  });
}

function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role || "user", createdAt: row.created_at };
}

function createSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString("base64url");
  const now = Date.now();
  q.deleteExpiredSessions.run(now);
  q.insertSession.run(crypto.randomUUID(), userId, sha256(token), now, now + SESSION_TTL_MS);
  res.setHeader("Set-Cookie", cookieFor(req, token, Math.floor(SESSION_TTL_MS / 1000)));
}

function currentSession(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const row = q.sessionByToken.get(sha256(token));
  if (!row) return null;
  if (Number(row.expires_at) < Date.now()) {
    q.deleteSession.run(row.session_id);
    res.setHeader("Set-Cookie", cookieFor(req, "", 0));
    return null;
  }
  return row;
}

/* ------------------------------ rate limit ------------------------------ */

const attempts = new Map();
const RATE_LIMIT = 12;
const RATE_WINDOW_MS = 10 * 60 * 1000;

function rateLimited(ip, scope) {
  const key = scope + ":" + ip;
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  if (attempts.size > 5000) {
    attempts.forEach(function (value, k) { if (value.resetAt <= now) attempts.delete(k); });
  }
  return entry.count > RATE_LIMIT;
}

/* ------------------------------ save queue ------------------------------ */

function enqueueSave(userId, payload) {
  const json = JSON.stringify(payload);
  const pending = q.pendingJob.get(userId);
  if (pending) {
    q.touchJob.run(json, Date.now(), pending.id);
    return Number(pending.id);
  }
  const info = q.insertJob.run(userId, json, Date.now());
  return Number(info.lastInsertRowid);
}

let queueTimer = null;
let queueBusy = false;

function processSaveQueueOnce() {
  if (queueBusy) return null;
  const job = q.nextJob.get(Date.now());
  if (!job) return null;
  queueBusy = true;
  try {
    q.claimJob.run(Date.now(), job.id);
    const payload = JSON.parse(job.payload_json);
    if (!payload || typeof payload !== "object" || !payload.state || typeof payload.state !== "object") {
      throw new Error("Payload is missing workspace state.");
    }
    q.upsertWork.run(job.user_id, JSON.stringify(payload), new Date().toISOString());
    q.doneJob.run(Date.now(), job.id);
    return { id: Number(job.id), userId: Number(job.user_id), status: "done" };
  } catch (err) {
    const attempt = Number(job.attempts) + 1;
    const message = String((err && err.message) || err).slice(0, 500);
    if (attempt >= Number(job.max_attempts)) {
      q.failJob.run(Date.now(), message, job.id);
      return { id: Number(job.id), userId: Number(job.user_id), status: "failed" };
    }
    const backoff = Math.min(60000, 1000 * attempt * attempt);
    q.retryJob.run(Date.now() + backoff, message, job.id);
    return { id: Number(job.id), userId: Number(job.user_id), status: "retry" };
  } finally {
    queueBusy = false;
  }
}

/* -------------------------------- API -------------------------------- */

async function handleApi(req, res, pathname) {
  const method = req.method || "GET";

  if (method !== "GET" && method !== "HEAD" && !originAllowed(req)) {
    return sendJson(res, 403, { error: "Request blocked: origin mismatch." });
  }

  if (pathname === "/api/health") {
    return sendJson(res, 200, { ok: true, db: path.basename(DB_PATH) });
  }

  if (pathname === "/api/auth/me" && method === "GET") {
    const session = currentSession(req, res);
    if (!session) return sendJson(res, 200, { authenticated: false });
    return sendJson(res, 200, { authenticated: true, user: publicUser(session) });
  }

  if (pathname === "/api/auth/signup" && method === "POST") {
    const ip = clientIp(req);
    if (rateLimited(ip, "signup")) return sendJson(res, 429, { error: "Too many attempts. Try again in a few minutes." });
    const body = await readJson(req);
    const name = String(body.name || "").trim().replace(/\s+/g, " ");
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (name.length < 2 || name.length > 60) return sendJson(res, 400, { error: "Use a name between 2 and 60 characters." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 190) return sendJson(res, 400, { error: "Enter a valid email address." });
    if (password.length < 8) return sendJson(res, 400, { error: "Passwords need at least 8 characters." });
    if (password.length > 200) return sendJson(res, 400, { error: "That password is too long." });
    if (ADMIN_ENABLED && sameText(email, ADMIN_EMAIL)) {
      return sendJson(res, 409, { error: "An account with that email already exists. Log in instead." });
    }
    if (q.userByEmail.get(email)) return sendJson(res, 409, { error: "An account with that email already exists. Log in instead." });

    const passwordHash = await hashPassword(password);
    let info;
    try {
      info = q.insertUser.run(name, email, passwordHash);
    } catch (err) {
      return sendJson(res, 409, { error: "An account with that email already exists. Log in instead." });
    }
    const user = q.userById.get(Number(info.lastInsertRowid));
    createSession(req, res, user.id);
    return sendJson(res, 201, { authenticated: true, user: publicUser(user) });
  }

  if (pathname === "/api/auth/login" && method === "POST") {
    const ip = clientIp(req);
    if (rateLimited(ip, "login")) return sendJson(res, 429, { error: "Too many attempts. Try again in a few minutes." });
    const body = await readJson(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const row = email ? q.userByEmail.get(email) : null;
    const ok = row ? await verifyPassword(password, row.password_hash) : false;
    if (!ok) return sendJson(res, 401, { error: "Email or password is incorrect." });
    attempts.delete("login:" + ip);
    createSession(req, res, row.id);
    return sendJson(res, 200, { authenticated: true, user: publicUser(row) });
  }

  if (pathname === "/api/auth/logout" && method === "POST") {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE];
    if (token) {
      const row = q.sessionByToken.get(sha256(token));
      if (row) q.deleteSession.run(row.session_id);
    }
    return sendJson(res, 200, { authenticated: false }, { "Set-Cookie": cookieFor(req, "", 0) });
  }

  if (pathname === "/api/auth/admin/login" && method === "POST") {
    // Hidden unless the operator configured ADMIN_EMAIL + ADMIN_PASSWORD_HASH.
    if (!ADMIN_ENABLED) return sendJson(res, 404, { error: "No such endpoint." });
    const ip = clientIp(req);
    if (rateLimited(ip, "admin")) return sendJson(res, 429, { error: "Too many attempts. Try again in a few minutes." });
    const body = await readJson(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "").slice(0, 200);
    const emailOk = sameText(email, ADMIN_EMAIL);
    const passwordOk = password ? await verifyPassword(password, ADMIN_PASSWORD_HASH) : false;
    if (!emailOk || !passwordOk) return sendJson(res, 401, { error: "Email or password is incorrect." });
    attempts.delete("admin:" + ip);

    let row = q.userByEmail.get(ADMIN_EMAIL);
    if (!row) {
      const info = q.insertUser.run(ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD_HASH);
      row = q.userById.get(Number(info.lastInsertRowid));
      q.promoteAdmin.run(ADMIN_PASSWORD_HASH, row.id);
    } else if (row.role !== "admin" || row.password_hash !== ADMIN_PASSWORD_HASH) {
      // Take over any existing row for this address so an earlier registration
      // cannot keep a working password on the admin account.
      q.promoteAdmin.run(ADMIN_PASSWORD_HASH, row.id);
      q.deleteUserSessions.run(row.id);
    }
    row = q.userById.get(row.id);
    createSession(req, res, row.id);
    return sendJson(res, 200, { authenticated: true, admin: true, user: publicUser(row) });
  }

  const session = currentSession(req, res);

  if (pathname === "/api/admin/overview" && method === "GET") {
    if (!session || session.role !== "admin") return sendJson(res, 403, { error: "Admins only." });
    const now = Date.now();
    const jobs = { pending: 0, running: 0, done: 0, failed: 0 };
    q.jobCounts.all().forEach(function (entry) {
      if (jobs[entry.status] !== undefined) jobs[entry.status] = Number(entry.n);
    });
    return sendJson(res, 200, {
      admin: { name: session.name, email: session.email },
      counts: {
        users: Number((q.countUsers.get() || {}).n || 0),
        sessions: Number((q.countSessions.get(now) || {}).n || 0),
        works: Number((q.countWorks.get() || {}).n || 0)
      },
      jobs: jobs,
      users: q.adminUsers.all(now).map(function (row) {
        return {
          id: Number(row.id),
          name: row.name,
          email: row.email,
          role: row.role || "user",
          createdAt: row.created_at,
          revision: row.revision === null || row.revision === undefined ? null : Number(row.revision),
          updatedAt: row.updated_at || null,
          liveSessions: Number(row.live_sessions || 0)
        };
      })
    });
  }

  if (pathname === "/api/work/save" && method === "POST") {
    if (!session) return sendJson(res, 401, { error: "Log in to sync your work." });
    const body = await readJson(req);
    if (!body.state || typeof body.state !== "object" || Array.isArray(body.state)) {
      return sendJson(res, 400, { error: "Missing workspace state." });
    }
    const script = typeof body.script === "string" ? body.script : "";
    if (script.length > SCRIPT_LIMIT) return sendJson(res, 413, { error: "That script is too large to sync." });
    const payload = {
      state: body.state,
      script: script,
      savedAt: new Date().toISOString()
    };
    if (Buffer.byteLength(JSON.stringify(payload)) > BODY_LIMIT) {
      return sendJson(res, 413, { error: "That workspace is too large to sync." });
    }
    const jobId = enqueueSave(Number(session.id), payload);
    return sendJson(res, 202, { queued: true, job: jobId });
  }

  if (pathname === "/api/work" && method === "GET") {
    if (!session) return sendJson(res, 200, { authenticated: false, work: null, queued: 0 });
    const row = q.workByUser.get(Number(session.id));
    const queued = Number((q.queuedCount.get(Number(session.id)) || {}).n || 0);
    let payload = null;
    if (row) {
      try { payload = JSON.parse(row.payload_json); } catch (err) { payload = null; }
    }
    return sendJson(res, 200, {
      authenticated: true,
      user: publicUser(session),
      work: row ? { revision: row.revision, payload: payload, updatedAt: row.updated_at } : null,
      queued: queued
    });
  }

  if (pathname.indexOf("/api/") === 0) {
    return sendJson(res, 404, { error: "No such endpoint." });
  }
  return false;
}

/* ------------------------------ static files ------------------------------ */

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon"
};

function resolveStatic(pathname) {
  if (pathname === "/" || pathname === "") return path.join(ROOT, "index.html");
  if (pathname === "/index.html") return path.join(ROOT, "index.html");
  if (pathname === "/lab.html") return path.join(ROOT, "lab.html");
  if (pathname.indexOf("/assets/") === 0) {
    const decoded = decodeURIComponent(pathname);
    if (decoded.indexOf("\0") !== -1) return null;
    const filePath = path.normalize(path.join(ROOT, decoded));
    const assetsRoot = path.join(ROOT, "assets") + path.sep;
    if (!filePath.startsWith(assetsRoot)) return null;
    return filePath;
  }
  return null;
}

function serveStatic(req, res, pathname) {
  let filePath;
  try { filePath = resolveStatic(pathname); } catch (err) { filePath = null; }
  if (!filePath) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Not found");
  }
  fs.readFile(filePath, function (err, data) {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not found");
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": type,
      "Content-Length": data.length,
      "Cache-Control": "no-cache"
    });
    if (req.method === "HEAD") res.end();
    else res.end(data);
  });
}

/* ------------------------------- server ------------------------------- */

function createHandler() {
  return function (req, res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");

    let pathname;
    try {
      pathname = new URL(req.url, "http://" + (req.headers.host || "localhost")).pathname;
    } catch (err) {
      return sendJson(res, 400, { error: "Bad request." });
    }

    const method = req.method || "GET";

    if (pathname.indexOf("/api/") === 0) {
      Promise.resolve(handleApi(req, res, pathname)).then(function (handled) {
        if (handled === false) sendJson(res, 404, { error: "No such endpoint." });
      }).catch(function (err) {
        if (res.headersSent) return;
        const status = (err && err.status) || 500;
        sendJson(res, status, { error: (err && err.message) || "Something went wrong." });
      });
      return;
    }

    if (method !== "GET" && method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", "Allow": "GET, HEAD" });
      return res.end("Method not allowed");
    }

    serveStatic(req, res, pathname);
  };
}

export function startServer(options) {
  const opts = options || {};
  const port = Number(opts.port || DEFAULT_PORT);
  const host = opts.host || DEFAULT_HOST;
  const server = http.createServer(createHandler());

  if (!queueTimer) {
    queueTimer = setInterval(processSaveQueueOnce, 400);
    if (typeof queueTimer.unref === "function") queueTimer.unref();
    processSaveQueueOnce();
  }

  return new Promise(function (resolve, reject) {
    server.once("error", reject);
    server.listen(port, host, function () {
      server.removeListener("error", reject);
      const address = server.address();
      console.log("Eigenplay running at http://" + host + ":" + address.port);
      console.log("Accounts + work sync database: " + DB_PATH);
      if (ADMIN_ENABLED) console.log("Admin login: enabled at /?admin=1");
      else if (ADMIN_EMAIL) console.warn("Admin login disabled: ADMIN_PASSWORD_HASH is missing or malformed.");
      else console.log("Admin login: disabled (ADMIN_EMAIL / ADMIN_PASSWORD_HASH not set).");
      resolve(server);
    });
  });
}

export function stopServer(server) {
  if (queueTimer) {
    clearInterval(queueTimer);
    queueTimer = null;
  }
  return new Promise(function (resolve) {
    if (!server) return resolve();
    server.close(function () { resolve(); });
  });
}

export { db, DB_PATH, processSaveQueueOnce, hashPassword, verifyPassword };

const isMain = (function () {
  try {
    if (typeof process === "undefined" || !process.argv || !process.argv[1]) return false;
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  } catch (err) {
    return false;
  }
})();

if (isMain) {
  const hashIdx = process.argv.indexOf("--hash-admin");
  if (hashIdx !== -1) {
    const password = process.argv[hashIdx + 1] || "";
    if (password.length < 12) {
      console.error('Usage: node server.js --hash-admin "at-least-12-characters"');
      process.exitCode = 1;
    } else {
      hashPassword(password).then(function (hash) {
        console.log(hash);
        console.log("");
        console.log("Put this in the environment (do not commit it):");
        console.log('  ADMIN_EMAIL="you@example.com"');
        console.log('  ADMIN_PASSWORD_HASH="' + hash + '"');
      }).catch(function (err) {
        console.error("Could not hash the password:", err.message);
        process.exitCode = 1;
      });
    }
  } else {
    startServer().catch(function (err) {
      console.error("Could not start Eigenplay:", err.message);
      process.exitCode = 1;
    });
    if (typeof process === "object" && process && typeof process.on === "function") {
      process.on("SIGINT", function () {
        stopServer().then(function () { process.exit(0); });
      });
      process.on("SIGTERM", function () {
        stopServer().then(function () { process.exit(0); });
      });
    }
  }
}
