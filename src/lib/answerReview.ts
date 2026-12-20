import type { PaperSection, Question, ShortQuestion } from "../types/paper";
import type { AttemptResult } from "./attemptStore";

import { isCorrect } from "./grading";
import { extractSentence, tokenizeSentence } from "./questionPrompt";
import { highlightList } from "./userAnswer";

/**
 * Turning committed answers into text.
 *
 * Two surfaces need this and neither may guess: the review under the paper
 * (your answer beside the key) and the stored attempt history, which keeps only
 * strings. `correctAnswer` for an MCQ is an index, so "B" has to be resolved
 * here rather than in the view.
 */

const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N"];

/** The stored-value budget per answer; matches `attemptStore`. */
const MAX_GIVEN = 120;

/** Shown for a question the student left blank; stored that way in the attempt. */
export const EMPTY_ANSWER = "—";

const EMPTY = EMPTY_ANSWER;

function clip(value: string) {
  const clean = value.replace(/\s+/g, " ").trim();

  return clean.length > MAX_GIVEN ? `${clean.slice(0, MAX_GIVEN - 1)}…` : clean;
}

/** `2` → `B. option text`, so an index reads like the paper printed it. */
function optionLabel(question: Question, index: number) {
  const options =
    question.type === "mcq" || question.type === "multi"
      ? question.options
      : [];

  const letter = LETTERS[index] ?? String(index + 1);
  const text = options[index];

  return text ? `${letter}. ${text}` : letter;
}

/** Plain letters for the multi-select verdict ("C, E"). */
function letterList(indexes: number[]) {
  return [...indexes]
    .sort((a, b) => a - b)
    .map((index) => LETTERS[index] ?? String(index + 1))
    .join(", ");
}

/** The key line for a short answer, with every accepted spelling. */
function shortKey(question: ShortQuestion) {
  const seen = new Set<string>();

  return [question.correctAnswer, ...(question.accept ?? [])]
    .map((value) => value.trim())
    .filter((value) => {
      if (!value) return false;

      const key = value.toLowerCase();
      if (seen.has(key)) return false;

      seen.add(key);
      return true;
    })
    .join(" / ");
}

function highlighted(question: Question, indexes: number[]) {
  if (question.type !== "error-highlight") return "";

  const words = tokenizeSentence(extractSentence(question.prompt));

  return indexes
    .slice()
    .sort((a, b) => a - b)
    .map((index) => words[index] ?? "")
    .filter(Boolean)
    .join(" ");
}

/** What the student committed, as one line. */
export function givenText(question: Question): string {
  const answer = question.userAnswer;

  switch (question.type) {
    case "mcq":
      return typeof answer === "number"
        ? clip(optionLabel(question, answer))
        : EMPTY;

    case "multi":
      return Array.isArray(answer)
        ? letterList(answer.filter((value): value is number => typeof value === "number")) ||
            EMPTY
        : EMPTY;

    case "truefalse":
      return answer === true ? "TRUE" : answer === false ? "FALSE" : EMPTY;

    case "short":
    case "long":
      return typeof answer === "string" && answer.trim()
        ? clip(answer)
        : EMPTY;

    case "error-highlight": {
      const picked = highlightList(answer) ?? [];

      return picked.length ? clip(highlighted(question, picked)) || EMPTY : EMPTY;
    }

    default:
      return EMPTY;
  }
}

/** The key, or `null` for the Writing task, which has none. */
export function keyText(question: Question): string | null {
  switch (question.type) {
    case "mcq":
      return clip(optionLabel(question, question.correctAnswer));

    case "multi":
      return letterList(question.correctAnswers) || EMPTY;

    case "truefalse":
      return question.correctAnswer ? "TRUE" : "FALSE";

    case "short":
      return clip(shortKey(question)) || EMPTY;

    case "error-highlight":
      return clip(highlighted(question, question.correctHighlights)) || EMPTY;

    // Writing is effort only: there is nothing to compare against.
    default:
      return null;
  }
}

/**
 * Flatten a section into history rows.
 *
 * Unanswered questions are included: a mock you left half-blank is still a
 * result, and hiding the blanks would flatter the score. They simply carry
 * `correct: false` and an em dash for the given answer.
 */
export function collectResults(section: PaperSection): AttemptResult[] {
  return section.questions
    .filter((question) => question.type !== "none")
    .map((question) => {
      const key = keyText(question);
      const verdict = isCorrect(question);

      return {
        id: question.id,
        correct: verdict === undefined ? null : verdict,
        given: givenText(question),
        ...(key ? { key } : {}),
      };
    });
}
