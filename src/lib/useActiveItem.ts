import { useCallback, useMemo, useState } from "react";

import type { Question } from "../types/paper";

/**
 * Which item of the current task the keyboard is pointing at.
 *
 * A grouped task — five listening stems on one audio track, ten TRUE/FALSE
 * lines — is one page but many answers, so a "current question" has to be
 * tracked rather than derived. The rules are:
 *
 *   - touching a row with the pointer makes that row active;
 *   - on arrival at a page (or after answering), the first *unanswered* row is
 *     active, so a student can answer a whole task with `1`/`2`/`3` without ever
 *     reaching for the mouse;
 *   - a page whose rows are all answered keeps the last one active rather than
 *     jumping back to the top.
 *
 * Answering advances the cursor, which is what makes repeated digits useful.
 * It is deliberately *not* a focus ring: the real DOM focus stays wherever the
 * student left it, so this never steals typing focus from an input.
 */

/** Rows a digit can answer. Everything else needs the pointer. */
function answerable(question: Question): boolean {
  if (
    question.type !== "mcq" &&
    question.type !== "multi" &&
    question.type !== "truefalse"
  ) {
    return false;
  }

  const value = question.userAnswer;

  if (question.type === "mcq") return value === null || value === undefined;

  if (question.type === "multi") return !Array.isArray(value) || value.length === 0;

  return value !== true && value !== false;
}

export function useActiveItem(questions: Question[]) {
  /**
   * The picked id is stored *with* the step it belongs to.
   *
   * Question ids repeat across sections, so a bare id would silently point at
   * the wrong row after a section jump. Keeping the step key beside it makes a
   * stale pick simply not match, which resets the cursor without needing a
   * `setState` during render.
   */
  const [state, setState] = useState<{ key: string; id: string | null }>({
    key: "",
    id: null,
  });

  /** The identity of this page: its rows, in order. */
  const stepKey = useMemo(
    () => questions.map((question) => question.id).join("|"),
    [questions]
  );

  const picked = state.key === stepKey ? state.id : null;

  const fallback = useMemo(
    () => questions.find(answerable)?.id ?? questions[0]?.id ?? null,
    [questions]
  );

  /** The item a digit would answer right now. */
  const activeId = useMemo(() => {
    if (picked && questions.some((question) => question.id === picked)) {
      return picked;
    }

    return fallback;
  }, [picked, questions, fallback]);

  const activate = useCallback(
    (id: string) => {
      setState({ key: stepKey, id });
    },
    [stepKey]
  );

  /** Move to the next unanswered row after `id`, if there is one. */
  const advance = useCallback(
    (id: string) => {
      const index = questions.findIndex((question) => question.id === id);

      if (index === -1) return;

      const next = questions.slice(index + 1).find(answerable);

      setState({ key: stepKey, id: next ? next.id : id });
    },
    [questions, stepKey]
  );

  return { activeId, activate, advance };
}
