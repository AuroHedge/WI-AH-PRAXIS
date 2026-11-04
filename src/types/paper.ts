export type BaseQuestion = {
  id: string;
  title: string;
  type: "mcq" | "short" | "long" | "truefalse" | "error-highlight" | "none";

  /**
   * Groups consecutive questions that belong to the same numbered exam task.
   * Questions sharing a `task` id are rendered as one page with a single list
   * of inputs (e.g. all ten TRUE/FALSE statements of Listening Task 1).
   */
  task?: string;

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

export type ShortQuestion = BaseQuestion & {
  type: "short";
  prompt?: string;
  correctAnswer: string;
  /**
   * Render as a grid of letter widgets instead of a text field — used by
   * tasks that say "enter the capital letter of the sentence you chose".
   */
  format?: "letters";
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

  title: string;

  year: number;
  level: string;

  duration: number; // fallback global timer

  sections: PaperSection[];
}