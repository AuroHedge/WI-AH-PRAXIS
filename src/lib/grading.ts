import type { Question, PaperSection } from "../types/paper";
import type { QuestionStep } from "./taskSteps";

import { isAnswered } from "./questionState";
import { isLetterChoice } from "./letterChoice";

/**
 * Answer checking for the level ladder.
 *
 * Every graded question carries its key in the content (`correctAnswer` /
 * `correctHighlights`), so correctness is knowable the moment an answer is
 * committed — no results screen and no persisted answers are needed.
 *
 * Nothing here reports back to the student. The paper stays an exam: a level
 * that rose visibly on a correct click would be an answer key.
 */

/** Case, spacing and trailing punctuation are noise, not wrong answers. */
function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/[.!?;:,]+$/, "")
    .trim();
}

/**
 * `true` / `false` for a gradeable question, `undefined` when the content has
 * no key (the long Writing task) or the question is a `none` divider.
 */
export function isCorrect(question: Question): boolean | undefined {
  const answer = question.userAnswer;

  switch (question.type) {
    case "mcq":
      return typeof answer === "number" ? answer === question.correctAnswer : false;

    case "truefalse":
      return answer === true || answer === false
        ? answer === question.correctAnswer
        : false;

    case "short":
      return typeof answer === "string" && answer.trim()
        ? normalize(answer) === normalize(question.correctAnswer)
        : false;

    case "error-highlight": {
      const picked: number[] = Array.isArray(answer?.highlights)
        ? answer.highlights
        : [];

      if (picked.length === 0) return false;

      const expected = [...question.correctHighlights].sort((a, b) => a - b);
      const actual = [...picked].sort((a, b) => a - b);

      return (
        expected.length === actual.length &&
        expected.every((value, index) => value === actual[index])
      );
    }

    // Writing has no key; it is effort only.
    case "long":
      return undefined;

    default:
      return undefined;
  }
}

/**
 * Does this question commit one character at a time?
 *
 * Letter-choice questions are typed as `short` but answered by clicking a
 * radio, which never blurs — they must be graded on the click, not on blur.
 */
export function isTextEntry(question: Question) {
  if (question.type === "long") return true;
  if (question.type !== "short") return false;

  return !isLetterChoice(question);
}

export type GradedAnswer = {
  /** `paperId:questionId` — stable across runs, unique within one. */
  key: string;
  correct: boolean;
};

/**
 * The questions a just-committed answer touched, with their correctness.
 *
 * `applyStepAnswer` writes the value into the cloned section; this reads the
 * same value back out without touching state, so an award never happens inside
 * a state updater (which React may run twice).
 */
export function gradeStep(
  paperId: string,
  step: QuestionStep,
  value: unknown
): GradedAnswer[] {
  const grouped = step.questions.length > 1;
  const answers =
    grouped && value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : null;

  const graded: GradedAnswer[] = [];

  step.questions.forEach((question) => {
    if (question.type === "none") return;

    const userAnswer = answers ? answers[question.id] : value;
    const probe = { ...question, userAnswer } as Question;

    if (!isAnswered(probe)) return;

    const correct = isCorrect(probe);

    graded.push({
      key: `${paperId}:${question.id}`,
      correct: correct === true,
    });
  });

  return graded;
}

/** Every answered question in a section, used when a run is left. */
export function gradeSection(
  paperId: string,
  section: PaperSection
): GradedAnswer[] {
  const graded: GradedAnswer[] = [];

  section.questions.forEach((question) => {
    if (question.type === "none") return;
    if (!isAnswered(question)) return;

    graded.push({
      key: `${paperId}:${question.id}`,
      correct: isCorrect(question) === true,
    });
  });

  return graded;
}
