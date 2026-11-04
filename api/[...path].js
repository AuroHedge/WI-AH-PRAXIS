/**
 * `/api/*` on Vercel.
 *
 * Three shapes, in this order:
 *
 *   1. **`PRAXIS_API_ORIGIN` set** — forward to that host. This is the original
 *      deployment: `server/` on a machine with a real volume, full SQLite.
 *   2. **A key/value store configured** — serve the API from
 *      `server/vercel/app.js` in this same Function. Accounts come from
 *      `server/vercel/accounts.seed.json`, sessions and progress from
 *      Postgres (`DATABASE_URL`), so login works and progress follows a tester
 *      between devices without a second host.
 *   3. **Neither** — 501 in JSON, which the client already understands
 *      (`ApiError`), instead of Vercel's HTML 404. `GET /api/health` is the
 *      exception: it answers in both states, so a deployment can say *why* it
 *      is not serving logins instead of only that it is not.
 *
 * The forwarder stays first because a project that already points at an API
 * host should not silently switch storage.
 *
 * Only this file lives in `api/`: Vercel turns every file there into a public
 * endpoint, so the implementation, its store and the account seed sit in
 * `server/vercel/` where `vite` and `tsc` already ignore them.
 */
import { Readable } from "node:stream";

import { postgresConfigured } from "../server/vercel/kv.js";
import { handleApi, sendNotConfigured } from "../server/vercel/app.js";

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

const NO_BODY = new Set(["GET", "HEAD"]);

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);

  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(payload);
}

/** `/api/auth/login?x=1` → `/api/auth/login`, decoded. */
function pathnameOf(req) {
  const raw = req.url ?? "/";

  try {
    return decodeURIComponent(new URL(raw, "http://localhost").pathname);
  } catch {
    return "/api/";
  }
}

async function proxy(req, res, origin) {
  let target;

  try {
    target = new URL(req.url, origin);
  } catch {
    sendJson(res, 500, { error: "Некорректный PRAXIS_API_ORIGIN" });
    return;
  }

  const headers = new Headers();

  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;

    const key = name.toLowerCase();

    // `host` must be the API's own host so its CSRF check has a stable baseline;
    // `content-length` is recomputed by fetch for the streamed body.
    if (key === "host" || key === "content-length" || HOP_BY_HOP.has(key)) {
      continue;
    }

    headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }

  const method = req.method ?? "GET";
  const hasBody = !NO_BODY.has(method);

  /**
   * Vercel's Node runtime may have consumed the request stream already and
   * exposed the parsed bytes on `req.body`. Prefer that when it is present —
   * forwarding a drained stream would send an empty body and every login would
   * fail with 415. A bare Node server (the local harness) has no `req.body`,
   * so the stream is forwarded instead.
   */
  let body;

  if (hasBody) {
    const parsed = req.body;

    if (typeof parsed === "string" || Buffer.isBuffer(parsed)) {
      body = parsed;
    } else if (parsed && typeof parsed === "object") {
      // Some runtimes hand over the parsed JSON instead of the bytes.
      body = JSON.stringify(parsed);
    } else {
      body = req;
    }
  }

  let upstream;

  try {
    upstream = await fetch(target, {
      method,
      headers,
      body,
      duplex: body === req ? "half" : undefined,
      redirect: "manual",
    });
  } catch (cause) {
    console.error("[api proxy]", target.href, cause);

    sendJson(res, 502, { error: "Нет связи с сервером Praxis" });
    return;
  }

  res.statusCode = upstream.status;

  for (const [name, value] of upstream.headers) {
    const key = name.toLowerCase();

    // fetch already decoded the body, and Vercel frames the response itself.
    if (key === "content-encoding" || key === "content-length") continue;
    if (key === "set-cookie") continue;
    if (HOP_BY_HOP.has(key)) continue;

    res.setHeader(name, value);
  }

  // `set-cookie` must not be flattened into one comma-joined header, or the
  // browser sees one malformed cookie instead of several.
  const cookies = upstream.headers.getSetCookie?.() ?? [];

  if (cookies.length > 0) res.setHeader("Set-Cookie", cookies);

  if (!upstream.body) {
    res.end();
    return;
  }

  Readable.fromWeb(upstream.body).pipe(res);
}

export default async function handler(req, res) {
  const origin = process.env.PRAXIS_API_ORIGIN;

  if (origin) {
    await proxy(req, res, origin);
    return;
  }

  if (postgresConfigured() || process.env.PRAXIS_KV === "memory") {
    const handled = await handleApi(req, res, pathnameOf(req));

    if (!handled) sendJson(res, 404, { error: "Неизвестный метод API" });

    return;
  }

  /**
   * The self-check has to answer while the deployment is broken, which is
   * exactly the state this branch is in. It touches no store, so it is the one
   * route that is safe to serve with nothing configured.
   */
  if (pathnameOf(req) === "/api/health") {
    await handleApi(req, res, "/api/health");
    return;
  }

  sendNotConfigured(res);
}