export interface Question {
  id: number;
  title: string;
  type: "mcq" | "truefalse" | "short" | "long" | "error-highlight";

  options?: string[];

  // 👇 correct answer system
  correctAnswer?: any;

  // for highlight questions
  correctHighlights?: number[];

  userAnswer?: any;
}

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