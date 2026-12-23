/**
 * Route through the deployed entry point exactly as Vercel will after the
 * `/api/(.*)` rewrite: the Function receives `/api/index?__p=auth/login`.
 *
 *   node scripts/test-vercel-rewrite.mjs
 *
 * This is the regression test for the bug that made login impossible: a
 * `[...path]` catch-all only matches one level, so nested routes never reached
 * the handler. The rewrite passes the original path in `__p`, and this proves
 * the handler recovers it.
 */
import http from "node:http";

process.env.PRAXIS_KV = "memory";
process.env.SECURE_COOKIES = "0";

const { default: handler } = await import("../api/index.js");

const server = http.createServer((req, res) => handler(req, res));

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

let pass = 0;
let fail = 0;

function check(name, condition, detail = "") {
  if (condition) {
    pass += 1;
    console.log(`  ok    ${name}`);
  } else {
    fail += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

/** Call as the rewrite presents it: `/api/index?__p=<tail>`. */
async function viaRewrite(method, tail, body) {
  const headers = { Accept: "application/json", Origin: base };

  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    headers["X-Praxis-Request"] = "1";
  }

  const response = await fetch(`${base}/api/index?__p=${encodeURIComponent(tail)}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();

  return { status: response.status, text, cookies: response.headers.getSetCookie?.() ?? [] };
}

console.log("\nrewrite path recovery");

{
  const res = await viaRewrite("GET", "health");
  check("nested call reaches /api/health", res.status === 200 && res.text.includes('"ok"'), res.text);
}

{
  const username = `rw-${Date.now().toString(36)}`;
  const password = "rewrite-test-9";

  const registered = await viaRewrite("POST", "auth/register", {
    username,
    password,
  });

  check(
    "a throwaway account registers through the rewrite",
    registered.status === 201 && registered.text.includes(username),
    `${registered.status} ${registered.text}`
  );

  const res = await viaRewrite("POST", "auth/login", {
    username,
    password,
  });

  check(
    "the throwaway account logs in through the rewrite",
    res.status === 200 && res.text.includes(username),
    `${res.status} ${res.text}`
  );

  const cookie = res.cookies.find((value) => value.startsWith("praxis_session="));

  check("login sets a session cookie", Boolean(cookie));

  if (cookie) {
    const me = await fetch(`${base}/api/index?__p=${encodeURIComponent("auth/me")}`, {
      headers: { Accept: "application/json", Cookie: cookie.split(";")[0] },
    });

    check("two-level auth/me works", me.status === 200, `${me.status} ${await me.text()}`);
  }
}

{
  const res = await viaRewrite("GET", "progress");
  check("progress without a session → 401", res.status === 401, `${res.status} ${res.text}`);
}

{
  const res = await viaRewrite("GET", "auth/me");
  check("auth/me without a session → 401, not 404", res.status === 401, `${res.status} ${res.text}`);
}

{
  // The old entry still serves one-level paths if the rewrite is ever skipped.
  const res = await fetch(`${base}/api/health`, { headers: { Accept: "application/json" } });
  check("plain /api/health still works", res.status === 200, String(res.status));
}

{
  /**
   * `__p` is only honoured at the rewrite target.
   *
   * A stray `?__p=` on a real route must not redirect which handler runs there.
   * `/api/health` is the observable case: it is served from the filesystem, so
   * it is not `/api/index`, and it must still be health.
   */
  const res = await fetch(`${base}/api/health?__p=${encodeURIComponent("auth/login")}`, {
    headers: { Accept: "application/json" },
  });

  const text = await res.text();

  check(
    "a stray __p on a filesystem route is ignored",
    res.status === 200 && text.includes('"ok"'),
    `${res.status} ${text}`
  );
}

/**
 * Proxy mode must forward the browser's path, not `/api/index?__p=…`.
 *
 * The rewrite makes this Function reachable under a fixed path, so forwarding
 * `req.url` verbatim would ask the real API for a route it does not have. Driven
 * with a stub upstream so the assertion is about the outbound URL.
 */
{
  const seen = [];
  const upstream = http.createServer((req, res) => {
    seen.push(req.url);
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ok: true }));
  });

  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));

  const { port: upPort } = upstream.address();

  process.env.PRAXIS_API_ORIGIN = `http://127.0.0.1:${upPort}`;

  const proxied = http.createServer((req, res) => handler(req, res));

  await new Promise((resolve) => proxied.listen(0, "127.0.0.1", resolve));

  const { port: proxiedPort } = proxied.address();

  await fetch(`http://127.0.0.1:${proxiedPort}/api/index?__p=auth%2Flogin&x=1`);

  check(
    "proxy forwards the original path, not the rewrite target",
    seen[0] === "/api/auth/login?x=1",
    String(seen[0])
  );

  delete process.env.PRAXIS_API_ORIGIN;

  await new Promise((resolve) => proxied.close(resolve));
  await new Promise((resolve) => upstream.close(resolve));
}

server.close();

console.log(`\n${pass} passed, ${fail} failed\n`);

process.exit(fail === 0 ? 0 : 1);
