import { config } from "./config.js";
import { sha256 } from "./crypto.js";

export class HttpError extends Error {
  constructor(status, message, code = undefined) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function securityHeaders(extra = {}) {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=(), payment=()",
    ...(config.isProd
      ? {
          "Strict-Transport-Security":
            "max-age=31536000; includeSubDomains; preload",
        }
      : {}),
    ...extra,
  };
}

export function sendJson(res, status, body, headers = {}) {
  const payload = JSON.stringify(body);

  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    ...securityHeaders(),
    ...headers,
  });

  res.end(payload);
}

export function sendEmpty(res, status, headers = {}) {
  res.writeHead(status, {
    "Cache-Control": "no-store",
    ...securityHeaders(),
    ...headers,
  });

  res.end();
}

export function redirect(res, location, status = 302) {
  res.writeHead(status, {
    Location: location,
    "Cache-Control": "no-store",
    ...securityHeaders(),
  });

  res.end();
}

/** Client address, honouring X-Forwarded-For only when explicitly configured. */
export function clientIp(req) {
  if (config.trustProxy) {
    const forwarded = req.headers["x-forwarded-for"];

    if (typeof forwarded === "string" && forwarded.length > 0) {
      const first = forwarded.split(",")[0].trim();

      if (first) return first;
    }
  }

  return req.socket.remoteAddress ?? "unknown";
}

export function parseCookies(header) {
  const out = Object.create(null);

  if (!header) return out;

  for (const part of header.split(";")) {
    const index = part.indexOf("=");

    if (index < 0) continue;

    const name = part.slice(0, index).trim();

    if (!name) continue;

    const value = part.slice(index + 1).trim();

    try {
      out[name] = decodeURIComponent(value);
    } catch {
      out[name] = value;
    }
  }

  return out;
}

export function serializeCookie(name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];

  parts.push(`Path=${options.path ?? "/"}`);

  if (typeof options.maxAge === "number") {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`);
  }

  if (options.expires) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }

  if (options.httpOnly !== false) parts.push("HttpOnly");
  if (options.secure) parts.push("Secure");

  parts.push(`SameSite=${options.sameSite ?? "Strict"}`);

  if (options.domain) parts.push(`Domain=${options.domain}`);

  return parts.join("; ");
}

/** Read and validate a JSON body, refusing anything oversized or mislabelled. */
export async function readJson(req) {
  const type = String(req.headers["content-type"] ?? "");

  if (!type.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "Ожидается application/json");
  }

  const declared = Number(req.headers["content-length"] ?? 0);

  if (declared > config.maxBodyBytes) {
    throw new HttpError(413, "Слишком большой запрос");
  }

  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;

    if (size > config.maxBodyBytes) {
      throw new HttpError(413, "Слишком большой запрос");
    }

    chunks.push(chunk);
  }

  if (size === 0) return {};

  let parsed;

  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Некорректный JSON");
  }

  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new HttpError(400, "Ожидается JSON-объект");
  }

  return parsed;
}

/**
 * CSRF defence for state-changing calls:
 *  - the session cookie is SameSite=Strict, so it is not sent cross-site;
 *  - Origin must match the Host we are serving, or an explicitly allowed host;
 *  - a custom header that cross-origin HTML forms cannot set;
 *  - JSON content type, which forces a preflight for cross-origin callers.
 * Only the last three are needed for requests that arrive without a cookie.
 */
export function assertSameOrigin(req) {
  const origin = req.headers.origin;

  if (!origin) {
    // Non-browser clients (curl, tests) are not a CSRF threat because they do
    // not carry the user's ambient cookie.
    return;
  }

  let parsed;

  try {
    parsed = new URL(origin);
  } catch {
    throw new HttpError(403, "Недопустимый Origin");
  }

  // A split deployment (SPA on Vercel, API behind a proxy elsewhere) sees a
  // browser `Origin` that legitimately differs from this process's `Host`.
  // Such hosts must be named in `ALLOWED_ORIGINS`; the default stays strict.
  if (config.allowedOrigins.has(parsed.host.toLowerCase())) return;

  if (parsed.host !== req.headers.host) {
    throw new HttpError(403, "Недопустимый Origin");
  }
}

export function assertCsrfHeader(req) {
  if (req.headers["x-praxis-request"] !== "1") {
    throw new HttpError(403, "Отсутствует CSRF-заголовок");
  }
}

/** Cheap stable bucket key that never stores the raw address. */
export function ipBucket(req) {
  return `ip:${sha256(clientIp(req)).slice(0, 32)}`;
}
