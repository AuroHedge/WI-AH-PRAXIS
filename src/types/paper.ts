export type BaseQuestion = {
  id: number;
  title: string;
  type: "mcq" | "short" | "long" | "truefalse" | "error-highlight";

  userAnswer: any;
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
};

export type Question =
  | MCQQuestion
  | ShortQuestion
  | LongQuestion
  | TrueFalseQuestion
  | ErrorHighlightQuestion;
  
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