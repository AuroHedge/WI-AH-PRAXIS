import type { Question, PaperSection } from "../types/paper";

import { isAnswered } from "./questionState";

/**
 * Answer checking.
 *
 * Every graded question carries its key in the content (`correctAnswer` /
 * `correctHighlights`), which is what makes the end-of-run check possible: the
 * whole paper can be graded at once, honestly, without persisting answers.
 *
 * Nothing here reports back to the student while the paper is open. Keys are
 * surfaced only by `components/CheckPanel`, after the run is checked.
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

export type GradedAnswer = {
  /** `paperId:questionId` — stable across runs, unique within one. */
  key: string;
  correct: boolean;
};

/** Every answered question in one section, with its verdict. */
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
