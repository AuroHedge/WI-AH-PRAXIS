/**
 * Rate-limit primitives and the self-hosted server's flood guards.
 *
 *   node scripts/test-rate-limit.mjs
 *
 * The Vercel deployment is intentionally out of scope here; these checks run
 * against the self-hosted `server/index.js` process with its own temporary
 * SQLite directory.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import os from "node:os";
import path from "node:path";

import { hashPassword } from "../server/crypto.js";
import {
  AUTH_MAX_REQUESTS,
  AUTH_WINDOW_MS,
  AUTH_MAX_CONCURRENT_SCRYPT,
  AUTH_SCRYPT_QUEUE_MAX,
  API_RATE_MAX,
  API_RATE_WINDOW_MS,
  VISIT_RATE_MAX,
  VISIT_RATE_WINDOW_MS,
  createFixedWindowLimiter,
  createScryptGate,
} from "../server/rateLimit.js";

let passCount = 0;
let failCount = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passCount += 1;
    console.log(`  ok    ${name}`);
  } else {
    failCount += 1;
    console.log(`  FAIL  ${name}${detail ? ` - ${detail}` : ""}`);
  }
}

console.log("\nrate-limit primitives");

{
  const limiter = createFixedWindowLimiter(1000);
  let now = 5000;

  check("first hit allowed", limiter.hit("a", 2, now) === 0);
  check("second hit allowed", limiter.hit("a", 2, now) === 0);

  const retry = limiter.hit("a", 2, now);

  check("third hit denied with Retry-After", retry === 1, String(retry));
  check("a different key is independent", limiter.hit("b", 2, now) === 0);

  now = 6000;
  check("the window resets", limiter.hit("a", 2, now) === 0);
}

{
  const limiter = createFixedWindowLimiter(1000);
  let now = 0;

  for (let index = 0; index < 10_001; index += 1) {
    limiter.hit(`burst-${index}`, 1, now);
  }

  now = 2000;
  limiter.hit("fresh", 1, now);

  check(
    "a large key space is pruned opportunistically",
    limiter.size() < 10_001,
    String(limiter.size())
  );
}

{
  const limiter = createFixedWindowLimiter(1000);
  const now = 0;

  for (let index = 0; index < 5_000; index += 1) {
    limiter.hit(`burst-${index}`, 1, now);
  }

  limiter.prune(now + 2000);
  check("explicit prune empties expired entries", limiter.size() === 0);
}

{
  const gate = createScryptGate(2, 2);
  const release = [];
  const started = [];

  const job = (index) =>
    gate.run(
      () =>
        new Promise((resolve) => {
          started.push(index);
          release[index] = resolve;
        })
    );

  const runs = [job(1), job(2), job(3), job(4)].map((promise) =>
    promise.then(
      () => "done",
      (error) => error.code ?? "error"
    )
  );

  // Let the gate pick the first two jobs, keep the next two queued, and
  // reject the overflow immediately.
  const overflow = await gate.run(() => Promise.resolve("nope")).then(
    () => "done",
    (error) => error.code
  );

  check("the gate rejects overflow with a busy code", overflow === "scrypt-busy", overflow);
  check("only the first two jobs start", started.length === 2 && started[0] === 1 && started[1] === 2, started.join(","));

  release[1]();
  await new Promise((resolve) => setTimeout(resolve, 0));

  check("a queued job starts when a slot frees up", started.includes(3));

  release[2]();
  await new Promise((resolve) => setTimeout(resolve, 0));
  release[3]();
  await new Promise((resolve) => setTimeout(resolve, 0));
  release[4]();

  const results = await Promise.all(runs);

  check("all accepted jobs finish", results.every((value) => value === "done"), results.join(","));
}

console.log("\nrate-limit constants");

check("auth limiter keeps the existing 40/5min budget", AUTH_MAX_REQUESTS === 40 && AUTH_WINDOW_MS === 300_000);
check(
  "scrypt concurrency is bounded",
  AUTH_MAX_CONCURRENT_SCRYPT >= 1 && AUTH_SCRYPT_QUEUE_MAX >= AUTH_MAX_CONCURRENT_SCRYPT,
  `${AUTH_MAX_CONCURRENT_SCRYPT}/${AUTH_SCRYPT_QUEUE_MAX}`
);
check(
  "per-account API limiter has a finite window and cap",
  API_RATE_MAX > 0 && API_RATE_WINDOW_MS > 0,
  `${API_RATE_MAX}/${API_RATE_WINDOW_MS}`
);
check(
  "visit limiter keeps the existing 120/10min cap",
  VISIT_RATE_MAX === 120 && VISIT_RATE_WINDOW_MS === 600_000
);

console.log("\nself-hosted API limits");

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "praxis-rate-limit-"));
const port = 19000 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}`;

const child = spawn(process.execPath, ["server/index.js"], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    NODE_ENV: "test",
    SECURE_COOKIES: "0",
    HOST: "127.0.0.1",
    PORT: String(port),
    DATA_DIR: dataDir,
    TRUST_PROXY: "0",
  },
  stdio: ["ignore", "pipe", "pipe"],
});

let childOutput = "";
child.stdout.on("data", (chunk) => {
  childOutput += chunk.toString();
});
child.stderr.on("data", (chunk) => {
  childOutput += chunk.toString();
});

async function waitForHealth() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const response = await fetch(`${base}/healthz`);

      if (response.ok) return;
    } catch {
      // Not listening yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  throw new Error(`server did not start:\n${childOutput}`);
}

let bearer = "";

async function call(method, pathname, body) {
  const headers = {
    Accept: "application/json",
    Origin: base,
    Host: new URL(base).host,
  };

  if (bearer) headers.Cookie = bearer;

  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    headers["X-Praxis-Request"] = "1";
  }

  const response = await fetch(`${base}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const cookies = response.headers.getSetCookie?.() ?? [];

  for (const cookie of cookies) {
    const pair = cookie.split(";")[0];

    if (pair.startsWith("praxis_session=")) {
      bearer = pair.endsWith("=") ? "" : pair;
    }
  }

  const text = await response.text();

  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
    retryAfter: response.headers.get("retry-after"),
  };
}

try {
  await waitForHealth();

  const username = `rl-${Date.now().toString(36)}`;
  const password = "rate-limit-9";
  let apiBudgetUsed = 0;

  {
    const res = await call("POST", "/api/auth/register", { username, password });

    check("register succeeds", res.status === 201, JSON.stringify(res.body));
  }

  // `/api/stats` is unauthenticated, so it must not re-scan progress rows on
  // every poll; progress writes still invalidate the memoised snapshot.
  {
    const before = await call("GET", "/api/stats");

    check(
      "stats is served to anonymous callers",
      before.status === 200 && before.body?.users === 1 && before.body?.answers === 0,
      JSON.stringify(before.body)
    );

    // Write a progress row behind the server's back: the memoised snapshot
    // must keep answering the old count until a real write invalidates it.
    const db = new DatabaseSync(path.join(dataDir, "praxis.sqlite"));

    db.exec("PRAGMA busy_timeout = 5000");

    const owner = db
      .prepare("SELECT id FROM users WHERE username_key = ?")
      .get(username.toLowerCase());

    db.prepare(
      "INSERT INTO progress (user_id, paper_id, data, updated_at) VALUES (?, ?, ?, ?)"
    ).run(
      owner.id,
      "direct-probe",
      JSON.stringify({ sectionAnswered: [5] }),
      Date.now()
    );
    db.close();

    const cached = await call("GET", "/api/stats");

    check(
      "anonymous stats reads are memoised",
      cached.status === 200 && cached.body?.answers === 0,
      JSON.stringify(cached.body)
    );

    const saved = await call("PUT", "/api/progress/municipal-2026-9", {
      data: { sectionAnswered: [3] },
    });

    check("progress write succeeds", saved.status === 204, String(saved.status));

    if (saved.status === 204) apiBudgetUsed += 1;

    const after = await call("GET", "/api/stats");

    check(
      "progress writes invalidate the stats cache",
      after.status === 200 && after.body?.answers === 8,
      JSON.stringify(after.body)
    );
  }

  {
    let limited = null;
    let allowed = 0;

    for (let index = 0; index < API_RATE_MAX + 5; index += 1) {
      const res = await call("GET", "/api/progress");

      if (res.status === 429) {
        limited = res;
        break;
      }

      if (res.status === 200) allowed += 1;
    }

    check(
      "authenticated reads are capped per account",
      allowed + apiBudgetUsed === API_RATE_MAX && limited !== null,
      `allowed=${allowed} used=${apiBudgetUsed} status=${limited?.status}`
    );
    check(
      "the API limit returns Retry-After",
      Number(limited?.retryAfter) > 0,
      String(limited?.retryAfter)
    );
  }

  // A second account on the same address must not inherit the first account's
  // exhausted bucket, even though the shared proxy collapses addresses.
  // Registration has a per-address cooldown, so plant the second account
  // directly in the SQLite file the server opened.
  {
    bearer = "";

    const other = `rlb-${Date.now().toString(36)}`;
    const db = new DatabaseSync(path.join(dataDir, "praxis.sqlite"));

    db.exec("PRAGMA busy_timeout = 5000");
    db.prepare(
      `INSERT INTO users (username, username_key, password_hash, created_at, last_login_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(other, other.toLowerCase(), await hashPassword(password), Date.now(), Date.now());
    db.close();

    const login = await call("POST", "/api/auth/login", { username: other, password });

    check("a second account logs in", login.status === 200, JSON.stringify(login.body));

    const progress = await call("GET", "/api/progress");

    check("the second account has its own API budget", progress.status === 200, String(progress.status));

    // Cycle through every authenticated route group on the shared account
    // budget: if any route bypassed the limiter the shared bucket would last
    // longer than API_RATE_MAX requests.
    const endpoints = [
      "/api/progress",
      "/api/notes/focus",
      "/api/modules",
      "/api/polls",
    ];
    let allowed = 1;
    let limited = null;
    const okStatuses = new Map();

    for (let index = 0; index < API_RATE_MAX + 5; index += 1) {
      const endpoint = endpoints[index % endpoints.length];
      const res = await call("GET", endpoint);

      if (res.status === 429) {
        limited = res;
        break;
      }

      if (res.status === 200) {
        allowed += 1;
        const seen = okStatuses.get(endpoint) ?? 0;
        okStatuses.set(endpoint, seen + 1);
      }
    }

    check(
      "all authenticated route groups share one account budget",
      allowed === API_RATE_MAX && limited !== null,
      `allowed=${allowed} status=${limited?.status}`
    );
    check(
      "each route group answered before the budget ran out",
      endpoints.every((endpoint) => (okStatuses.get(endpoint) ?? 0) > 0),
      JSON.stringify(Object.fromEntries(okStatuses))
    );
    check(
      "the shared-budget limit returns Retry-After",
      Number(limited?.retryAfter) > 0,
      String(limited?.retryAfter)
    );
  }

  // Username-rotation scrypt flood: many fresh usernames with bad passwords.
  // The concurrency gate must keep memory bounded and answer with 429 once
  // full instead of accumulating unlimited 32 MiB hashes.
  {
    bearer = "";

    const attempts = Array.from(
      { length: AUTH_SCRYPT_QUEUE_MAX + AUTH_MAX_CONCURRENT_SCRYPT + 8 },
      (_, index) =>
        call("POST", "/api/auth/login", {
          username: `flood-${index}-${Date.now().toString(36)}`,
          password: "wrong-password-1",
        })
    );

    const results = await Promise.all(attempts);
    const statuses = results.map((res) => res.status);

    check(
      "scrypt flood is bounded (some requests get 429)",
      statuses.includes(429),
      statuses.join(",")
    );
    check(
      "scrypt flood does not 500",
      statuses.every((status) => status === 401 || status === 429),
      statuses.join(",")
    );

    const busy = results.find((res) => res.status === 429);

    check(
      "scrypt overflow returns busy code and Retry-After",
      busy?.body?.code === "busy" && Number(busy?.retryAfter) > 0,
      JSON.stringify(busy)
    );
  }
} finally {
  child.kill();
  await new Promise((resolve) => child.once("exit", resolve));
  fs.rmSync(dataDir, { recursive: true, force: true });
}

console.log(`\n${passCount} passed, ${failCount} failed`);

process.exitCode = failCount === 0 ? 0 : 1;
