/**
 * Exercise `api/app.js` the way Vercel would: real HTTP, real cookies, real
 * CSRF headers, an in-memory key/value store.
 *
 *   node scripts/test-vercel-api.mjs
 *
 * This is the integration test for the serverless deployment shape. It boots a
 * bare Node server around the exported handler (the same adapter Vercel uses:
 * a Node `req`/`res` pair), then replays the flows the product performs —
 * login, hydrate, save progress, check the history survives a restart-shaped
 * request, change the password, and confirm the old one stops working.
 */
import fs from "node:fs";
import http from "node:http";

import { hashPassword } from "../server/crypto.js";
import { handleApi } from "../server/vercel/app.js";
import { createStore } from "../server/vercel/kv.js";

process.env.PRAXIS_KV = "memory";
process.env.NODE_ENV = "test";
process.env.SECURE_COOKIES = "0";

/**
 * Load the deploy entry before booting anything.
 *
 * The flows below talk to `handleApi` directly, so they stay green even when
 * `api/index.js` cannot be parsed. That file is the only thing Vercel
 * actually runs, and a stale named import there is a hard `SyntaxError` at
 * module load — every `/api/*` request 500s before a single route is reached.
 * Importing it here turns that class of mistake into a failed test.
 */
const entry = await import("../api/index.js").catch((error) => {
  console.error(`\n  FAIL  api/index.js does not load — ${error.message}\n`);
  process.exit(1);
});

if (typeof entry.default !== "function") {
  console.error("\n  FAIL  api/index.js has no default export\n");
  process.exit(1);
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");

  if (await handleApi(req, res, pathname)) return;

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "unknown" }));
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

let bearer = "";
let passCount = 0;
let failCount = 0;

function check(name, condition, detail = "") {
  if (condition) {
    passCount += 1;
    console.log(`  ok    ${name}`);
  } else {
    failCount += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function call(method, path, body) {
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

  const response = await fetch(`${base}${path}`, {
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

/* ------------------------------------------------------- a known account */

/**
 * The seed carries hashes, not passwords, so this test has to mint an account
 * of its own. Registration writes an override into the same store the seeded
 * accounts are read from, which is exactly the path a real registration takes.
 */
const username = `t-${Date.now().toString(36)}`;
const password = "correct-horse-9";

console.log("\nserverless API");

{
  const res = await call("POST", "/api/auth/register", { username, password });
  check("register → 201", res.status === 201, JSON.stringify(res.body));
  check("register sets a session cookie", Boolean(bearer));
}

{
  const res = await call("GET", "/api/auth/me");
  check("me → the registered user", res.body?.user?.username === username);
}

{
  const res = await call("PUT", "/api/progress/municipal-2025-10-11", {
    data: { sectionIndex: 2, questionIndex: 7, sectionAnswered: [3, 4, 0, 0] },
  });
  check("put progress → 204", res.status === 204, JSON.stringify(res.body));
}

{
  const res = await call("GET", "/api/progress");

  const saved = res.body?.progress?.["municipal-2025-10-11"];

  check(
    "progress survives the request",
    saved?.data?.questionIndex === 7 && saved?.updatedAt > 0
  );
}

{
  const res = await call("PUT", "/api/notes/attempts", {
    data: { attempts: [{ id: "a1", paperId: "municipal-2025-10-11", scope: "mock" }] },
  });

  check("put note → 204", res.status === 204);
}

{
  const res = await call("GET", "/api/notes/attempts");

  check(
    "note survives the request",
    res.body?.data?.attempts?.[0]?.id === "a1"
  );
}

{
  const res = await call("GET", "/api/stats");

  check("stats counts the new account", res.body?.users >= 35, JSON.stringify(res.body));
  check("stats counts answered tasks", res.body?.answers === 7);
}

{
  const res = await call("POST", "/api/auth/logout");
  check("logout → 204", res.status === 204);
}

{
  const res = await call("GET", "/api/auth/me");
  check("me after logout → 401", res.status === 401);
}

{
  const res = await call("POST", "/api/auth/login", { username, password });
  check("login → 200", res.status === 200, JSON.stringify(res.body));
}

{
  const res = await call("POST", "/api/auth/login", {
    username,
    password: "wrong-password-1",
  });
  check("wrong password → 401", res.status === 401);
}

{
  const res = await call("POST", "/api/auth/password", {
    currentPassword: password,
    nextPassword: "short",
  });
  check("short password → 400", res.status === 400, JSON.stringify(res.body));
}

{
  const res = await call("POST", "/api/auth/password", {
    currentPassword: password,
    nextPassword: "8-chars-ok",
  });
  check("8 chars with a digit → 204", res.status === 204, JSON.stringify(res.body));
}

{
  await call("POST", "/api/auth/logout");

  const old = await call("POST", "/api/auth/login", { username, password });
  check("old password after change → 401", old.status === 401);

  const fresh = await call("POST", "/api/auth/login", {
    username,
    password: "8-chars-ok",
  });
  check("new password works", fresh.status === 200, JSON.stringify(fresh.body));
}

{
  // The disk library does not exist in the serverless shape. The assert is that
  // the route answers a *list* rather than a 500: the page merges it with the
  // committed catalogue in `public/modules`, so an empty array is correct, while
  // anything else would break the Modules page.
  const res = await call("GET", "/api/modules");
  check(
    "modules → empty list from the absent disk library, not an error",
    res.status === 200 &&
      Array.isArray(res.body?.modules) &&
      res.body.modules.length === 0,
    JSON.stringify(res.body)
  );
}

/**
 * Admin dashboard.
 *
 * The negative case matters more than the positive one: the whole point of the
 * endpoint is that a student cannot read the roster. Because the memory store
 * lives inside the module, the role is planted directly in it — the same
 * `users/<key>` slot a real password change writes — and the session is
 * re-issued through the public login route.
 */
{
  const res = await call("GET", "/api/admin/accounts");
  check(
    "admin accounts → 403 for a student",
    res.status === 403,
    JSON.stringify(res.body)
  );

  const metrics = await call("GET", "/api/admin/metrics");

  check(
    "admin metrics → 403 for a student",
    metrics.status === 403,
    JSON.stringify(metrics.body)
  );
}

{
  const store = createStore();

  const key = username.toLowerCase();
  const account = await store.get(`users/${key}`);

  await store.put(`users/${key}`, { ...account, role: "admin" });

  // A practice run saves under its own slot in the same `progress/` prefix, so
  // the roster must not read it as another started mock. Planted here rather
  // than driven through the UI because practice runs are a route, not an API.
  await store.put(`progress/${key}/practice-municipal-2025-9-reading`, {
    data: { sectionIndex: 0, questionIndex: 0, sectionAnswered: [2] },
    updatedAt: Date.now(),
  });

  const login = await call("POST", "/api/auth/login", {
    username,
    password: "8-chars-ok",
  });

  check("admin login → 200", login.status === 200, JSON.stringify(login.body));
  check("me carries the role", login.body?.user?.role === "admin", JSON.stringify(login.body?.user));

  const res = await call("GET", "/api/admin/accounts");

  check("admin accounts → 200", res.status === 200, JSON.stringify(res.body));

  const row = res.body?.accounts?.find((item) => item.username === username);

  check("admin list includes the admin themself", Boolean(row));
  check(
    "admin list counts answers from practice too",
    row?.answered === 9,
    JSON.stringify(row)
  );
  check(
    "admin list does not count a drilled section as a started variant",
    row?.papersStarted === 1,
    JSON.stringify(row?.papersStarted)
  );
  check("admin list reports the seeded roster", (res.body?.accounts?.length ?? 0) >= 35, String(res.body?.accounts?.length));
  check(
    "admin list never leaks a hash",
    !JSON.stringify(res.body).includes("passwordHash")
  );
  check(
    "admin list shows a fresh login, not the seed's export time",
    typeof row?.lastLoginAt === "number" &&
      Date.now() - row.lastLoginAt < 120_000,
    String(row?.lastLoginAt)
  );
}

/**
 * The metrics dashboard.
 *
 * This account has one saved mock, one drilled section and no checked runs, so
 * the funnel is the interesting part: opened 1 of 35+, checked 0, and no North
 * Star — not 0.0. A student must be refused exactly like the roster, and the
 * payload must not turn into a side door for answers.
 */
{
  const res = await call("GET", "/api/admin/metrics");

  check("admin metrics → 200", res.status === 200, JSON.stringify(res.body));

  check(
    "metrics: funnel opens the paper but never checks it",
    res.body?.funnel?.opened === 1 && res.body?.funnel?.checked === 0,
    JSON.stringify(res.body?.funnel)
  );

  check(
    "metrics: the practice slot is its own material",
    res.body?.materials?.opens?.some(
      (row) => row.slot === "practice-municipal-2025-9-reading"
    ) === true,
    JSON.stringify(res.body?.materials?.opens)
  );

  check(
    "metrics: no North Star without a checked run",
    res.body?.northStar?.value === null,
    JSON.stringify(res.body?.northStar)
  );

  check(
    "metrics: NPS is declared unavailable, not fabricated",
    res.body?.deferred?.nps?.available === false
  );

  check(
    "metrics: one bucket per week",
    Array.isArray(res.body?.weekly) && res.body.weekly.length === 4
  );

  check(
    "metrics never leak a hash",
    !JSON.stringify(res.body).includes("passwordHash")
  );
}

/**
 * A checked run, driven through the same note slot the client writes, must move
 * the funnel and the North Star. Planted rather than played out because the
 * attempt is client-computed; the slot is exactly what `attemptStore.ts` puts
 * there.
 */
{
  const store = createStore();
  const key = username.toLowerCase();
  const now = Date.now();

  await store.put(`notes/${key}/attempts`, {
    data: {
      attempts: [
        {
          id: "m1",
          paperId: "municipal-2025-9",
          scope: "mock",
          finishedAt: now,
          results: [],
        },
      ],
    },
    updatedAt: now,
  });

  const res = await call("GET", "/api/admin/metrics");

  check(
    "metrics: a checked run activates the account",
    res.body?.funnel?.checked === 1,
    JSON.stringify(res.body?.funnel)
  );

  check(
    "metrics: the mock shows up as a checked material",
    res.body?.materials?.checks?.some(
      (row) => row.paperId === "municipal-2025-9" && row.scope === "mock"
    ) === true,
    JSON.stringify(res.body?.materials?.checks)
  );
}

/**
 * The recommendation feedback log, through the same note slot the client
 * writes, must surface as counts on the dashboard — and only for real accounts.
 */
{
  const store = createStore();
  const key = username.toLowerCase();
  const now = Date.now();

  await store.put(`notes/${key}/rec-feedback`, {
    data: {
      events: [
        { id: "municipal-2025-9:reading", kind: "drill", verdict: "useful", at: now, score: 0.7 },
        { id: "municipal-2025-9:reading", kind: "drill", verdict: "not-useful", at: now - 1, score: 0.7 },
        { id: "municipal-2025-9:mock", kind: "stretch", verdict: "dismissed", at: now - 2, score: 0.88 },
      ],
    },
    updatedAt: now,
  });

  // An orphan log must not be counted: the panel would report feedback from an
  // account its own roster says does not exist.
  await store.put(`notes/ghost-account/rec-feedback`, {
    data: {
      events: [
        { id: "x", kind: "drill", verdict: "useful", at: now, score: 0.5 },
      ],
    },
    updatedAt: now,
  });

  const res = await call("GET", "/api/admin/metrics");
  const loop = res.body?.recommendations;

  check(
    "metrics: recommendation feedback is counted",
    loop?.totals?.events === 3,
    JSON.stringify(loop)
  );
  check(
    "metrics: an orphaned feedback log is ignored",
    loop?.totals?.accounts === 1,
    JSON.stringify(loop?.totals)
  );
  check(
    "metrics: the useful rate excludes dismissals",
    loop?.totals?.usefulRate === 0.5,
    String(loop?.totals?.usefulRate)
  );
  check(
    "metrics: feedback is grouped by kind",
    loop?.byKind?.length === 2,
    JSON.stringify(loop?.byKind)
  );
  check(
    "metrics: the feedback log leaks no answer text",
    !JSON.stringify(res.body).includes('"given"')
  );
}

/**
 * Deleting an account must take its progress with it.
 *
 * This is a regression test with a specific history: the route used to remove
 * `progress/<key>`, while the rows are actually stored at
 * `progress/<key>/<paperId>`. `remove()` is an exact-key delete in both stores,
 * so that call deleted nothing — the account vanished from the roster (its
 * tombstone hides it) while its rows stayed behind and kept counting toward the
 * public "заданий пройдено" figure. Asserting on the store, not on the admin
 * list, also keeps the check honest: that list is memoised for a minute.
 */
{
  const store = createStore();
  const key = username.toLowerCase();
  const prefix = `progress/${key}/`;

  const before = await store.keys(prefix);

  check("delete: progress exists before", before.length > 0, String(before.length));

  const res = await call("POST", "/api/auth/delete", { password: "8-chars-ok" });

  check("delete → 204", res.status === 204, JSON.stringify(res.body));

  const after = await store.keys(prefix);

  check("delete removes the account's progress rows", after.length === 0, String(after.length));

  const tombstone = await store.get(`users/${key}`);

  check("delete leaves a tombstone", tombstone?.deleted === true);

  const login = await call("POST", "/api/auth/login", {
    username,
    password: "8-chars-ok",
  });

  check("delete: the account can no longer log in", login.status === 401);
}

{
  const res = await call("GET", "/api/health");
  check(
    "health names the store",
    res.status === 200 && res.body?.store === "memory" && res.body?.ok === true,
    JSON.stringify(res.body)
  );
  check(
    "health reports the seeded accounts",
    typeof res.body?.accounts === "number" && res.body.accounts >= 30,
    String(res.body?.accounts)
  );
}

/**
 * The unconfigured deployment must still answer the self-check, because that is
 * the state in which someone needs it. Simulated by deleting the URL and asking
 * the real entry point rather than `handleApi`.
 */
{
  const saved = process.env.PRAXIS_KV;
  const savedUsers = process.env.DATABASE_URL;

  delete process.env.PRAXIS_KV;
  delete process.env.DATABASE_URL;

  const probe = http.createServer((req, res) => entry.default(req, res));

  await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));

  const { port: probePort } = probe.address();

  const health = await fetch(`http://127.0.0.1:${probePort}/api/health`, {
    headers: { Accept: "application/json" },
  });

  const healthBody = await health.json();

  check(
    "unconfigured health → 200, but not ok",
    health.status === 200 && healthBody.store === "none" && healthBody.ok === false,
    `${health.status} ${JSON.stringify(healthBody)}`
  );

  const login = await fetch(`http://127.0.0.1:${probePort}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Praxis-Request": "1",
      Origin: `http://127.0.0.1:${probePort}`,
      Accept: "application/json",
    },
    body: JSON.stringify({ username: "nobody", password: "whatever1" }),
  });

  const loginBody = await login.json();

  check(
    "unconfigured login → 501 with a code",
    login.status === 501 && loginBody.code === "api-not-configured",
    `${login.status} ${JSON.stringify(loginBody)}`
  );

  await new Promise((resolve) => probe.close(resolve));

  process.env.PRAXIS_KV = saved;

  if (savedUsers !== undefined) process.env.DATABASE_URL = savedUsers;
}

/**
 * A seeded account's role belongs to the seed, not to an override row.
 *
 * This is a real outage that shipped: `e_arakelyan` first logged in as a
 * student, which wrote `users/e_arakelyan` with `role: "student"`. The seed
 * later promoted her to admin, but the override won the lookup, so the deploy
 * answered 403 on every admin route — and nothing on the row looked wrong.
 *
 * The override exists for the credential (a password change, a deletion) and
 * must not be able to pin a stale role over the roster. The stale override is
 * written here directly, exactly as a login from before the promotion would
 * have left it.
 *
 * The deployed seed holds hashes, not plaintexts, so this plants a known
 * password in the override and lets the seed supply the role. That is the split
 * under test: the password comes from the override, the role from the seed.
 */
{
  const seedRows = JSON.parse(
    fs.readFileSync(
      new URL("../server/vercel/accounts.seed.json", import.meta.url),
      "utf8"
    )
  );

  const admin = seedRows.find((row) => row.role === "admin");
  const student = seedRows.find((row) => row.role === "student");
  const store = createStore();

  check("seed has an admin and a student to test with", Boolean(admin && student));

  // Both accounts as they looked *before* any promotion, with a password we
  // know so the login can succeed.
  const known = await hashPassword("stale-role-1");

  for (const row of [admin, student]) {
    await store.put(`users/${row.usernameKey}`, {
      username: row.username,
      usernameKey: row.usernameKey,
      passwordHash: known,
      role: "student",
      createdAt: row.createdAt,
    });
  }

  const login = await call("POST", "/api/auth/login", {
    username: admin.username,
    password: "stale-role-1",
  });

  check("login with the override's password → 200", login.status === 200, JSON.stringify(login.body));
  check(
    "a stale student override cannot demote a seeded admin",
    login.body?.user?.role === "admin",
    JSON.stringify(login.body?.user)
  );

  const res = await call("GET", "/api/admin/accounts");

  check(
    "the seeded admin still reaches admin routes",
    res.status === 200,
    String(res.status)
  );

  // The other direction: a seeded student stays a student even though the
  // override is what supplies the password.
  await call("POST", "/api/auth/logout");

  const studentLogin = await call("POST", "/api/auth/login", {
    username: student.username,
    password: "stale-role-1",
  });

  check(
    "the seed cannot be promoted by an override",
    studentLogin.body?.user?.role === "student",
    JSON.stringify(studentLogin.body?.user)
  );
}

/**
 * Limits added after the pentest: shared-IP auth safety, one registration per
 * address cooldown, and a bounded anonymous visit endpoint.
 */
{
  const victim = `locked-${Date.now().toString(36)}`;
  let last;

  for (let i = 0; i < 8; i += 1) {
    last = await call("POST", "/api/auth/login", {
      username: victim,
      password: "wrong-password-1",
    });
  }

  check("eight failures on one account leave it at 401", last.status === 401);

  const locked = await call("POST", "/api/auth/login", {
    username: victim,
    password: "wrong-password-1",
  });

  check(
    "the locked account is throttled with Retry-After",
    locked.status === 429 && Number(locked.retryAfter) > 0,
    `${locked.status} ${locked.retryAfter}`
  );

  const other = await call("POST", "/api/auth/login", {
    username: `other-${Date.now().toString(36)}`,
    password: "wrong-password-1",
  });

  check(
    "the same IP can still try a different account",
    other.status === 401,
    `${other.status} ${JSON.stringify(other.body)}`
  );
}

{
  // The first registration from this address happened at the start of this
  // script; a second one from the same 127.0.0.1 must be inside the cooldown.
  const res = await call("POST", "/api/auth/register", {
    username: `cooldown-${Date.now().toString(36)}`,
    password: "another-good-9",
  });

  check(
    "a second registration from the same IP is cooled down",
    res.status === 429 && Number(res.retryAfter) > 0,
    `${res.status} ${res.retryAfter} ${JSON.stringify(res.body)}`
  );
}

{
  let allowed = 0;

  for (let i = 0; i < 120; i += 1) {
    const res = await call("POST", "/api/visits", {
      visitorKey: "visit-rate-limit-1",
    });

    if (res.status === 204) allowed += 1;
  }

  const capped = await call("POST", "/api/visits", {
    visitorKey: "visit-rate-limit-1",
  });

  check(
    "visits allow 120 requests then return 429",
    allowed === 120 &&
      capped.status === 429 &&
      Number(capped.retryAfter) > 0,
    `${allowed} ${capped.status} ${capped.retryAfter}`
  );
}

server.close();

console.log(`\n${passCount} passed, ${failCount} failed\n`);

process.exit(failCount === 0 ? 0 : 1);
