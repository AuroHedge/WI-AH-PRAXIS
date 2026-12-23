import fs from "node:fs";
import http from "node:http";
import path from "node:path";

import { config } from "./config.js";
import { db, pruneExpired } from "./db.js";
import { hashPassword, verifyPassword } from "./crypto.js";
import {
  HttpError,
  assertCsrfHeader,
  assertSameOrigin,
  ipBucket,
  readJson,
  securityHeaders,
  sendEmpty,
  sendJson,
} from "./http.js";
import {
  clearSessionCookie,
  currentSession,
  issueSession,
  revokeAllSessions,
  revokeSession,
} from "./sessions.js";
import {
  claimRegistration,
  clearFailures,
  isThrottled,
  recordFailure,
  releaseRegistration,
  retryAfterFor,
} from "./throttle.js";
import {
  API_RATE_MAX,
  API_RATE_WINDOW_MS,
  AUTH_MAX_CONCURRENT_SCRYPT,
  AUTH_MAX_REQUESTS,
  AUTH_SCRYPT_QUEUE_MAX,
  AUTH_WINDOW_MS,
  VISIT_RATE_MAX,
  VISIT_RATE_WINDOW_MS,
  createFixedWindowLimiter,
  createScryptGate,
} from "./rateLimit.js";
import {
  normalizeUsername,
  usernameKey,
  validatePassword,
} from "./validate.js";
import { registerModuleRoutes } from "./modules.js";
import { registerPollRoutes } from "./pollRoutes.js";
import { buildMetrics } from "./metrics.js";
import { isNewVisit, normalizeVisitorKey } from "./visits.js";

/* ---------------------------------------------------------------- helpers */

/**
 * A real hash of a throwaway string, so a login for a nonexistent account
 * costs the same scrypt work as a wrong password (no user enumeration by
 * timing). Computed once at boot.
 */
const DUMMY_HASH = await hashPassword("praxis-timing-equaliser-0");

const authLimiter = createFixedWindowLimiter(AUTH_WINDOW_MS);
const visitLimiter = createFixedWindowLimiter(VISIT_RATE_WINDOW_MS);
const apiLimiter = createFixedWindowLimiter(API_RATE_WINDOW_MS);
const scryptGate = createScryptGate(
  AUTH_MAX_CONCURRENT_SCRYPT,
  AUTH_SCRYPT_QUEUE_MAX
);

/**
 * Run expensive password hashing through the bounded concurrency gate.
 *
 * A per-username limiter stops one account from being hammered, but an
 * attacker can rotate fresh usernames to force a hash on every attempt. This
 * rejects the overflow instead of accumulating unlimited 32 MiB scrypt jobs.
 */
async function limitedScrypt(task) {
  try {
    return await scryptGate.run(task);
  } catch (error) {
    if (error?.code === "scrypt-busy") {
      const busy = new HttpError(
        429,
        "Сервер занят. Попробуйте через несколько секунд.",
        "busy"
      );

      busy.retryAfter = 5;
      throw busy;
    }

    throw error;
  }
}

/**
 * Coarse in-process request limiter for auth endpoints. The failure throttle
 * below is the precise defence; this one stops a single account from burning
 * CPU on thousands of scrypt hashes. The key is the account (not the client
 * address): every caller behind the shared proxy would otherwise share one
 * bucket, letting one person lock out the whole classroom.
 */
function rateLimit(res, name, subject) {
  const retry = authLimiter.hit(`${name}:${subject}`, AUTH_MAX_REQUESTS);

  if (retry > 0) {
    res.setHeader("Retry-After", String(retry));
    throw new HttpError(429, "Слишком много запросов. Попробуйте позже.");
  }
}

/** Best-effort visit pings are still capped per address to bound writes. */
function rateLimitVisits(req, res) {
  const retry = visitLimiter.hit(ipBucket(req), VISIT_RATE_MAX);

  if (retry > 0) {
    res.setHeader("Retry-After", String(retry));
    throw new HttpError(429, "Слишком много запросов. Попробуйте позже.");
  }
}

/** Cap authenticated API traffic per account, not per shared proxy address. */
function rateLimitApi(session, res) {
  const retry = apiLimiter.hit(
    `api:${session.username.toLowerCase()}`,
    API_RATE_MAX
  );

  if (retry > 0) {
    res.setHeader("Retry-After", String(retry));
    throw new HttpError(429, "Слишком много запросов. Попробуйте позже.");
  }
}

setInterval(() => {
  authLimiter.prune();
  visitLimiter.prune();
  apiLimiter.prune();
}, AUTH_WINDOW_MS).unref();

function requireUser(req) {
  const session = currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  return session;
}

/**
 * Resolve the session for an authenticated route and charge one API request to
 * that account. Every authenticated read, write, module fetch and poll call
 * goes through this, so a single account cannot flood the process; the bucket
 * is keyed by account so the shared classroom proxy address is not punished.
 */
function requireRateLimitedUser(req, res) {
  const session = requireUser(req);

  rateLimitApi(session, res);

  return session;
}

function assertAuthRequest(req) {
  assertSameOrigin(req);
  assertCsrfHeader(req);
}

/* ---------------------------------------------------------------- routes */

const routes = [];
const route = (method, pattern, handler) => routes.push({ method, pattern, handler });

/* ---- auth ---- */

route("POST", /^\/api\/auth\/register$/, async (req, res) => {
  assertAuthRequest(req);

  const body = await readJson(req);
  const username = normalizeUsername(body.username);
  const password = validatePassword(body.password);
  const key = usernameKey(username);
  const buckets = [`user:${key}`];

  rateLimit(res, "register", key);

  if (isThrottled(...buckets)) {
    throw new HttpError(429, "Слишком много попыток. Попробуйте через 15 минут.");
  }

  const existing = db
    .prepare("SELECT id FROM users WHERE username_key = ?")
    .get(key);

  if (existing) {
    // Do not confirm whether a name is taken on a per-request basis beyond
    // the registration form, which necessarily has to say so.
    throw new HttpError(409, "Это имя уже занято");
  }

  // One account per client-address cooldown. Claimed before the async hash so
  // two concurrent registrations cannot both pass the check.
  const registrationBucket = `register:${ipBucket(req)}`;
  const registrationWait = claimRegistration(registrationBucket);

  if (registrationWait > 0) {
    res.setHeader("Retry-After", String(registrationWait));
    throw new HttpError(
      429,
      "С этого адреса аккаунты создаются слишком часто. Попробуйте позже."
    );
  }

  let passwordHash;

  try {
    passwordHash = await limitedScrypt(() => hashPassword(password));
  } catch (error) {
    releaseRegistration(registrationBucket);
    throw error;
  }

  let userId;

  try {
    const result = db
      .prepare(
        `INSERT INTO users (username, username_key, password_hash, created_at, last_login_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(username, key, passwordHash, Date.now(), Date.now());

    userId = Number(result.lastInsertRowid);
  } catch {
    releaseRegistration(registrationBucket);
    throw new HttpError(409, "Это имя уже занято");
  }

  clearFailures(...buckets);
  invalidateSiteStats();
  issueSession(req, res, userId);

  sendJson(res, 201, { user: { username, role: "student" } });
});

route("POST", /^\/api\/auth\/login$/, async (req, res) => {
  assertAuthRequest(req);

  const body = await readJson(req);

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!username || !password || username.length > 64 || password.length > 400) {
    throw new HttpError(400, "Неверное имя или пароль");
  }

  const key = usernameKey(username);
  const buckets = [`user:${key}`];

  rateLimit(res, "login", key);

  if (isThrottled(...buckets)) {
    const retry = retryAfterFor(buckets);

    res.setHeader("Retry-After", String(retry));
    throw new HttpError(
      429,
      "Слишком много неудачных попыток. Попробуйте через 15 минут."
    );
  }

  const user = db
    .prepare(
      "SELECT id, username, password_hash, role FROM users WHERE username_key = ?"
    )
    .get(key);

  // Always run one hash comparison so a missing account and a wrong password
  // take roughly the same time.
  const stored = user?.password_hash ?? DUMMY_HASH;
  const ok = await limitedScrypt(() => verifyPassword(password, stored));

  if (!user || !ok) {
    recordFailure(...buckets);

    throw new HttpError(401, "Неверное имя или пароль");
  }

  clearFailures(...buckets);

  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(
    Date.now(),
    user.id
  );

  issueSession(req, res, user.id);

  sendJson(res, 200, {
    user: {
      username: user.username,
      role: user.role === "admin" ? "admin" : "student",
    },
  });
});

route("POST", /^\/api\/auth\/logout$/, async (req, res) => {
  assertAuthRequest(req);

  const session = currentSession(req);

  if (session) revokeSession(session.tokenHash);

  clearSessionCookie(res);
  sendEmpty(res, 204);
});

route("GET", /^\/api\/auth\/me$/, async (req, res) => {
  const session = currentSession(req);

  if (!session) {
    sendJson(res, 401, { error: "Требуется вход", code: "unauthenticated" });
    return;
  }

  sendJson(res, 200, {
    user: { username: session.username, role: session.role },
  });
});

/**
 * Record an arrival.
 *
 * Anonymous on purpose: this is the only route besides login that answers
 * without a session, because the login screen — the traffic most worth
 * counting — has no session to offer. Writes are bounded both by the 30-minute
 * visitor dedupe and a per-address rate cap so an anonymous caller cannot
 * create unlimited visitor rows or work.
 *
 * `204` whether or not a row was written. The client fires this and forgets
 * it; a status code that distinguished "counted" from "deduped" would be a
 * timestamp oracle for anyone watching the network tab. Rate-limited requests
 * get `429` with `Retry-After`.
 */
route("POST", /^\/api\/visits$/, async (req, res) => {
  assertAuthRequest(req);
  rateLimitVisits(req, res);

  const body = await readJson(req);
  const visitorKey = normalizeVisitorKey(body.visitorKey);

  if (visitorKey) {
    const latest = db
      .prepare("SELECT MAX(at) AS at FROM visits WHERE visitor_key = ?")
      .get(visitorKey);

    if (isNewVisit(latest?.at ?? null)) {
      const session = currentSession(req);

      db.prepare(
        "INSERT INTO visits (at, visitor_key, user_id) VALUES (?, ?, ?)"
      ).run(Date.now(), visitorKey, session?.userId ?? null);
    }
  }

  sendEmpty(res, 204);
});

route("POST", /^\/api\/auth\/password$/, async (req, res) => {
  assertAuthRequest(req);

  const session = requireUser(req);

  rateLimit(res, "password", session.username.toLowerCase());

  const body = await readJson(req);
  const current = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const next = validatePassword(body.nextPassword);

  const buckets = [`user:${session.username.toLowerCase()}`];

  if (isThrottled(...buckets)) {
    throw new HttpError(429, "Слишком много попыток. Попробуйте через 15 минут.");
  }

  const user = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(session.userId);

  if (!user || !(await limitedScrypt(() => verifyPassword(current, user.password_hash)))) {
    recordFailure(...buckets);
    throw new HttpError(401, "Текущий пароль неверен");
  }

  const passwordHash = await limitedScrypt(() => hashPassword(next));

  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
    passwordHash,
    session.userId
  );

  // Changing the password signs every other device out.
  revokeAllSessions(session.userId, session.tokenHash);
  clearFailures(...buckets);

  sendEmpty(res, 204);
});

route("POST", /^\/api\/auth\/delete$/, async (req, res) => {
  assertAuthRequest(req);

  const session = requireUser(req);

  rateLimit(res, "delete", session.username.toLowerCase());

  const body = await readJson(req);
  const password = typeof body.password === "string" ? body.password : "";

  const user = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(session.userId);

  if (!user || !(await limitedScrypt(() => verifyPassword(password, user.password_hash)))) {
    throw new HttpError(401, "Пароль неверен");
  }

  // ON DELETE CASCADE removes sessions, progress and notes with the account.
  db.prepare("DELETE FROM users WHERE id = ?").run(session.userId);
  invalidateSiteStats();

  clearSessionCookie(res);
  sendEmpty(res, 204);
});

/* ---- public stats ---- */

/**
 * Public counters, memoised per process for a minute like the Vercel function.
 *
 * Unauthenticated polling of `/api/stats` would otherwise re-scan and re-parse
 * every progress row on each request, which is a cheap way to burn the single
 * self-hosted process. Mutating routes invalidate the cache so a student's
 * actual save (or a new/removed account) still shows up immediately.
 */
let statsCache = { at: 0, value: null };

function invalidateSiteStats() {
  statsCache = { at: 0, value: null };
}

/**
 * Aggregate counters for the login screen. Deliberately boring: how many
 * accounts exist and how many papers have been started. No usernames, no
 * per-user data.
 */
route("GET", /^\/api\/stats$/, async (_req, res) => {
  if (statsCache.value && Date.now() - statsCache.at < 60_000) {
    sendJson(res, 200, statsCache.value);
    return;
  }

  const users = db.prepare("SELECT COUNT(*) AS n FROM users").get();
  const rows = db.prepare("SELECT data FROM progress").all();

  // The saved snapshot carries per-section counters, not answers, so the sum
  // is the number of tasks people have actually worked through.
  let answers = 0;

  for (const row of rows) {
    try {
      const data = JSON.parse(row.data);

      if (Array.isArray(data?.sectionAnswered)) {
        for (const count of data.sectionAnswered) {
          if (typeof count === "number" && count > 0) answers += count;
        }
      }
    } catch {
      // Skip a corrupt row.
    }
  }

  statsCache = { at: Date.now(), value: { users: Number(users?.n ?? 0), answers } };

  sendJson(res, 200, statsCache.value);
});

/* ---- admin ---- */

/**
 * Every account with the progress its owner sees on their own dashboard.
 *
 * The role is enforced here, not in the UI: hiding a route is not access
 * control, and the session cookie is replayable from curl. Only counts,
 * timestamps and the ladder counters are returned — never answers, never a
 * password hash, never a session token.
 *
 * Two aggregate queries rather than one per account: SQLite makes the
 * per-account shape look harmless, but the same endpoint has to stay affordable
 * when the store is a network call.
 */
route("GET", /^\/api\/admin\/accounts$/, async (req, res) => {
  const session = requireRateLimitedUser(req, res);

  if (session.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  const users = db
    .prepare(
      `SELECT id, username, username_key, role, created_at, last_login_at
         FROM users
        ORDER BY username_key`
    )
    .all();

  const progress = db
    .prepare(
      `SELECT user_id, paper_id, data, updated_at FROM progress`
    )
    .all();

  const perUser = new Map();

  for (const row of progress) {
    const entry = perUser.get(row.user_id) ?? {
      answered: 0,
      papersStarted: 0,
      lastActiveAt: 0,
    };

    // Practice runs share this table but are keyed `practice-<paper>-<section>`,
    // and one mock plus four drilled sections is one started variant, not five.
    if (!String(row.paper_id).startsWith("practice-")) entry.papersStarted += 1;

    try {
      const data = JSON.parse(row.data);

      if (Array.isArray(data?.sectionAnswered)) {
        for (const count of data.sectionAnswered) {
          if (typeof count === "number" && count > 0) entry.answered += count;
        }
      }
    } catch {
      // A corrupt row still counts as a started paper, not as a crash.
    }

    if (row.updated_at > entry.lastActiveAt) entry.lastActiveAt = row.updated_at;

    perUser.set(row.user_id, entry);
  }

  const levels = new Map(
    db
      .prepare("SELECT user_id, data FROM notes WHERE slot = 'level'")
      .all()
      .map((row) => {
        try {
          return [row.user_id, JSON.parse(row.data)];
        } catch {
          return [row.user_id, null];
        }
      })
  );

  const accounts = users.map((user) => {
    const entry = perUser.get(user.id) ?? {
      answered: 0,
      papersStarted: 0,
      lastActiveAt: 0,
    };
    const level = levels.get(user.id);

    return {
      username: user.username,
      role: user.role === "admin" ? "admin" : "student",
      createdAt: user.created_at ?? 0,
      lastLoginAt: user.last_login_at ?? 0,
      answered: entry.answered,
      papersStarted: entry.papersStarted,
      lastActiveAt: entry.lastActiveAt,
      level: {
        answered: typeof level?.answered === "number" ? level.answered : 0,
        solved: Array.isArray(level?.solved) ? level.solved.length : 0,
        focusMinutes:
          typeof level?.focusMinutes === "number" ? level.focusMinutes : 0,
      },
    };
  });

  sendJson(res, 200, { accounts });
});

/**
 * The product dashboard behind `/admin`.
 *
 * The roster above answers "is anyone stuck?". This answers "is the product
 * being used at all, and where does it stop?": reach per material, the
 * open → check funnel, week-over-week return and the North Star. All of it is
 * computed by `server/metrics.js`, so the Vercel deployment reports the same
 * numbers from the same definitions.
 *
 * Only three lists are read — account keys, the progress slots and the attempt
 * notes — and nothing personal comes back out. No answers, no hashes, no
 * session tokens, no per-student rows.
 */
route("GET", /^\/api\/admin\/metrics$/, async (req, res) => {
  const session = requireRateLimitedUser(req, res);

  if (session.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  const keysById = new Map(
    db
      .prepare("SELECT id, username_key FROM users")
      .all()
      .map((row) => [row.id, row.username_key])
  );

  const accounts = [...keysById.values()];

  const opens = [];

  for (const row of db.prepare("SELECT user_id, paper_id FROM progress").all()) {
    const key = keysById.get(row.user_id);

    if (key) opens.push({ key, slot: row.paper_id });
  }

  const attempts = [];

  for (const row of db
    .prepare("SELECT user_id, data FROM notes WHERE slot = 'attempts'")
    .all()) {
    const key = keysById.get(row.user_id);

    if (!key) continue;

    try {
      const parsed = JSON.parse(row.data);

      attempts.push({
        key,
        attempts: Array.isArray(parsed?.attempts) ? parsed.attempts : [],
      });
    } catch {
      // A corrupt slot is a missing run, not a failed dashboard.
    }
  }

  const feedback = [];

  for (const row of db
    .prepare("SELECT user_id, data FROM notes WHERE slot = 'rec-feedback'")
    .all()) {
    const key = keysById.get(row.user_id);

    if (!key) continue;

    try {
      const parsed = JSON.parse(row.data);

      feedback.push({
        key,
        events: Array.isArray(parsed?.events) ? parsed.events : [],
      });
    } catch {
      // A corrupt log is a missing loop, not a failed dashboard.
    }
  }

  const visits = db
    .prepare("SELECT visitor_key, at FROM visits")
    .all()
    .map((row) => ({ visitorKey: row.visitor_key, at: row.at }));

  sendJson(
    res,
    200,
    buildMetrics({ accounts, opens, attempts, feedback, visits })
  );
});

/* ---- progress ---- */

const PAPER_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const MAX_PROGRESS_BYTES = 8 * 1024;

route("GET", /^\/api\/progress$/, async (req, res) => {
  const session = requireRateLimitedUser(req, res);

  const rows = db
    .prepare("SELECT paper_id, data, updated_at FROM progress WHERE user_id = ?")
    .all(session.userId);

  const progress = {};

  for (const row of rows) {
    try {
      progress[row.paper_id] = {
        data: JSON.parse(row.data),
        updatedAt: row.updated_at,
      };
    } catch {
      // Skip a corrupt row instead of failing the whole sync.
    }
  }

  sendJson(res, 200, { progress });
});

route("PUT", /^\/api\/progress\/([^/]+)$/, async (req, res, params) => {
  assertAuthRequest(req);

  const session = requireRateLimitedUser(req, res);
  const paperId = params[0];

  if (!PAPER_ID_RE.test(paperId)) {
    throw new HttpError(400, "Некорректный id работы");
  }

  const body = await readJson(req);

  if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
    throw new HttpError(400, "Ожидается объект прогресса");
  }

  const payload = JSON.stringify(body.data);

  if (Buffer.byteLength(payload) > MAX_PROGRESS_BYTES) {
    throw new HttpError(413, "Слишком большой объём прогресса");
  }

  db.prepare(
    `INSERT INTO progress (user_id, paper_id, data, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, paper_id) DO UPDATE SET
       data = excluded.data,
       updated_at = excluded.updated_at`
  ).run(session.userId, paperId, payload, Date.now());

  invalidateSiteStats();

  sendEmpty(res, 204);
});

route("DELETE", /^\/api\/progress\/([^/]+)$/, async (req, res, params) => {
  assertAuthRequest(req);

  const session = requireRateLimitedUser(req, res);

  db.prepare("DELETE FROM progress WHERE user_id = ? AND paper_id = ?").run(
    session.userId,
    params[0]
  );

  invalidateSiteStats();

  sendEmpty(res, 204);
});

/* ---- small key/value slot for the focus timer + checklist ---- */

route("GET", /^\/api\/notes\/([^/]+)$/, async (req, res, params) => {
  const session = requireRateLimitedUser(req, res);

  const row = db
    .prepare("SELECT data, updated_at FROM notes WHERE user_id = ? AND slot = ?")
    .get(session.userId, params[0]);

  if (!row) {
    sendJson(res, 200, { data: null, updatedAt: 0 });
    return;
  }

  sendJson(res, 200, {
    data: JSON.parse(row.data),
    updatedAt: row.updated_at,
  });
});

route("PUT", /^\/api\/notes\/([^/]+)$/, async (req, res, params) => {
  assertAuthRequest(req);

  const session = requireRateLimitedUser(req, res);
  const slot = params[0];

  if (!PAPER_ID_RE.test(slot)) throw new HttpError(400, "Некорректный слот");

  const body = await readJson(req);
  const payload = JSON.stringify(body.data ?? null);

  if (Buffer.byteLength(payload) > 32 * 1024) {
    throw new HttpError(413, "Слишком много данных");
  }

  db.prepare(
    `INSERT INTO notes (user_id, slot, data, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, slot) DO UPDATE SET
       data = excluded.data,
       updated_at = excluded.updated_at`
  ).run(session.userId, slot, payload, Date.now());

  sendEmpty(res, 204);
});

/* ---- module library (developer PDFs) ---- */

registerModuleRoutes(route, { requireRateLimitedUser, assertAuthRequest });

/* ---- authored polls ---- */

registerPollRoutes(route, { db, requireRateLimitedUser, assertAuthRequest });

/* ---- static SPA (production) ---- */

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  /* Vite emits the pdf.js worker as `.mjs`. Serving it as octet-stream makes the
     browser refuse to start it as a module worker, which silently drops pdf.js
     onto its fake-worker fallback and fails every document. */
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  /* The branded task papers. Without this they would be served as
     octet-stream: browsers would still save them, but a direct navigation
     would download instead of opening the reader. */
  ".pdf": "application/pdf",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

function serveStatic(req, res, pathname) {
  if (!config.isProd) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  const safe = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  let filePath = path.join(config.staticDir, safe);

  // `startsWith` alone would also accept a sibling like `dist-backup`, so
  // compare the resolved relative path instead.
  const relative = path.relative(config.staticDir, filePath);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    sendJson(res, 400, { error: "Bad path" });
    return;
  }

  if (pathname === "/" || !path.extname(filePath)) {
    filePath = path.join(config.staticDir, "index.html");
  }

  let stat;

  try {
    stat = fs.statSync(filePath);
  } catch {
    // An extension means the request named a concrete file (`/papers/x.pdf`).
    // Falling back to index.html there would answer a missing document with
    // HTML at a `.pdf` URL, so only extension-less paths get the SPA shell.
    if (path.extname(filePath)) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    filePath = path.join(config.staticDir, "index.html");

    try {
      stat = fs.statSync(filePath);
    } catch {
      sendJson(res, 404, { error: "Not found" });
      return;
    }
  }

  if (!stat.isFile()) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  const immutable = filePath.includes(`${path.sep}assets${path.sep}`);
  const etag = `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`;

  if (req.headers["if-none-match"] === etag) {
    sendEmpty(res, 304, { ETag: etag });
    return;
  }

  const headers = {
    "Content-Type": MIME[path.extname(filePath)] ?? "application/octet-stream",
    "Cache-Control": immutable
      ? "public, max-age=31536000, immutable"
      : "no-cache",
    ETag: etag,
    ...securityHeaders({
      "Content-Security-Policy": [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "media-src 'self' data:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; "),
    }),
  };

  /**
   * Range support, for audio.
   *
   * The SPA is small enough that a whole-file GET is the only thing a browser
   * asks for, but a listening track is minutes long and the player seeks
   * inside it. Without this, every seek re-downloads from byte zero — and a
   * 14-minute MP3 is not something a tester should fetch twice. Vercel's CDN
   * and Vite's dev server already honour `Range`; this keeps the Node host at
   * parity so a seek behaves the same wherever the app is deployed.
   */
  const range = req.headers.range;
  const match =
    typeof range === "string" ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;

  if (match) {
    const start = match[1] ? Number(match[1]) : 0;
    const end = match[2] ? Number(match[2]) : stat.size - 1;

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start > end ||
      end >= stat.size
    ) {
      res.writeHead(416, {
        ...headers,
        "Content-Range": `bytes */${stat.size}`,
        "Accept-Ranges": "bytes",
      });
      res.end();
      return;
    }

    res.writeHead(206, {
      ...headers,
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Content-Length": end - start + 1,
      "Accept-Ranges": "bytes",
    });

    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    ...headers,
    "Content-Length": stat.size,
    "Accept-Ranges": "bytes",
  });

  fs.createReadStream(filePath).pipe(res);
}

/* ---------------------------------------------------------------- server */

const server = http.createServer(async (req, res) => {
  let url;

  try {
    url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
  } catch {
    // A hostile Host header or request target must not crash the process.
    sendJson(res, 400, { error: "Некорректный адрес" });
    return;
  }

  let pathname;

  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    // Malformed escapes must not throw outside the router, or one bad request
    // would take the whole process down.
    sendJson(res, 400, { error: "Некорректный адрес" });
    return;
  }

  if (pathname.includes("\0")) {
    sendJson(res, 400, { error: "Некорректный адрес" });
    return;
  }

  if (req.method === "GET" && pathname === "/healthz") {
    sendJson(res, 200, { ok: true });
    return;
  }

  // Reject absurd request targets early rather than trying to route them.
  if (url.pathname.length > 2048) {
    sendJson(res, 414, { error: "URI too long" });
    return;
  }

  for (const entry of routes) {
    const match = entry.pattern.exec(pathname);

    if (entry.method !== req.method || !match) continue;

    try {
      await entry.handler(req, res, match.slice(1));
    } catch (error) {
      if (res.headersSent) {
        res.destroy();
        return;
      }

      if (error instanceof HttpError) {
        if (error.retryAfter) {
          res.setHeader("Retry-After", String(error.retryAfter));
        }

        sendJson(res, error.status, {
          error: error.message,
          ...(error.code ? { code: error.code } : {}),
        });
        return;
      }

      console.error(`[${req.method} ${pathname}]`, error);

      sendJson(res, 500, { error: "Внутренняя ошибка" });
    }

    return;
  }

  if (pathname.startsWith("/api/")) {
    sendJson(res, 404, { error: "Неизвестный метод API" });
    return;
  }

  serveStatic(req, res, pathname);
});

server.headersTimeout = 20_000;
server.requestTimeout = 30_000;
server.keepAliveTimeout = 10_000;

const pruner = setInterval(pruneExpired, 60 * 60 * 1000);
pruner.unref();

pruneExpired();

server.listen(config.port, config.host, () => {
  console.log(
    `Praxis API on http://${config.host}:${config.port} (${config.isProd ? "production" : "development"})`
  );
});

function shutdown() {
  server.close(() => {
    try {
      db.close();
    } catch {
      // Already closed.
    }

    process.exit(0);
  });

  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
