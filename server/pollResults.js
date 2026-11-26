/**
 * Turning stored answers into something an admin can read.
 *
 * Pure and storage-free: it takes the poll and a list of responses and returns
 * counts. Both API implementations call it, so the SQLite server and the Vercel
 * deployment cannot disagree about what "60% said 4" means.
 *
 * Two rules the aggregates obey:
 *
 *   - **Per question, not per poll.** Each question has its own denominator,
 *     because a poll may be answered partially. Dividing every question by the
 *     number of respondents would make a scale of 0 look like a scale of 0.
 *   - **Text answers are returned, not summarised.** Counting words on 34
 *     replies is not analysis, and it invites reading a number that means
 *     nothing. The admin gets the strings, in order, with no attribution.
 */

import { answeredCount } from "./polls.js";

/**
 * @param poll       the stored poll
 * @param responses  [{ usernameKey, answers, updatedAt }]
 * @param opts.reveal  include each response's username (admin chose to)
 */
export function buildPollResults(poll, responses, { reveal = false } = {}) {
  const rows = Array.isArray(responses) ? responses : [];

  const respondents = rows.length;

  const questions = poll.questions.map((question) => {
    // Only answers to *this* question count toward its denominator.
    const values = rows
      .filter((row) => row.answers && question.id in row.answers)
      .map((row) => ({ value: row.answers[question.id], row }));

    const answered = values.length;

    if (question.type === "scale") {
      // Every point on the scale is reported, including the zeros: a spike at 0
      // is the finding, and dropping empty buckets would hide it.
      const counts = {};

      for (let point = question.min; point <= question.max; point += 1) {
        counts[String(point)] = 0;
      }

      let sum = 0;

      for (const { value } of values) {
        counts[String(value)] = (counts[String(value)] ?? 0) + 1;
        sum += value;
      }

      return {
        id: question.id,
        type: question.type,
        prompt: question.prompt,
        answered,
        min: question.min,
        max: question.max,
        counts,
        mean: answered > 0 ? Math.round((sum / answered) * 100) / 100 : null,
      };
    }

    if (question.type === "boolean") {
      let yes = 0;

      for (const { value } of values) if (value === true) yes += 1;

      return {
        id: question.id,
        type: question.type,
        prompt: question.prompt,
        answered,
        trueLabel: question.trueLabel,
        falseLabel: question.falseLabel,
        yes,
        no: answered - yes,
        share: answered > 0 ? Math.round((yes / answered) * 1000) / 1000 : null,
      };
    }

    if (question.type === "text") {
      return {
        id: question.id,
        type: question.type,
        prompt: question.prompt,
        answered,
        // Order is insertion order of the responses, which the caller sorts by
        // time, so the newest remarks are at the known end of the list.
        texts: values.map(({ value }) => value),
        items: values.map(({ value, row }) => ({
          text: value,
          at: row.updatedAt ?? 0,
          ...(reveal ? { username: row.usernameKey } : {}),
        })),
      };
    }

    // single | multi — one bucket per offered option, so an option nobody picked
    // is visibly zero rather than absent.
    const counts = question.options.map((option) => ({
      option,
      count: 0,
    }));

    const index = new Map(question.options.map((option, i) => [option, i]));

    for (const { value } of values) {
      const picked = Array.isArray(value) ? value : [value];

      for (const choice of picked) {
        const at = index.get(choice);

        if (at !== undefined) counts[at].count += 1;
      }
    }

    return {
      id: question.id,
      type: question.type,
      prompt: question.prompt,
      answered,
      options: counts,
      // A multi question's counts can exceed `answered`, because one respondent
      // may pick three options. The share is therefore "of respondents who
      // answered", which is what a reader expects.
      maxChoices: question.type === "multi" ? question.maxChoices : 1,
    };
  });

  return {
    id: poll.id,
    title: poll.title,
    intro: poll.intro,
    createdAt: poll.createdAt,
    closedAt: poll.closedAt ?? null,
    audience: poll.audience,
    audienceSize: poll.audience === null ? null : poll.audience.length,
    respondents,
    /** How many rows answered at least one question. */
    completed: rows.filter((row) => answeredCount(poll, row.answers) > 0).length,
    /** All questions answered, for the "did they finish" line. */
    finished: rows.filter(
      (row) => answeredCount(poll, row.answers) === poll.questions.length
    ).length,
    questions,
    ...(reveal
      ? {
          who: rows.map((row) => ({
            username: row.usernameKey,
            answered: answeredCount(poll, row.answers),
            total: poll.questions.length,
            at: row.updatedAt ?? 0,
          })),
        }
      : {}),
  };
}
