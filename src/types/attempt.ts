export interface PaperAttempt {
  id: string;

  paperId: string;

  startedAt: number;
  submittedAt?: number;

  paused: boolean;

  duration: number;
  remainingTime: number;

  currentSection: number;
  currentQuestion: number;

  bookmarked: string[];

  answers: Record<string, unknown>;

  submitted: boolean;

  score?: number;
  maxScore?: number;
}