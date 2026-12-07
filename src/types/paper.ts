export type BaseQuestion = {
  id: string;
  title: string;
  type:
    | "mcq"
    | "multi"
    | "short"
    | "long"
    | "truefalse"
    | "error-highlight"
    | "none";

  /**
   * Groups consecutive questions that belong to the same numbered exam task.
   * Questions sharing a `task` id are rendered as one page with a single list
   * of inputs (e.g. all ten TRUE/FALSE statements of Listening Task 1).
   */
  task?: string;

  /**
   * Shared material printed once above a grouped task: a reading passage, a
   * sentence bank, the box of words for a gap fill. Lives on the first question
   * of the group; every item still carries its own prompt.
   */
  context?: string;

  /**
   * Whatever the task renderer stores: a string, a number, a boolean, a map of
   * sub-answers or `{ highlights }`. `unknown` on purpose — every reader narrows
   * it with `typeof` / `Array.isArray` before use, and a union here would have
   * to be widened by each new task type.
   */
  userAnswer: unknown;
};

export type MCQQuestion = BaseQuestion & {
  type: "mcq";
  prompt?: string;
  options: string[];
  correctAnswer: number;
};

/**
 * "Mark all the people who …" — several options are right at once.
 *
 * The key is a set, so the verdict is all-or-nothing: the selection has to
 * match exactly. Partial credit would need a points model the paper does not
 * have (every other item is worth one question), and silently rounding a
 * half-right set to "correct" would flatter the score.
 */
export type MultiQuestion = BaseQuestion & {
  type: "multi";
  prompt?: string;
  options: string[];
  correctAnswers: number[];
};

export type ShortQuestion = BaseQuestion & {
  type: "short";
  prompt?: string;
  correctAnswer: string;
  /**
   * Other spellings/wording the official key also accepts, e.g. "psychopath" /
   * "psycho" or "went on to become" / "went on to be". Grading accepts any of
   * them; the key panel prints them joined with " / ".
   */
  accept?: string[];
  /**
   * How to render a grouped set of short answers:
   *
   *   "letters" a grid of A–K sentence cards (choose the sentence for a gap);
   *   "table"   numbered prompt | input rows (antonyms, poem lines);
   *   "match"   items 1–10 pick a letter from a shared A–N bank.
   */
  format?: "letters" | "table" | "match";
};

export type LongQuestion = BaseQuestion & {
  type: "long";
  prompt?: string;
};

export type TrueFalseQuestion = BaseQuestion & {
  type: "truefalse";
  prompt?: string;
  correctAnswer: boolean;
};

export type ErrorHighlightQuestion = BaseQuestion & {
  type: "error-highlight";
  prompt?: string;
  correctHighlights: number[];
  userHighlights?: number[];
};

export type NoQuestion = BaseQuestion & {
  type: "none";
  prompt?: string
}

export type Question =
  | MCQQuestion
  | MultiQuestion
  | ShortQuestion
  | LongQuestion
  | TrueFalseQuestion
  | ErrorHighlightQuestion
  | NoQuestion;

export interface PaperSection {
  id: string;
  title: string;

  duration?: number; // 👈 SECTION TIMER (optional override)

  questions: Question[];
}

export interface Paper {
  id: string;

  /**
   * Ids this paper was stored under before the library grew. Saved progress and
   * attempt history written under an old id must still resolve, so lookups walk
   * this list too.
   */
  legacyIds?: string[];

  title: string;

  year: number;
  level: string;

  duration: number; // fallback global timer

  /**
   * The official task paper as a branded PDF, shipped under
   * `public/papers/<id>.pdf` and served as a static file. Set only for papers
   * whose source document we actually hold — the download control is rendered
   * from this flag, so a paper without one has no link rather than a dead one.
   */
  taskPdf?: boolean;

  sections: PaperSection[];
}