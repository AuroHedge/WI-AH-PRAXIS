import { config } from "./config.js";
import { db } from "./db.js";
import { hashToken, newSessionToken } from "./crypto.js";
import { parseCookies, serializeCookie } from "./http.js";

function cookieOptions(req) {
  return {
    httpOnly: true,
    sameSite: "Strict",
    secure: config.secureCookies,
    path: "/",
    maxAge: Math.floor(config.sessionIdleMs / 1000),
  };
}

export function issueSession(req, res, userId) {
  const token = newSessionToken();
  const tokenHash = hashToken(token);
  const now = Date.now();

  db.prepare(
    `INSERT INTO sessions
       (token_hash, user_id, created_at, last_seen_at, expires_at, absolute_expires_at, ip, user_agent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    tokenHash,
    userId,
    now,
    now,
    now + config.sessionIdleMs,
    now + config.sessionAbsoluteMs,
    req.socket.remoteAddress ?? null,
    String(req.headers["user-agent"] ?? "").slice(0, 300)
  );

  res.setHeader(
    "Set-Cookie",
    serializeCookie(config.sessionCookie, token, cookieOptions(req))
  );

  return tokenHash;
}

export function clearSessionCookie(res) {
  res.setHeader(
    "Set-Cookie",
    serializeCookie(config.sessionCookie, "", {
      ...cookieOptions(res),
      maxAge: 0,
      expires: new Date(0),
    })
  );
}

/**
 * Resolve the session for a request. Returns null for anything missing,
 * expired or revoked. Never exposes the raw token to callers.
 */
export function currentSession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[config.sessionCookie];

  if (!token || token.length < 20) return null;

  const tokenHash = hashToken(token);

  const row = db
    .prepare(
      `SELECT s.token_hash, s.user_id, s.expires_at, s.absolute_expires_at,
              s.last_seen_at, u.username, u.role
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ?`
    )
    .get(tokenHash);

  if (!row) return null;

  const now = Date.now();

  if (row.expires_at < now || row.absolute_expires_at < now) {
    db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);

    return null;
  }

  // Rolling idle expiry, refreshed at most once a day to keep writes cheap.
  if (now - row.last_seen_at > 24 * 60 * 60 * 1000) {
    const expiresAt = Math.min(
      now + config.sessionIdleMs,
      row.absolute_expires_at
    );

    db.prepare(
      "UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?"
    ).run(now, expiresAt, tokenHash);
  }
  return {
    tokenHash,
    userId: row.user_id,
    username: row.username,
    role: row.role === "admin" ? "admin" : "student",
  };
}

export function revokeSession(tokenHash) {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export function revokeAllSessions(userId, exceptTokenHash = null) {
  if (exceptTokenHash) {
    db.prepare(
      "DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?"
    ).run(userId, exceptTokenHash);
  } else {
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  }
}
