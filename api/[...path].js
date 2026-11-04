/**
 * `/api/*` on Vercel.
 *
 * The real API is `server/` — a long-lived Node process with a SQLite file on
 * disk. Vercel Functions cannot host it: the filesystem is read-only apart from
 * `/tmp`, which is per-instance and lost on every cold start, so accounts and
 * sessions would vanish. Keep that process on a machine with a real volume
 * (VPS, Fly, Railway, Render) and let this function forward to it.
 *
 * Set `PRAXIS_API_ORIGIN` on the Vercel project to that host, e.g.
 * `https://api.praxis.example.com`, and add the Vercel deployment host to the
 * API's `ALLOWED_ORIGINS` so its CSRF check accepts the browser's `Origin`.
 * Requests stay same-origin from the browser's point of view, so the
 * `HttpOnly; SameSite=Strict` session cookie keeps working untouched.
 *
 * With the variable unset this answers 501 in JSON, which the client already
 * understands (`ApiError`), instead of Vercel's HTML 404.
 */
import { Readable } from "node:stream";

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

export default async function handler(req, res) {
  const origin = process.env.PRAXIS_API_ORIGIN;

  if (!origin) {
    sendJson(res, 501, {
      error:
        "API не развёрнут на Vercel. Укажите PRAXIS_API_ORIGIN на хост с сервером Praxis.",
      code: "api-not-configured",
    });
    return;
  }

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
