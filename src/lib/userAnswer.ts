/**
 * Narrowing helper for `question.userAnswer`.
 *
 * `userAnswer` is `unknown`: every task type stores a different shape (a
 * number, a boolean, a string, a record of sub-answers, `{ highlights }`), and
 * a union would need widening with each new renderer. Readers narrow it before
 * use, and the highlight case was the same `Array.isArray(a?.highlights)`
 * expression in four files — so it lives here once.
 */

/**
 * Highlight indices from an error-highlight answer, or `null` when the answer
 * is not that shape at all.
 *
 * The distinction matters: `[]` means the student deliberately cleared their
 * selection, `null` means they have not answered yet and the prompt's initial
 * highlights should show. Returning `[]` for both would re-select the initial
 * words the moment they undid every choice.
 */
export function highlightList(answer: unknown): number[] | null {
  if (typeof answer !== "object" || answer === null) return null;

  const highlights = (answer as { highlights?: unknown }).highlights;

  if (!Array.isArray(highlights)) return null;

  return highlights.filter((value): value is number => typeof value === "number");
}
