/**
 * The Praxis API, running as a Vercel Function.
 *
 * `server/` is the reference implementation: one long-lived Node process with a
 * SQLite file on a volume. That shape cannot run here — a Function's filesystem
 * is read-only apart from `/tmp`, which is per-instance and thrown away — so
 * this module keeps the same HTTP contract and swaps the two things that need
 * a disk:
 *
 *   - **accounts** come from `accounts.seed.json`, a build-time export of the
 *     SQLite user table (`scripts/export-accounts.mjs`). Only scrypt hashes,
 *     never plaintext. Registration, password changes and deletion write an
 *     override record into the key/value store, so they persist too.
 *   - **sessions, progress and notes** live in the key/value store
 *     (`server/vercel/kv.js`) instead of SQLite. That is what makes progress
 *     follow a tester between devices rather than staying in one browser.
 *
 * Everything security-relevant is imported from `server/` rather than
 * reimplemented: scrypt parameters, the password/username rules, the cookie
 * serializer, and the CSRF checks all stay in one place. A divergence between
 * the two deployments would be a bug in the product, not a quirk of the host.
 *
 * `PRAXIS_API_ORIGIN` still wins when it is set: a project that points at a
 * real API host keeps full SQLite behaviour (see `api/[...path].js`).
 */
import fs from "node:fs";

import { config } from "../config.js";
import { hashPassword, hashToken, newSessionToken, verifyPassword } from "../crypto.js";
import {
  HttpError,
  assertCsrfHeader,
  assertSameOrigin,
  clientIp,
  parseCookies,
  serializeCookie,
} from "../http.js";
import {
  AUTH_MAX_REQUESTS,
  AUTH_WINDOW_MS,
  REGISTRATION_COOLDOWN_MS,
  THROTTLE_MAX_FAILURES,
  THROTTLE_WINDOW_MS,
  VISIT_RATE_MAX,
  VISIT_RATE_WINDOW_MS,
  createFixedWindowLimiter,
} from "../rateLimit.js";
import { normalizeUsername, usernameKey, validatePassword } from "../validate.js";
import { buildMetrics } from "../metrics.js";
import { isNewVisit, normalizeVisitorKey } from "../visits.js";
import {
  PollError,
  POLL_ID_RE,
  normalizeAnswers,
  normalizePoll,
  pollReaches,
} from "../polls.js";
import { buildPollResults } from "../pollResults.js";
import { createStore, resolveDatabaseUrl } from "./kv.js";

/**
 * The seed is read from disk rather than imported as JSON: Vercel traces
 * `readFileSync(new URL(...))` as a file dependency of the function, whereas an
 * import attribute is a looser promise to the bundler. Same bytes either way.
 *
 * Read lazily, and never at module scope. A throw here happens while the module
 * is being evaluated — before the exported handler exists — so Vercel can only
 * answer with a platform error body, which reaches the browser as
 * "[object Object]". Deferring it to first use turns a missing file into a 500
 * that names the file, which is a bug report instead of a mystery.
 */
let seedRows = null;

function loadSeed() {
  if (seedRows) return seedRows;

  try {
    seedRows = JSON.parse(
      fs.readFileSync(new URL("./accounts.seed.json", import.meta.url), "utf8")
    );
  } catch (error) {
    throw new HttpError(
      500,
      "Сервер не видит accounts.seed.json — файл не попал в сборку функции.",
      "seed-missing"
    );
  }

  if (!Array.isArray(seedRows) || seedRows.length === 0) {
    throw new HttpError(500, "accounts.seed.json пуст.", "seed-empty");
  }

  return seedRows;
}

/* ---------------------------------------------------------------- limits */

const MAX_PROGRESS_BYTES = 8 * 1024;
const MAX_NOTE_BYTES = 32 * 1024;

/**
 * A real hash of a throwaway string, so a login for a nonexistent account costs
 * the same scrypt work as a wrong password. Minted once per warm instance.
 */
let dummyHashPromise = null;

function dummyHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPassword("praxis-timing-equaliser-0");
  }

  return dummyHashPromise;
}

const PAPER_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

/* --------------------------------------------------------------- storage */

let store = null;

/** One store per instance; the SDK client is cheap to reuse. */
function kv() {
  if (!store) store = createStore();

  return store;
}

/**
 * Seed accounts, keyed by the case-insensitive name. Built on first lookup
 * rather than at module load, so the seed file is only required to exist when
 * something actually needs it.
 */
let seed = null;

function seedMap() {
  if (seed) return seed;

  seed = new Map(
    loadSeed().map((row) => [
      row.usernameKey,
      {
        username: row.username,
        usernameKey: row.usernameKey,
        passwordHash: row.passwordHash,
        role: row.role,
        createdAt: row.createdAt,
      },
    ])
  );

  return seed;
}

const userKey = (key) => `users/${key}`;

/**
 * Account lookup: an override in the store wins for the *credential*, the seed
 * wins for the *roster*.
 *
 * The split matters, and getting it wrong locked an admin out of the deployed
 * site. An override row exists because something per-account happened — a
 * registration, a password change, a deletion. It is written by spreading the
 * account that was current at the time, which means it also freezes `role` as
 * that moment saw it.
 *
 * So a `users/<key>` row written while `e_arakelyan` was still a student kept
 * saying `role: "student"` forever, and shadowed the seed after the seed
 * promoted her. The password was right, the role was stale, and the only
 * symptom was a 403 on every admin route — with nothing on the row looking
 * wrong.
 *
 * The rule that fixes it: a seeded account's identity, role and creation date
 * are roster facts owned by `accounts.seed.json`; only `passwordHash` and
 * `deleted` belong to the override. That makes a promotion or a demotion in the
 * seed take effect on the next request without anyone editing the database, and
 * it keeps the reason overrides exist — rotating a password, deleting an
 * account — working unchanged.
 *
 * A registered account is not in the seed, so its override is the whole
 * account, role included (always `student`).
 */
async function findUser(key) {
  const override = await kv().get(userKey(key));

  if (override?.deleted) return null;

  const seeded = seedMap().get(key);

  if (!seeded) return override;

  if (!override) return seeded;

  return {
    ...seeded,
    passwordHash: override.passwordHash ?? seeded.passwordHash,
  };
}

/* --------------------------------------------------------------- bodies */

/**
 * Vercel's Node runtime may hand over an already-parsed `req.body`; a bare Node
 * server does not. Reading the stream of a consumed request returns nothing, so
 * the parsed value has to win when it exists.
 */
async function readJson(req) {
  const type = String(req.headers["content-type"] ?? "");

  if (!type.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "Ожидается application/json");
  }

  let raw;

  if (req.body !== undefined && req.body !== null) {
    raw = Buffer.isBuffer(req.body)
      ? req.body.toString("utf8")
      : typeof req.body === "string"
        ? req.body
        : JSON.stringify(req.body);
  } else {
    const chunks = [];
    let size = 0;

    for await (const chunk of req) {
      size += chunk.length;

      if (size > config.maxBodyBytes) {
        throw new HttpError(413, "Слишком большой запрос");
      }

      chunks.push(chunk);
    }

    raw = Buffer.concat(chunks).toString("utf8");
  }

  if (!raw) return {};

  let parsed;

  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Некорректный JSON");
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new HttpError(400, "Ожидается JSON-объект");
  }

  return parsed;
}

function byteLength(value) {
  return Buffer.byteLength(JSON.stringify(value));
}

/* -------------------------------------------------------------- sessions */

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    sameSite: "Strict",
    secure: config.secureCookies,
    path: "/",
    maxAge,
  };
}

async function issueSession(req, res, account) {
  const token = newSessionToken();
  const tokenHash = hashToken(token);
  const now = Date.now();

  await kv().put(`sessions/${tokenHash}`, {
    usernameKey: account.usernameKey,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: now + config.sessionIdleMs,
    absoluteExpiresAt: now + config.sessionAbsoluteMs,
  });

  res.setHeader(
    "Set-Cookie",
    serializeCookie(
      config.sessionCookie,
      token,
      cookieOptions(Math.floor(config.sessionIdleMs / 1000))
    )
  );
}

async function currentSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[config.sessionCookie];

  if (!token || token.length < 20) return null;

  const tokenHash = hashToken(token);
  const row = await kv().get(`sessions/${tokenHash}`);

  if (!row) return null;

  const now = Date.now();

  if (row.expiresAt < now || row.absoluteExpiresAt < now) {
    await kv().remove(`sessions/${tokenHash}`);

    return null;
  }

  // Rolling idle expiry, refreshed at most once a day so a busy session does
  // not turn every page load into a write.
  if (now - row.lastSeenAt > 24 * 60 * 60 * 1000) {
    row.lastSeenAt = now;
    row.expiresAt = Math.min(now + config.sessionIdleMs, row.absoluteExpiresAt);

    await kv().put(`sessions/${tokenHash}`, row);
  }

  const account = await findUser(row.usernameKey);

  if (!account) return null;

  return { tokenHash, account };
}

function clearSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    serializeCookie(config.sessionCookie, "", {
      ...cookieOptions(0),
      expires: new Date(0),
    })
  );
}

async function revokeAllSessions(usernameKeyValue, except = null) {
  const keys = await kv().keys("sessions/");

  await Promise.all(
    keys.map(async (key) => {
      if (key === except) return;

      const row = await kv().get(key);

      if (row?.usernameKey === usernameKeyValue) await kv().remove(key);
    })
  );
}

/* ------------------------------------------------------------- throttling */

function throttleKey(bucket) {
  return `throttle/${bucket}`;
}

async function failuresFor(bucket) {
  const row = await kv().get(throttleKey(bucket));

  if (!row) return 0;

  if (row.lastAt < Date.now() - THROTTLE_WINDOW_MS) return 0;

  return row.failures;
}

async function isThrottled(buckets) {
  for (const bucket of buckets) {
    if ((await failuresFor(bucket)) >= THROTTLE_MAX_FAILURES) return true;
  }

  return false;
}

async function recordFailure(buckets) {
  const now = Date.now();

  await Promise.all(
    buckets.map(async (bucket) => {
      const row = await kv().get(throttleKey(bucket));

      const stale = !row || row.lastAt < now - THROTTLE_WINDOW_MS;

      await kv().put(throttleKey(bucket), {
        failures: stale ? 1 : row.failures + 1,
        firstAt: stale ? now : row.firstAt,
        lastAt: now,
      });
    })
  );
}

async function clearFailures(buckets) {
  await Promise.all(
    buckets.map((bucket) => kv().remove(throttleKey(bucket)))
  );
}

async function retryAfterFor(buckets) {
  let longest = 0;

  for (const bucket of buckets) {
    const row = await kv().get(throttleKey(bucket));

    if (!row) continue;

    const wait = Math.max(
      1,
      Math.ceil((row.lastAt + THROTTLE_WINDOW_MS - Date.now()) / 1000)
    );

    longest = Math.max(longest, wait);
  }

  return longest;
}

/**
 * Registration cooldown, stored in KV so it is shared between Function
 * instances. The in-memory pending set closes the read-then-write race within
 * one instance, where two concurrent registrations from the same address would
 * otherwise both pass the initial check while hashing.
 */
const pendingRegistrations = new Set();

function registrationKey(bucket) {
  return `registration/${bucket}`;
}

async function registrationRetryAfter(bucket) {
  const row = await kv().get(registrationKey(bucket));

  if (!row || typeof row.at !== "number") return 0;

  const wait = row.at + REGISTRATION_COOLDOWN_MS - Date.now();

  return wait > 0 ? Math.max(1, Math.ceil(wait / 1000)) : 0;
}

async function claimRegistration(bucket) {
  if (pendingRegistrations.has(bucket)) return 1;

  // Mark the claim before the first await so a concurrent request on this
  // instance sees it; the in-memory set only closes the same-instance race.
  pendingRegistrations.add(bucket);

  try {
    const retry = await registrationRetryAfter(bucket);

    if (retry > 0) {
      pendingRegistrations.delete(bucket);
      return retry;
    }

    await kv().put(registrationKey(bucket), { at: Date.now() });
  } catch (error) {
    pendingRegistrations.delete(bucket);
    throw error;
  }

  return 0;
}

async function releaseRegistration(bucket) {
  pendingRegistrations.delete(bucket);

  try {
    await kv().remove(registrationKey(bucket));
  } catch {
    // The cooldown is advisory; a failed cleanup must not mask the route error.
  }
}

/**
 * Coarse in-process request limiter. Serverless instances come and go, so this
 * is only a cheap guard against a single hot instance; the KV-backed failure
 * throttle above is the real defence. Keyed by account identity, not client
 * address, so one caller behind a shared proxy cannot lock out everyone else.
 */
const authLimiter = createFixedWindowLimiter(AUTH_WINDOW_MS);
const visitLimiter = createFixedWindowLimiter(VISIT_RATE_WINDOW_MS);

function rateLimit(res, name, subject) {
  const retry = authLimiter.hit(`${name}:${subject}`, AUTH_MAX_REQUESTS);

  if (retry > 0) {
    res.setHeader("Retry-After", String(retry));
    throw new HttpError(429, "Слишком много запросов. Попробуйте позже.");
  }
}

function rateLimitVisits(req, res) {
  const retry = visitLimiter.hit(ipBucket(req), VISIT_RATE_MAX);

  if (retry > 0) {
    res.setHeader("Retry-After", String(retry));
    throw new HttpError(429, "Слишком много запросов. Попробуйте позже.");
  }
}

const ipBucket = (req) => `ip:${hashToken(clientIp(req)).slice(0, 24)}`;

/* ---------------------------------------------------------------- stats */

/**
 * Public counters, memoised per instance for a minute.
 *
 * Listing every progress key on each login-page load would burn an advanced
 * operation per visitor; the numbers do not need to be fresher than a minute.
 */
let statsCache = { at: 0, value: null };

async function siteStats() {
  if (statsCache.value && Date.now() - statsCache.at < 60_000) {
    return statsCache.value;
  }

  const overrides = await kv().keys("users/");
  const registered = new Set(
    overrides.map((key) => key.slice("users/".length))
  );

  const known = seedMap();

  let users = known.size;

  for (const key of registered) {
    if (known.has(key)) {
      const row = await kv().get(userKey(key));
      if (row?.deleted) users -= 1;
      continue;
    }

    const row = await kv().get(userKey(key));
    if (row && !row.deleted) users += 1;
  }

  const progressKeys = await kv().keys("progress/");
  let answers = 0;

  for (const key of progressKeys) {
    const row = await kv().get(key);

    if (!row?.data) continue;

    if (Array.isArray(row.data.sectionAnswered)) {
      for (const count of row.data.sectionAnswered) {
        if (typeof count === "number" && count > 0) answers += count;
      }
    }
  }

  statsCache = { at: Date.now(), value: { users, answers } };

  return statsCache.value;
}

/* ---------------------------------------------------------------- routes */

/**
 * Minimal router. Same paths and payloads as `server/index.js`; the client has
 * one `api.ts`, so the two implementations must not drift.
 */
const routes = [];

const route = (method, pattern, handler) =>
  routes.push({ method, pattern, handler });

/* ---- auth ---- */

route("POST", /^\/api\/auth\/register$/, async (req, res) => {
  assertCsrfHeader(req);

  const body = await readJson(req);
  const username = normalizeUsername(body.username);
  const password = validatePassword(body.password);
  const key = usernameKey(username);
  const buckets = [`user:${key}`];

  rateLimit(res, "register", key);

  if (await isThrottled(buckets)) {
    throw new HttpError(429, "Слишком много попыток. Попробуйте через 15 минут.");
  }

  if (await findUser(key)) {
    throw new HttpError(409, "Это имя уже занято");
  }

  const registrationBucket = ipBucket(req);
  const registrationWait = await claimRegistration(registrationBucket);

  if (registrationWait > 0) {
    res.setHeader("Retry-After", String(registrationWait));
    throw new HttpError(
      429,
      "С этого адреса аккаунты создаются слишком часто. Попробуйте позже."
    );
  }

  let account;

  try {
    account = {
      username,
      usernameKey: key,
      passwordHash: await hashPassword(password),
      role: "student",
      createdAt: Date.now(),
    };

    await kv().put(userKey(key), account);
  } catch (error) {
    await releaseRegistration(registrationBucket);
    throw error;
  }

  pendingRegistrations.delete(registrationBucket);
  await clearFailures(buckets);
  await issueSession(req, res, account);

  res.statusCode = 201;
  return { user: { username, role: "student" } };
});

route("POST", /^\/api\/auth\/login$/, async (req, res) => {
  assertCsrfHeader(req);

  const body = await readJson(req);

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!username || !password || username.length > 64 || password.length > 400) {
    throw new HttpError(400, "Неверное имя или пароль");
  }

  const key = usernameKey(username);
  const buckets = [`user:${key}`];

  rateLimit(res, "login", key);

  if (await isThrottled(buckets)) {
    const retry = await retryAfterFor(buckets);

    res.setHeader("Retry-After", String(retry));

    throw new HttpError(
      429,
      "Слишком много неудачных попыток. Попробуйте через 15 минут."
    );
  }

  const account = await findUser(key);

  // One hash comparison either way, so a missing account and a wrong password
  // take the same time and do not enumerate users. The dummy digest is minted
  // lazily once per instance, matching `server/index.js`.
  const stored = account ? account.passwordHash : await dummyHash();
  const ok = await verifyPassword(password, stored);

  if (!account || !ok) {
    await recordFailure(buckets);

    throw new HttpError(401, "Неверное имя или пароль");
  }

  await clearFailures(buckets);

  /**
   * Stamp the login in its own slot.
   *
   * Not on the account row: writing `users/<key>` would copy the *seed's* hash
   * into an override, and an override beats the seed — so a later reseed could
   * never rotate a password. A sibling `logins/<key>` row records the fact
   * without taking ownership of the credential.
   *
   * Not fatal either: the session is already earned, and a missing timestamp is
   * cosmetic where a 500 on a correct password would not be.
   */
  try {
    await kv().put(`logins/${account.usernameKey}`, { at: Date.now() });
  } catch {
    // Ignored on purpose; see above.
  }

  await issueSession(req, res, account);

  return {
    user: {
      username: account.username,
      role: account.role === "admin" ? "admin" : "student",
    },
  };
});

route("POST", /^\/api\/auth\/logout$/, async (req, res) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (session) await kv().remove(`sessions/${session.tokenHash}`);

  clearSessionCookie(res);
  res.statusCode = 204;
  return null;
});

route("GET", /^\/api\/auth\/me$/, async (req) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  return {
    user: {
      username: session.account.username,
      role: session.account.role === "admin" ? "admin" : "student",
    },
  };
});

/**
 * Record an arrival, on the same rules as the SQLite server.
 *
 * `visits/<visitorKey>` holds one browser's recent arrival timestamps rather
 * than one key per visit: a KV prefix scan cannot compute per-week or per-day
 * counts without reading every key, and a bare total could not tell the
 * dashboard which bucket a visit belonged to. Storing the stamps keeps the
 * arithmetic here identical to the SQLite table.
 *
 * The list is capped so a browser that reloads all term cannot grow a key
 * without bound; older stamps stop mattering once they fall outside the
 * dashboard window anyway.
 */
const VISIT_STAMPS_MAX = 500;

route("POST", /^\/api\/visits$/, async (req, res) => {
  assertCsrfHeader(req);
  rateLimitVisits(req, res);

  const body = await readJson(req);
  const visitorKey = normalizeVisitorKey(body?.visitorKey);

  if (visitorKey) {
    const key = `visits/${visitorKey}`;
    const row = await kv().get(key);
    const now = Date.now();
    const stamps = Array.isArray(row?.stamps) ? row.stamps : [];
    const latest = stamps.length ? Math.max(...stamps) : null;

    if (isNewVisit(latest, now)) {
      try {
        await kv().put(key, {
          stamps: [...stamps, now].slice(-VISIT_STAMPS_MAX),
        });
      } catch {
        // Best effort: a lost visit is not a failed page load.
      }
    }
  }

  res.statusCode = 204;
  return null;
});

route("POST", /^\/api\/auth\/password$/, async (req, res) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  rateLimit(res, "password", session.account.usernameKey);

  const body = await readJson(req);
  const current = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const next = validatePassword(body.nextPassword);

  if (!(await verifyPassword(current, session.account.passwordHash))) {
    throw new HttpError(401, "Текущий пароль неверен");
  }

  await kv().put(userKey(session.account.usernameKey), {
    ...session.account,
    passwordHash: await hashPassword(next),
  });

  // Changing the password signs every other device out.
  await revokeAllSessions(session.account.usernameKey, `sessions/${session.tokenHash}`);

  res.statusCode = 204;
  return null;
});

route("POST", /^\/api\/auth\/delete$/, async (req, res) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  rateLimit(res, "delete", session.account.usernameKey);

  const body = await readJson(req);
  const password = typeof body.password === "string" ? body.password : "";

  if (!(await verifyPassword(password, session.account.passwordHash))) {
    throw new HttpError(401, "Пароль неверен");
  }

  // A tombstone rather than a delete: a seeded account has no row to remove, so
  // "deleted" has to be a fact the lookup can see.
  await kv().put(userKey(session.account.usernameKey), {
    ...session.account,
    deleted: true,
    passwordHash: "",
  });

  // Progress is stored per paper (`progress/<key>/<paperId>`), so removing the
  // bare prefix would delete nothing: `remove()` is an exact-key delete, both in
  // the memory map and in the SQL `DELETE ... WHERE key = $1`. The rows would
  // outlive the account and keep counting toward the public answer total.
  const prefix = `progress/${session.account.usernameKey}/`;

  for (const key of await kv().keys(prefix)) {
    await kv().remove(key);
  }

  await revokeAllSessions(session.account.usernameKey);
  clearSessionCookie(res);

  res.statusCode = 204;
  return null;
});

/* ---- public stats ---- */

route("GET", /^\/api\/stats$/, async () => siteStats());

/* ---- progress ---- */

route("GET", /^\/api\/progress$/, async (req) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  const prefix = `progress/${session.account.usernameKey}/`;
  const keys = await kv().keys(prefix);

  const progress = {};

  for (const key of keys) {
    const row = await kv().get(key);

    if (!row?.data) continue;

    progress[key.slice(prefix.length)] = {
      data: row.data,
      updatedAt: row.updatedAt ?? 0,
    };
  }

  return { progress };
});

route("PUT", /^\/api\/progress\/([^/]+)$/, async (req, res, params) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  const paperId = params[0];

  if (!PAPER_ID_RE.test(paperId)) {
    throw new HttpError(400, "Некорректный id работы");
  }

  const body = await readJson(req);

  if (!body.data || typeof body.data !== "object" || Array.isArray(body.data)) {
    throw new HttpError(400, "Ожидается объект прогресса");
  }

  if (byteLength(body.data) > MAX_PROGRESS_BYTES) {
    throw new HttpError(413, "Слишком большой объём прогресса");
  }

  await kv().put(`progress/${session.account.usernameKey}/${paperId}`, {
    data: body.data,
    updatedAt: Date.now(),
  });

  // The login counters read the stored snapshots, so they must not stay stale
  // for the whole minute after somebody actually answers something.
  statsCache = { at: 0, value: null };

  res.statusCode = 204;
  return null;
});

route("DELETE", /^\/api\/progress\/([^/]+)$/, async (req, res, params) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  await kv().remove(
    `progress/${session.account.usernameKey}/${params[0]}`
  );

  statsCache = { at: 0, value: null };

  res.statusCode = 204;
  return null;
});

/* ---- key/value slots (focus, level, attempts) ---- */

route("GET", /^\/api\/notes\/([^/]+)$/, async (req, _res, params) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  const row = await kv().get(
    `notes/${session.account.usernameKey}/${params[0]}`
  );

  if (!row) return { data: null, updatedAt: 0 };

  return { data: row.data, updatedAt: row.updatedAt ?? 0 };
});

route("PUT", /^\/api\/notes\/([^/]+)$/, async (req, res, params) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  const slot = params[0];

  if (!PAPER_ID_RE.test(slot)) throw new HttpError(400, "Некорректный слот");

  const body = await readJson(req);
  const data = body.data ?? null;

  if (byteLength(data) > MAX_NOTE_BYTES) {
    throw new HttpError(413, "Слишком много данных");
  }

  await kv().put(`notes/${session.account.usernameKey}/${slot}`, {
    data,
    updatedAt: Date.now(),
  });

  res.statusCode = 204;
  return null;
});

/* ---- admin ---- */

/**
 * Every account, with the progress the dashboard would show that student.
 *
 * Two things are deliberate and must stay that way:
 *
 *   - **The role is checked here, not in the UI.** Hiding a route is not
 *     access control; the token is a cookie anyone can replay with curl.
 *   - **Only what the student already sees is returned.** Counts, timestamps,
 *     level and the paper positions the dashboard shows — never answers, never
 *     a password hash, never a session token. An admin dashboard has no reason
 *     to hold the first three, and a leak from it would be far worse than from
 *     a single student's page.
 *
 * Reading every account costs one `keys()` plus two `get()`s each. At beta
 * scale (34 accounts) that is fine; it is not a query shape to keep if the
 * product grows, which is why the list is capped and the whole thing is
 * memoised for a minute like `/api/stats`.
 */
let adminCache = { at: 0, value: null };
const ADMIN_LIST_LIMIT = 500;

async function adminAccounts() {
  if (adminCache.value && Date.now() - adminCache.at < 60_000) {
    return adminCache.value;
  }

  // Seed rows first so a password change or a delete can shadow one, then the
  // store overrides on top — the same precedence `findUser` uses.
  const rows = new Map();

  for (const [key, account] of seedMap()) rows.set(key, account);

  for (const key of await kv().keys("users/")) {
    const override = await kv().get(key);

    if (override?.deleted) {
      rows.delete(key.slice("users/".length));
      continue;
    }

    if (override) rows.set(override.usernameKey, override);
  }

  const accounts = [...rows.values()]
    .sort((a, b) => String(a.username).localeCompare(String(b.username)))
    .slice(0, ADMIN_LIST_LIMIT);

  const out = [];

  for (const account of accounts) {
    const progressKeys = await kv().keys(
      `progress/${account.usernameKey}/`
    );

    let answered = 0;
    let papersStarted = 0;
    let lastActiveAt = 0;

    for (const key of progressKeys) {
      const row = await kv().get(key);

      if (!row?.data) continue;

      // "Варианты" means whole papers, but a practice run saves under
      // `practice-<paperId>-<sectionId>` in the same prefix — one extra row per
      // section the student drilled. Counting rows would report five started
      // variants for someone who has opened one mock and practised four
      // sections, so practice slots are deliberately not counted here. Their
      // answers still are: they are answers the student actually did.
      const storageId = key.slice(`progress/${account.usernameKey}/`.length);

      if (!storageId.startsWith("practice-")) papersStarted += 1;

      if (Array.isArray(row.data.sectionAnswered)) {
        for (const count of row.data.sectionAnswered) {
          if (typeof count === "number" && count > 0) answered += count;
        }
      }

      if (typeof row.updatedAt === "number" && row.updatedAt > lastActiveAt) {
        lastActiveAt = row.updatedAt;
      }
    }

    const level = await kv().get(`notes/${account.usernameKey}/level`);
    const data = level?.data;

    // A login stamped by the running deployment wins over the seed's export-time
    // value; both are "last time we saw them", and the newer one is the truth.
    const seen = await kv().get(`logins/${account.usernameKey}`);
    const lastLoginAt = Math.max(
      account.lastLoginAt ?? 0,
      typeof seen?.at === "number" ? seen.at : 0
    );

    out.push({
      username: account.username,
      role: account.role === "admin" ? "admin" : "student",
      createdAt: account.createdAt ?? 0,
      lastLoginAt,
      answered,
      papersStarted,
      lastActiveAt,
      // Only the ladder counters, which are the same numbers the student sees
      // on their own EduXP panel.
      level: {
        answered: typeof data?.answered === "number" ? data.answered : 0,
        solved: Array.isArray(data?.solved) ? data.solved.length : 0,
        focusMinutes:
          typeof data?.focusMinutes === "number" ? data.focusMinutes : 0,
      },
    });
  }

  adminCache = { at: Date.now(), value: out };

  return out;
}

route("GET", /^\/api\/admin\/accounts$/, async (req) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (session.account.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  return { accounts: await adminAccounts() };
});

/**
 * The product dashboard, on the same definitions as the SQLite server.
 *
 * Three scans feed `buildMetrics()`: the account keys, every `progress/` slot
 * (the mock rows and the `practice-<paper>—<section>` drills share the prefix)
 * and every `notes/<key>/attempts` row. Nothing per-student comes back out.
 *
 * Not memoised. The roster is, because it costs two gets per account and is
 * read by whoever opens the page; this is read deliberately, at most a few
 * times a session, and a stale funnel is worse than a slow one. The scan is a
 * prefix list plus one get per row, which at beta volume is a few dozen reads.
 */
route("GET", /^\/api\/admin\/metrics$/, async (req) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (session.account.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  // Seed rows plus the store's overrides, minus tombstones — the same roster
  // `adminAccounts()` reads, so the denominator matches the page above it.
  const rows = new Map();

  for (const [key, account] of seedMap()) rows.set(key, account);

  for (const key of await kv().keys("users/")) {
    const override = await kv().get(key);

    if (override?.deleted) {
      rows.delete(key.slice("users/".length));
      continue;
    }

    if (override) rows.set(override.usernameKey, override);
  }

  const accounts = [...rows.keys()];

  const opens = [];

  for (const key of await kv().keys("progress/")) {
    const rest = key.slice("progress/".length);
    const slash = rest.indexOf("/");

    /**
     * Split at the first slash only: a username may not contain `/`, and the
     * storage slot (`municipal-2025-9` or `practice-municipal-2025-9-reading`)
     * must stay whole on the right of it.
     */
    if (slash <= 0) continue;

    opens.push({ key: rest.slice(0, slash), slot: rest.slice(slash + 1) });
  }

  const attempts = [];
  const feedback = [];

  for (const key of await kv().keys("notes/")) {
    /**
     * `notes/<usernameKey>/<slot>`. Two slots matter to this dashboard: the
     * attempt history (what was checked) and the recommendation feedback log
     * (what advice was judged useful). The rest — level counters, focus state —
     * is already summarised elsewhere or is not a product metric.
     */
    const parts = key.split("/");

    if (parts.length !== 3) continue;

    const slot = parts[2];

    if (slot !== "attempts" && slot !== "rec-feedback") continue;

    const row = await kv().get(key);

    if (slot === "attempts") {
      attempts.push({
        key: parts[1],
        attempts: Array.isArray(row?.data?.attempts) ? row.data.attempts : [],
      });
    } else {
      feedback.push({
        key: parts[1],
        events: Array.isArray(row?.data?.events) ? row.data.events : [],
      });
    }
  }

  const visits = [];

  for (const key of await kv().keys("visits/")) {
    const row = await kv().get(key);

    if (!row) continue;

    visits.push({
      visitorKey: key.slice("visits/".length),
      stamps: Array.isArray(row.stamps) ? row.stamps : [],
    });
  }

  return buildMetrics({ accounts, opens, attempts, feedback, visits });
});

/* ---- libraries ---- */

/**
 * The disk library genuinely does not exist in this deployment: it is a folder
 * on a server volume, and a Function has no volume. Answering with an empty list
 * keeps `/api/modules` honest rather than a 500 — but note that the **module
 * library is not empty here**.
 *
 * Library material a tester should see is committed under `public/modules`,
 * catalogued in `public/modules/manifest.json` at build time, and served from
 * the CDN. The client merges that catalogue with this list (`Modules.tsx`), so
 * the page works with or without a server folder.
 *
 * Listening audio and the branded task papers take the same static route, which
 * is why neither has an API endpoint at all.
 */
route("GET", /^\/api\/modules$/, async () => ({ modules: [] }));

/* ---- authored polls ---- */

/**
 * Key layout, mirroring `notes/` and `progress/`:
 *
 *   polls/<id>                        the poll itself
 *   poll-answers/<id>/<usernameKey>   one account's answers
 *
 * Two prefixes rather than one nested document, because listing "every response
 * to this poll" is then a single prefix scan, and closing a poll is one write to
 * the poll row rather than a rewrite of every response.
 */
function pollKey(id) {
  return `polls/${id}`;
}

function pollAnswersPrefix(id) {
  return `poll-answers/${id}/`;
}

function pollAnswerKey(id, usernameKeyValue) {
  return `poll-answers/${id}/${usernameKeyValue}`;
}

/** Poll ids are minted here, never accepted from a client. */
function newPollId() {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(
    now.getUTCDate()
  ).padStart(2, "0")}`;

  return `poll-${stamp}-${Math.random().toString(36).slice(2, 8)}`;
}

route("GET", /^\/api\/polls$/, async (req) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  const keys = await kv().keys("polls/");
  const polls = [];

  for (const key of keys) {
    const row = await kv().get(key);

    if (!row || row.closedAt) continue;
    if (!pollReaches(row, session.account.usernameKey)) continue;

    const answers = await kv().get(
      pollAnswerKey(row.id, session.account.usernameKey)
    );

    const answered = answers
      ? row.questions.filter((question) => question.id in answers.answers).length
      : 0;

    polls.push({
      id: row.id,
      title: row.title,
      intro: row.intro,
      createdAt: row.createdAt,
      questions: row.questions.length,
      answered,
    });
  }

  polls.sort((a, b) => {
    const aDone = a.answered >= a.questions;
    const bDone = b.answered >= b.questions;

    if (aDone !== bDone) return aDone ? 1 : -1;

    return b.createdAt - a.createdAt;
  });

  return { polls };
});

route("GET", /^\/api\/polls\/([^/]+)$/, async (req, _res, params) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (!POLL_ID_RE.test(params[0])) throw new HttpError(404, "Опрос не найден");

  const poll = await kv().get(pollKey(params[0]));

  if (!poll || !pollReaches(poll, session.account.usernameKey)) {
    throw new HttpError(404, "Опрос не найден");
  }

  const stored = await kv().get(
    pollAnswerKey(poll.id, session.account.usernameKey)
  );

  return { poll, answers: stored?.answers ?? {} };
});

route("PUT", /^\/api\/polls\/([^/]+)\/answers$/, async (req, _res, params) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (!POLL_ID_RE.test(params[0])) throw new HttpError(404, "Опрос не найден");

  const poll = await kv().get(pollKey(params[0]));

  if (!poll || !pollReaches(poll, session.account.usernameKey)) {
    throw new HttpError(404, "Опрос не найден");
  }

  if (poll.closedAt) throw new HttpError(409, "Опрос закрыт", "poll-closed");

  const body = await readJson(req);

  let incoming;

  try {
    incoming = normalizeAnswers(poll, body);
  } catch (error) {
    if (error instanceof PollError) {
      throw new HttpError(400, error.message, error.code);
    }

    throw error;
  }

  const key = pollAnswerKey(poll.id, session.account.usernameKey);
  const existing = await kv().get(key);
  const merged = { ...(existing?.answers ?? {}), ...incoming };

  await kv().put(key, {
    pollId: poll.id,
    usernameKey: session.account.usernameKey,
    answers: merged,
    updatedAt: Date.now(),
  });

  return {
    answers: merged,
    answered: poll.questions.filter((question) => question.id in merged).length,
  };
});

/* ---- admin ---- */

/** Every poll, with a response count. Admin only, checked here not in the UI. */
route("GET", /^\/api\/admin\/polls$/, async (req) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (session.account.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  const keys = await kv().keys("polls/");
  const polls = [];

  for (const key of keys) {
    const poll = await kv().get(key);

    if (!poll) continue;

    const responses = await kv().keys(pollAnswersPrefix(poll.id));

    polls.push({
      id: poll.id,
      title: poll.title,
      createdAt: poll.createdAt,
      closedAt: poll.closedAt ?? null,
      questions: poll.questions.length,
      audience: poll.audience,
      audienceSize: poll.audience === null ? null : poll.audience.length,
      responses: responses.length,
    });
  }

  polls.sort((a, b) => b.createdAt - a.createdAt);

  return { polls };
});

route("POST", /^\/api\/admin\/polls$/, async (req, res) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (session.account.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  const body = await readJson(req);

  let normalized;

  try {
    normalized = normalizePoll(body);
  } catch (error) {
    if (error instanceof PollError) {
      throw new HttpError(400, error.message, error.code);
    }

    throw error;
  }

  const id = newPollId();

  await kv().put(pollKey(id), {
    ...normalized,
    id,
    createdAt: Date.now(),
    closedAt: null,
    createdBy: session.account.usernameKey,
  });

  res.statusCode = 201;
  return { id };
});

route("PATCH", /^\/api\/admin\/polls\/([^/]+)$/, async (req, _res, params) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (session.account.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  if (!POLL_ID_RE.test(params[0])) throw new HttpError(404, "Опрос не найден");

  const key = pollKey(params[0]);
  const poll = await kv().get(key);

  if (!poll) throw new HttpError(404, "Опрос не найден");

  const body = await readJson(req);
  const closedAt = body.closed === false ? null : Date.now();

  await kv().put(key, { ...poll, closedAt });

  return { id: poll.id, closedAt };
});

route("GET", /^\/api\/admin\/polls\/([^/]+)$/, async (req, _res, params) => {
  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (session.account.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  if (!POLL_ID_RE.test(params[0])) throw new HttpError(404, "Опрос не найден");

  const poll = await kv().get(pollKey(params[0]));

  if (!poll) throw new HttpError(404, "Опрос не найден");

  const keys = await kv().keys(pollAnswersPrefix(poll.id));
  const responses = [];

  for (const key of keys) {
    const row = await kv().get(key);

    if (!row) continue;

    responses.push({
      usernameKey: row.usernameKey,
      answers: row.answers ?? {},
      updatedAt: row.updatedAt ?? 0,
    });
  }

  responses.sort((a, b) => b.updatedAt - a.updatedAt);

  const url = new URL(req.url, "http://localhost");

  return buildPollResults(poll, responses, {
    reveal: url.searchParams.get("reveal") === "1",
  });
});

route("DELETE", /^\/api\/admin\/polls\/([^/]+)$/, async (req, res, params) => {
  assertCsrfHeader(req);

  const session = await currentSession(req);

  if (!session) throw new HttpError(401, "Требуется вход", "unauthenticated");

  if (session.account.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }

  if (!POLL_ID_RE.test(params[0])) throw new HttpError(404, "Опрос не найден");

  for (const key of await kv().keys(pollAnswersPrefix(params[0]))) {
    await kv().remove(key);
  }

  await kv().remove(pollKey(params[0]));

  res.statusCode = 204;
  return null;
});

/**
 * Turn a driver error into something a tester can act on, without leaking the
 * database host.
 *
 * `/api/health` is public, so the raw message — which can contain the hostname,
 * and on a TLS failure often the certificate subject — is logged instead. What
 * is returned is a classification plus the driver's error `code`, which is
 * enough to tell the likely causes apart at a glance:
 *
 *   - `ECONNREFUSED` / `ENOTFOUND` / `ETIMEDOUT` — the URL or the network.
 *   - `28P01` — wrong password in the URL.
 *   - `3D000` — the database in the URL does not exist.
 *   - `SELF_SIGNED_CERT_IN_CHAIN` / `UNABLE_TO_VERIFY_LEAF_SIGNATURE` — TLS
 *     verification, i.e. the pooler's certificate is not in the system store.
 *   - `42P01` — the `kv` table is missing and could not be created (read-only
 *     role).
 */
function describeStoreError(error) {
  const code = typeof error?.code === "string" ? error.code : null;
  const message = String(error?.message ?? "");

  const tls =
    code === "SELF_SIGNED_CERT_IN_CHAIN" ||
    code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
    code === "DEPTH_ZERO_SELF_SIGNED_CERT" ||
    code === "ERR_TLS_CERT_ALTNAME_INVALID" ||
    /certificate|self[- ]signed|tls|ssl/i.test(message);

  if (tls) return "tls-verify-failed";

  if (code === "28P01") return "bad-password";
  if (code === "3D000") return "no-database";
  if (code === "42P01") return "no-table";
  if (code === "ECONNREFUSED") return "connection-refused";
  if (code === "ENOTFOUND") return "host-not-found";
  if (code === "ETIMEDOUT" || code === "ECONNRESET") return "connection-timeout";

  // Nothing recognisable: keep the driver's own code if there is one, since that
  // is the most useful thing to paste back, but never the free-form message.
  return code ?? "store-error";
}

/**
 * Deployment self-check.
 *
 * The only question this answers is "is the beta reachable", and the failure it
 * exists for is the one that is invisible from the client: a Function that boots
 * with no database URL answers 501 to everything, which looks exactly like a
 * broken login form. Naming the store and the variable it came from turns a
 * support round-trip into one request, without leaking the URL itself.
 */
route("GET", /^\/api\/health$/, async (_req, res) => {
  const found = resolveDatabaseUrl();
  const store = process.env.PRAXIS_KV === "memory" ? "memory" : found ? "postgres" : "none";

  res.setHeader("Cache-Control", "no-store");

  /**
   * A health check that throws is not a health check. The seed is read inside
   * the guard: a deployment whose bundle is missing the file is exactly the one
   * someone will point this at.
   */
  let accounts = 0;
  let seedError = null;

  try {
    accounts = loadSeed().length;
  } catch (error) {
    seedError = error instanceof HttpError ? error.code ?? "seed-error" : "seed-error";
  }

  /**
   * Probe the store, don't just describe it.
   *
   * Reporting `ok` from the presence of a URL and a loaded seed was not enough:
   * the deployment answered `ok: true, store: "postgres", accounts: 34` while
   * every real query failed and login 500'd, so the one endpoint meant to explain
   * a broken deployment actively pointed the wrong way. The probe is a single
   * read against the live table; on failure the message is reported here, since
   * this is the only place a tester will look.
   */
  let storeError = null;

  if (store !== "none") {
    try {
      await kv().ping();
    } catch (error) {
      storeError = describeStoreError(error);

      // The public endpoint gets a classification; the full error, which may
      // mention the database host, goes to the deployment's logs.
      console.error("[health] store probe failed", error);
    }
  }

  return {
    // `ok` is about whether logins can work, not about whether this route
    // answered. A deployment with no store still replies, so a 200 here is not
    // evidence that the beta is usable — `ok` is.
    ok: store !== "none" && seedError === null && storeError === null,
    store,
    source: found?.source ?? null,
    accounts,
    ...(seedError ? { seed: seedError } : {}),
    ...(storeError ? { storeError } : {}),
  };
});

route(
  /^\/api\/modules\//,
  "ANY",
  async () => {
    throw new HttpError(404, "Файл не найден");
  }
);

/* --------------------------------------------------------------- handler */

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);

  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Length", Buffer.byteLength(payload));
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.end(payload);
}

/**
 * Handle one `/api/*` request. Returns `true` when it wrote the response, so
 * the caller can fall through to the proxy or a 404.
 */
export async function handleApi(req, res, pathname) {
  for (const entry of routes) {
    if (entry.method !== "ANY" && entry.method !== req.method) continue;

    const match = entry.pattern.exec(pathname);

    if (!match) continue;

    try {
      // Same-origin is checked for every state-changing call, exactly as the
      // Node server does it. `Host` here is the deployment's own host, so the
      // browser's `Origin` matches and no allow-list is needed.
      if (req.method !== "GET") assertSameOrigin(req);

      const payload = await entry.handler(req, res, match.slice(1));

      if (res.writableEnded) return true;

      if (payload === null) {
        // A 204 that the handler opened but did not write.
        res.end();
        return true;
      }

      sendJson(res, res.statusCode && res.statusCode !== 200 ? res.statusCode : 200, payload);

      return true;
    } catch (error) {
      if (res.headersSent) {
        res.end();
        return true;
      }

      if (error instanceof HttpError) {
        sendJson(res, error.status, {
          error: error.message,
          ...(error.code ? { code: error.code } : {}),
        });

        return true;
      }

      console.error(`[${req.method} ${pathname}]`, error);

      sendJson(res, 500, { error: "Внутренняя ошибка" });

      return true;
    }
  }

  return false;
}

/** 501 for a deployment with neither an API origin nor a database wired up. */
export function sendNotConfigured(res) {
  sendJson(res, 501, {
    error:
      "API не настроен. Подключите Supabase или задайте DATABASE_URL (либо PRAXIS_API_ORIGIN) в настройках проекта Vercel.",
    code: "api-not-configured",
  });
}
