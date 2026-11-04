import type { Question, PaperSection, ShortQuestion } from "../types/paper";

import { isAnswered } from "./questionState";
import { highlightList } from "./userAnswer";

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

/** Every accepted spelling of a short answer, normalized in one place. */
function acceptedKeys(question: ShortQuestion): string[] {
  return [question.correctAnswer, ...(question.accept ?? [])].map(normalize);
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

    case "multi": {
      if (!Array.isArray(answer)) return false;

      const picked = [...new Set(answer.filter((v) => typeof v === "number"))].sort(
        (a, b) => a - b
      );
      const expected = [...new Set(question.correctAnswers)].sort((a, b) => a - b);

      return (
        picked.length === expected.length &&
        expected.every((value, index) => value === picked[index])
      );
    }

    case "truefalse":
      return answer === true || answer === false
        ? answer === question.correctAnswer
        : false;

    case "short":
      return typeof answer === "string" && answer.trim()
        ? acceptedKeys(question).includes(normalize(answer))
        : false;

    case "error-highlight": {
      const picked = highlightList(answer) ?? [];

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
  /** `paperId:sectionId:questionId` — unique within a paper and stable across runs. */
  key: string;
  correct: boolean;
};

/**
 * Every answered question in one section, with its verdict.
 *
 * The section id is part of the key because question ids are only unique
 * *within* a section — every section numbers its tasks from `1.1`. Without it,
 * getting Listening 1.1 right would mark Reading 1.1 as solved and pay for one
 * answer twice.
 */
export function gradeSection(
  paperId: string,
  section: PaperSection
): GradedAnswer[] {
  const graded: GradedAnswer[] = [];

  section.questions.forEach((question) => {
    if (question.type === "none") return;
    if (!isAnswered(question)) return;

    graded.push({
      key: `${paperId}:${section.id}:${question.id}`,
      correct: isCorrect(question) === true,
    });
  });

  return graded;
}
