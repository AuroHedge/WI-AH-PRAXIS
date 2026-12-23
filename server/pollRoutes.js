/**
 * Poll routes for the SQLite server.
 *
 * Registered through the same `route()` helper the rest of `server/index.js`
 * uses, so they inherit its error handling and csrf/origin checks. The storage
 * is SQLite here and key/value on Vercel, but the *contract* is identical: both
 * implementations import the same validation (`server/polls.js`) and the same
 * aggregation (`server/pollResults.js`).
 *
 * Routes:
 *
 *   GET    /api/polls              polls this account can see, unanswered first
 *   GET    /api/polls/:id          one poll + this account's own answers
 *   PUT    /api/polls/:id/answers  save this account's answers (merge, not replace)
 *   GET    /api/admin/polls        every poll, with response counts
 *   POST   /api/admin/polls        create a poll
 *   PATCH  /api/admin/polls/:id    close or reopen it
 *   GET    /api/admin/polls/:id    full results
 *   DELETE /api/admin/polls/:id    delete a poll and its responses
 */

import {
  HttpError,
  readJson,
  sendEmpty,
  sendJson,
} from "./http.js";
import {
  PollError,
  POLL_ID_RE,
  normalizePoll,
  normalizeAnswers,
  pollReaches,
} from "./polls.js";
import { usernameKey as toUsernameKey } from "./validate.js";
import { buildPollResults } from "./pollResults.js";

/**
 * The SQLite session carries the display `username`, not the storage key.
 * Audiences are compared case-insensitively so a poll addressed to
 * `bp-tester-1` still reaches an account whose row says `BP-Tester-1`.
 */
function accountKey(session) {
  return toUsernameKey(session.username);
}

/** A PollError is a 400 with a message meant for the admin, not a stack trace. */
function asHttpError(error) {
  if (error instanceof PollError) {
    return new HttpError(400, error.message, error.code);
  }

  return error;
}

function newPollId() {
  // Date first so a plain `ORDER BY id` is chronological, then a short random
  // tail so two polls created in the same millisecond cannot collide.
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(
    now.getUTCDate()
  ).padStart(2, "0")}`;

  const tail = Math.random().toString(36).slice(2, 8);

  return `poll-${stamp}-${tail}`;
}

function parseStored(row) {
  if (!row) return null;

  try {
    return JSON.parse(row.data);
  } catch {
    return null;
  }
}

export function registerPollRoutes(route, { db, requireRateLimitedUser, assertAuthRequest }) {
  /* ---- student ---- */

  /**
   * The polls this account may answer.
   *
   * Only open polls, and only ones whose audience includes this account. The
   * answer state travels with the list so the dashboard can show "3 из 5" or
   * "готово" without a second request per poll.
   */
  route("GET", /^\/api\/polls$/, async (req, res) => {
    const session = requireRateLimitedUser(req, res);

    const rows = db
      .prepare("SELECT data FROM polls WHERE closed_at IS NULL ORDER BY id DESC")
      .all();

    const mine = db
      .prepare("SELECT poll_id, data FROM poll_answers WHERE user_id = ?")
      .all(session.userId);

    const answersByPoll = new Map(mine.map((row) => [row.poll_id, parseStored(row)]));

    const polls = rows
      .map(parseStored)
      .filter((poll) => poll && pollReaches(poll, accountKey(session)))
      .map((poll) => {
        const answers = answersByPoll.get(poll.id) ?? null;

        return {
          id: poll.id,
          title: poll.title,
          intro: poll.intro,
          createdAt: poll.createdAt,
          questions: poll.questions.length,
          answered: answers
            ? poll.questions.filter((question) => question.id in answers).length
            : 0,
        };
      });

    // Unfinished first: an open poll the student has not answered is the only
    // one that needs their attention.
    polls.sort((a, b) => {
      const aDone = a.answered >= a.questions;
      const bDone = b.answered >= b.questions;

      if (aDone !== bDone) return aDone ? 1 : -1;

      return b.createdAt - a.createdAt;
    });

    sendJson(res, 200, { polls });
  });

  route("GET", /^\/api\/polls\/([^/]+)$/, async (req, res, params) => {
    const session = requireRateLimitedUser(req, res);
    const id = params[0];

    if (!POLL_ID_RE.test(id)) throw new HttpError(404, "Опрос не найден");

    const poll = parseStored(
      db.prepare("SELECT data FROM polls WHERE id = ?").get(id)
    );

    if (!poll || !pollReaches(poll, accountKey(session))) {
      throw new HttpError(404, "Опрос не найден");
    }

    const answers = parseStored(
      db
        .prepare("SELECT data FROM poll_answers WHERE poll_id = ? AND user_id = ?")
        .get(id, session.userId)
    );

    sendJson(res, 200, { poll, answers: answers ?? {} });
  });

  /**
   * Save answers.
   *
   * A merge, not a replace: a student can answer three questions, leave, and
   * come back to the other two. Sending the whole map each time is also fine,
   * because the normaliser ignores keys that are not questions.
   *
   * A closed poll refuses writes even for someone who has the link open: the
   * check is against the stored poll, not the client's copy.
   */
  route("PUT", /^\/api\/polls\/([^/]+)\/answers$/, async (req, res, params) => {
    assertAuthRequest(req);

    const session = requireRateLimitedUser(req, res);
    const id = params[0];

    if (!POLL_ID_RE.test(id)) throw new HttpError(404, "Опрос не найден");

    const poll = parseStored(
      db.prepare("SELECT data FROM polls WHERE id = ?").get(id)
    );

    if (!poll || !pollReaches(poll, accountKey(session))) {
      throw new HttpError(404, "Опрос не найден");
    }

    if (poll.closedAt) {
      throw new HttpError(409, "Опрос закрыт", "poll-closed");
    }

    const body = await readJsonSafe(req);

    let incoming;

    try {
      incoming = normalizeAnswers(poll, body);
    } catch (error) {
      throw asHttpError(error);
    }

    const existing =
      parseStored(
        db
          .prepare(
            "SELECT data FROM poll_answers WHERE poll_id = ? AND user_id = ?"
          )
          .get(id, session.userId)
      ) ?? {};

    const merged = { ...existing, ...incoming };
    const now = Date.now();

    db.prepare(
      `INSERT INTO poll_answers (poll_id, user_id, data, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(poll_id, user_id) DO UPDATE SET
         data = excluded.data,
         updated_at = excluded.updated_at`
    ).run(id, session.userId, JSON.stringify(merged), now);

    sendJson(res, 200, {
      answers: merged,
      answered: poll.questions.filter((question) => question.id in merged).length,
    });
  });

  /* ---- admin ---- */

  function requireAdmin(req, res) {
    const session = requireRateLimitedUser(req, res);

    if (session.role !== "admin") {
      throw new HttpError(403, "Недостаточно прав", "forbidden");
    }

    return session;
  }

  route("GET", /^\/api\/admin\/polls$/, async (req, res) => {
    requireAdmin(req, res);

    const polls = db
      .prepare("SELECT data FROM polls ORDER BY id DESC")
      .all()
      .map(parseStored)
      .filter(Boolean);

    const counts = db
      .prepare(
        "SELECT poll_id, COUNT(*) AS n FROM poll_answers GROUP BY poll_id"
      )
      .all();

    const byPoll = new Map(counts.map((row) => [row.poll_id, row.n]));

    sendJson(res, 200, {
      polls: polls.map((poll) => ({
        id: poll.id,
        title: poll.title,
        createdAt: poll.createdAt,
        closedAt: poll.closedAt ?? null,
        questions: poll.questions.length,
        audience: poll.audience,
        audienceSize: poll.audience === null ? null : poll.audience.length,
        responses: byPoll.get(poll.id) ?? 0,
      })),
    });
  });

  route("POST", /^\/api\/admin\/polls$/, async (req, res) => {
    assertAuthRequest(req);
    requireAdmin(req, res);

    const body = await readJsonSafe(req);

    let poll;

    try {
      poll = normalizePoll(body);
    } catch (error) {
      throw asHttpError(error);
    }

    const id = newPollId();
    const createdAt = Date.now();

    db.prepare(
      "INSERT INTO polls (id, data, created_at, closed_at) VALUES (?, ?, ?, NULL)"
    ).run(
      id,
      JSON.stringify({ ...poll, id, createdAt, createdBy: null }),
      createdAt
    );

    sendJson(res, 201, { id });
  });

  /**
   * Close or reopen.
   *
   * Closing is not deleting: the responses and the results stay readable, which
   * is what makes it safe to close a poll by mistake.
   */
  route("PATCH", /^\/api\/admin\/polls\/([^/]+)$/, async (req, res, params) => {
    assertAuthRequest(req);
    requireAdmin(req, res);

    const id = params[0];

    if (!POLL_ID_RE.test(id)) throw new HttpError(404, "Опрос не найден");

    const row = db.prepare("SELECT data FROM polls WHERE id = ?").get(id);
    const poll = parseStored(row);

    if (!poll) throw new HttpError(404, "Опрос не найден");

    const body = await readJsonSafe(req);
    const closedAt = body.closed === false ? null : Date.now();

    db.prepare("UPDATE polls SET closed_at = ? WHERE id = ?").run(closedAt, id);

    sendJson(res, 200, { id, closedAt });
  });

  route("GET", /^\/api\/admin\/polls\/([^/]+)$/, async (req, res, params) => {
    requireAdmin(req, res);

    const id = params[0];

    if (!POLL_ID_RE.test(id)) throw new HttpError(404, "Опрос не найден");

    const poll = parseStored(
      db.prepare("SELECT data FROM polls WHERE id = ?").get(id)
    );

    if (!poll) throw new HttpError(404, "Опрос не найден");

    const responses = db
      .prepare(
        `SELECT u.username_key AS usernameKey, a.data AS data, a.updated_at AS updatedAt
           FROM poll_answers a
           JOIN users u ON u.id = a.user_id
          WHERE a.poll_id = ?
          ORDER BY a.updated_at DESC`
      )
      .all(id)
      .map((row) => ({
        usernameKey: row.usernameKey,
        answers: parseStored(row),
        updatedAt: row.updatedAt,
      }));

    sendJson(
      res,
      200,
      buildPollResults(poll, responses, { reveal: Boolean(bodyReveal(req)) })
    );
  });

  route("DELETE", /^\/api\/admin\/polls\/([^/]+)$/, async (req, res, params) => {
    assertAuthRequest(req);
    requireAdmin(req, res);

    const id = params[0];

    if (!POLL_ID_RE.test(id)) throw new HttpError(404, "Опрос не найден");

    db.prepare("DELETE FROM poll_answers WHERE poll_id = ?").run(id);
    db.prepare("DELETE FROM polls WHERE id = ?").run(id);

    sendEmpty(res, 204);
  });

  /* ---- helpers local to this registrar ---- */

  async function readJsonSafe(req) {
    try {
      return await readJson(req);
    } catch (error) {
      throw error instanceof HttpError
        ? error
        : new HttpError(400, "Некорректный запрос");
    }
  }

  function bodyReveal(req) {
    const url = new URL(req.url, "http://localhost");

    return url.searchParams.get("reveal") === "1";
  }
}
