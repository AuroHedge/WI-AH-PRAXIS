/**
 * Poll schema: what an admin can ask, and what a valid answer looks like.
 *
 * Shared by both API implementations (`server/index.js` for SQLite,
 * `server/vercel/app.js` for Postgres) so the two cannot drift on validation,
 * and mirrored in `src/lib/polls/types.ts` for typing on the client. This module
 * is deliberately dependency-free and pure: it validates and normalises, it
 * never touches storage.
 *
 * A poll is **authored**, not generated: an admin writes the questions, picks
 * the question types, and chooses which accounts see it. Nothing here infers a
 * question from behaviour — that distinction is what keeps a survey honest.
 */

/** Five question shapes, closed set. Adding one means touching the composer,
 *  the student renderer and the aggregate — so it is a deliberate act. */
export const QUESTION_TYPES = [
  "scale",
  "boolean",
  "text",
  "single",
  "multi",
];

/** A short-text answer is capped well below the note slot: it is a remark, not
 *  an essay, and a poll of 34 people should not approach the storage limit. */
export const MAX_TEXT = 500;

/** Bounds that keep one poll small enough to store and render without paging. */
export const MAX_QUESTIONS = 20;
export const MAX_OPTIONS = 12;

/** Free text on a question prompt is the admin's voice, not student input, so
 *  it may be longer than an answer but still bounded. */
const MAX_PROMPT = 300;
const MAX_OPTION_LABEL = 120;

/** Poll ids are chosen by the server; they are date-based and monotic-ish. */
export const POLL_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;

export function isQuestionType(value) {
  return QUESTION_TYPES.includes(value);
}

function text(value, max, { required = false } = {}) {
  if (typeof value !== "string") {
    if (required) throw new PollError("Пустой текст вопроса", "bad-prompt");
    return "";
  }

  const trimmed = value.trim();

  if (required && trimmed.length === 0) {
    throw new PollError("Пустой текст вопроса", "bad-prompt");
  }

  if (trimmed.length > max) {
    throw new PollError("Слишком длинный текст", "too-long");
  }

  return trimmed;
}

export class PollError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "PollError";
    this.code = code ?? "bad-poll";
  }
}

/**
 * Validate one authored question and return the normalised form.
 *
 * The shape that leaves here is exactly what gets stored and what the student
 * renderer switches on, so every type must fill in only its own fields:
 *
 *   scale   { min, max }            — 0–5 by default, but the range is stored
 *   boolean { trueLabel, falseLabel }
 *   text    { maxLength }
 *   single  { options: string[] }
 *   multi   { options: string[], maxChoices }
 */
export function normalizeQuestion(input, index) {
  if (!input || typeof input !== "object") {
    throw new PollError(`Вопрос ${index + 1}: пустой`, "bad-question");
  }

  const type = input.type;

  if (!isQuestionType(type)) {
    throw new PollError(`Вопрос ${index + 1}: неизвестный тип`, "bad-question");
  }

  const id = `q${index + 1}`;
  const prompt = text(input.prompt, MAX_PROMPT, { required: true });

  if (type === "scale") {
    const min = Number.isInteger(input.min) ? input.min : 0;
    const max = Number.isInteger(input.max) ? input.max : 5;

    if (min < 0 || max > 10 || max - min < 1) {
      throw new PollError(
        `Вопрос ${index + 1}: шкала должна быть от 0 до 10 и не пустая`,
        "bad-scale"
      );
    }

    return { id, type, prompt, min, max };
  }

  if (type === "boolean") {
    return {
      id,
      type,
      prompt,
      trueLabel: text(input.trueLabel, MAX_OPTION_LABEL) || "Да",
      falseLabel: text(input.falseLabel, MAX_OPTION_LABEL) || "Нет",
    };
  }

  if (type === "text") {
    const maxLength = Number.isInteger(input.maxLength)
      ? Math.min(Math.max(input.maxLength, 1), MAX_TEXT)
      : MAX_TEXT;

    return { id, type, prompt, maxLength };
  }

  // single | multi
  const rawOptions = Array.isArray(input.options) ? input.options : [];
  const options = rawOptions
    .map((option) => text(option, MAX_OPTION_LABEL))
    .filter((option) => option.length > 0);

  if (options.length < 2) {
    throw new PollError(
      `Вопрос ${index + 1}: нужно хотя бы два варианта`,
      "bad-options"
    );
  }

  if (options.length > MAX_OPTIONS) {
    throw new PollError(
      `Вопрос ${index + 1}: не больше ${MAX_OPTIONS} вариантов`,
      "too-many-options"
    );
  }

  if (type === "single") {
    return { id, type, prompt, options };
  }

  const maxChoices = Number.isInteger(input.maxChoices)
    ? Math.min(Math.max(input.maxChoices, 1), options.length)
    : options.length;

  return { id, type, prompt, options, maxChoices };
}

/**
 * Validate a whole authored poll.
 *
 * `audience` is a list of usernames. An empty list means "everyone" and is kept
 * as `null` rather than expanded to 34 keys, because the roster changes: a poll
 * sent to everyone should reach an account created tomorrow, and a poll sent to
 * three named people must not silently grow.
 */
export function normalizePoll(input) {
  if (!input || typeof input !== "object") {
    throw new PollError("Пустой опрос", "bad-poll");
  }

  const title = text(input.title, MAX_PROMPT, { required: true });

  const rawQuestions = Array.isArray(input.questions) ? input.questions : [];

  if (rawQuestions.length === 0) {
    throw new PollError("В опросе нет вопросов", "no-questions");
  }

  if (rawQuestions.length > MAX_QUESTIONS) {
    throw new PollError(
      `Не больше ${MAX_QUESTIONS} вопросов в одном опросе`,
      "too-many-questions"
    );
  }

  const questions = rawQuestions.map(normalizeQuestion);

  const audience = Array.isArray(input.audience)
    ? [
        ...new Set(
          input.audience
            .filter((name) => typeof name === "string")
            .map((name) => name.trim())
            .filter((name) => name.length > 0)
        ),
      ]
    : null;

  return {
    title,
    intro: text(input.intro, MAX_PROMPT),
    // `null` = everyone, an array = those accounts only.
    audience: audience && audience.length > 0 ? audience : null,
    questions,
  };
}

/**
 * Validate one student's answers against the poll that was actually stored.
 *
 * This runs on the **server**, against the stored poll, not against what the
 * client claims. A client could otherwise submit a scale answer of 99 or a
 * choice that was never offered, and the aggregate would be built from it. The
 * rule is simple: an answer must be a legal answer to *this* question.
 *
 * Returns one entry per answered question; unanswered questions are omitted, so
 * a partially completed poll is still a completed poll. Returning `null` for a
 * question is not accepted — absence is expressed by not including it.
 */
export function normalizeAnswers(poll, input) {
  if (!input || typeof input !== "object") {
    throw new PollError("Пустой ответ", "bad-answers");
  }

  const raw = input.answers;

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new PollError("Пустой ответ", "bad-answers");
  }

  const out = {};

  for (const question of poll.questions) {
    if (!(question.id in raw)) continue;

    const value = raw[question.id];

    if (question.type === "scale") {
      if (!Number.isInteger(value)) {
        throw new PollError("Ответ по шкале должен быть целым", "bad-answer");
      }

      if (value < question.min || value > question.max) {
        throw new PollError("Ответ вне шкалы", "bad-answer");
      }

      out[question.id] = value;
      continue;
    }

    if (question.type === "boolean") {
      if (typeof value !== "boolean") {
        throw new PollError("Ответ должен быть да/нет", "bad-answer");
      }

      out[question.id] = value;
      continue;
    }

    if (question.type === "text") {
      if (typeof value !== "string") {
        throw new PollError("Ответ должен быть текстом", "bad-answer");
      }

      const trimmed = value.trim();

      if (trimmed.length > question.maxLength) {
        throw new PollError("Ответ слишком длинный", "bad-answer");
      }

      // An empty string is a deliberate "skip", not an answer: omit it.
      if (trimmed.length > 0) out[question.id] = trimmed;
      continue;
    }

    if (question.type === "single") {
      if (typeof value !== "string" || !question.options.includes(value)) {
        throw new PollError("Такого варианта нет", "bad-answer");
      }

      out[question.id] = value;
      continue;
    }

    // multi
    if (!Array.isArray(value)) {
      throw new PollError("Нужен список вариантов", "bad-answer");
    }

    const picked = [...new Set(value)];

    if (picked.length === 0) continue;

    if (picked.length > question.maxChoices) {
      throw new PollError(
        `Можно выбрать не больше ${question.maxChoices}`,
        "bad-answer"
      );
    }

    for (const choice of picked) {
      if (typeof choice !== "string" || !question.options.includes(choice)) {
        throw new PollError("Такого варианта нет", "bad-answer");
      }
    }

    out[question.id] = picked;
  }

  return out;
}

/**
 * Does this poll reach this account?
 *
 * `audience: null` is everyone. Note that this is checked when a student reads
 * the poll *and* when they answer it: an admin may narrow the audience after
 * creating a poll, and a link that worked yesterday should not still write.
 */
export function pollReaches(poll, usernameKey) {
  if (!poll) return false;
  if (poll.audience === null) return true;

  return Array.isArray(poll.audience) && poll.audience.includes(usernameKey);
}

/**
 * How many questions a student answered, for the "answered / total" line.
 * `answers` is the normalised map; a multi choice counts as one question.
 */
export function answeredCount(poll, answers) {
  if (!poll || !answers) return 0;

  return poll.questions.filter((question) => question.id in answers).length;
}
