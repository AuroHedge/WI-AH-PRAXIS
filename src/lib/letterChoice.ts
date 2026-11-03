import type { ShortQuestion } from "../types/paper.ts";

const FALLBACK_LETTERS = ["A", "B", "C", "D"];

/**
 * Tasks that ask for "the capital letter of the sentence you chose" (A–K)
 * are really multiple choice: the sentence bank becomes a grid of selectable
 * cards instead of a plain list plus a text field.
 */
export function isLetterChoice(question: ShortQuestion): boolean {
  if (question.format === "letters") return true;

  const correct = question.correctAnswer?.trim().toUpperCase() ?? "";

  return (
    /^[A-K]$/.test(correct) && /enter the capital letter/i.test(question.prompt ?? "")
  );
}

/** The A)–K) sentence bank of a prompt, in order. */
export function letterOptions(
  question: ShortQuestion
): Array<{ letter: string; text: string }> {
  const items: Array<{ letter: string; text: string }> = [];
  const lines = (question.prompt ?? "").replace(/\r\n/g, "\n").split("\n");

  for (const line of lines) {
    const match = line.trim().match(/^([A-K])\)\s+(.+)$/);

    if (match && !items.some((item) => item.letter === match[1])) {
      items.push({ letter: match[1], text: match[2] });
    }
  }

  if (items.length > 0) return items;

  const correct = question.correctAnswer?.trim().toUpperCase();

  if (correct && /^[A-K]$/.test(correct)) {
    return FALLBACK_LETTERS.map((letter) => ({ letter, text: "" }));
  }

  return [];
}
