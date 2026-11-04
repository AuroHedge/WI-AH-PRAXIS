/**
 * Prove that an account from `server/vercel/accounts.seed.json` can sign in
 * through the Vercel entry point.
 *
 *   node scripts/test-vercel-entry.mjs <username> <password>
 *
 * `test-vercel-api.mjs` covers the flows with a freshly registered account, so
 * it never exercises the seeded hashes. This script does: it boots the real
 * `api/[...path].js` default export and posts a login, which is the exact code
 * path a beta tester takes on the deployment.
 */
import http from "node:http";

process.env.PRAXIS_KV = "memory";
process.env.SECURE_COOKIES = "0";

const [username, password] = process.argv.slice(2);

if (!username || !password) {
  console.error("Usage: node scripts/test-vercel-entry.mjs <username> <password>");
  process.exit(2);
}

const { default: handler } = await import("../api/[...path].js");

const server = http.createServer((req, res) => handler(req, res));

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

const response = await fetch(`${base}/api/auth/login`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Praxis-Request": "1",
    Origin: base,
    Accept: "application/json",
  },
  body: JSON.stringify({ username, password }),
});

const body = await response.json();
const cookies = response.headers.getSetCookie?.() ?? [];

console.log(`login ${response.status}`, JSON.stringify(body));

if (response.status === 200) {
  const cookie = cookies.find((value) => value.startsWith("praxis_session="));

  const me = await fetch(`${base}/api/auth/me`, {
    headers: { Accept: "application/json", Cookie: cookie.split(";")[0] },
  });

  console.log(`me ${me.status}`, await me.text());
}

server.close();

process.exit(response.status === 200 ? 0 : 1);
