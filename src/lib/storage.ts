import type { PaperAttempt } from "../types/attempt";

export interface PaperAttempt {
  id: string;

  paperId: string;

  startedAt: number;
  submittedAt?: number;

  duration: number;
  pausedTime: number;

  paused: boolean;

  currentSection: number;
  currentQuestion: number;

  bookmarked: string[];

  answers: Record<string, any>;

  submitted: boolean;

  score?: number;
  maxScore?: number;
}

export function loadProgress(paperId: string): PaperProgress | null {
  const raw = localStorage.getItem(`paper-${paperId}`);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveProgress(
  paperId: string,
  data: PaperProgress
) {
  localStorage.setItem(
    `paper-${paperId}`,
    JSON.stringify(data)
  );
}

export function saveAttempt(attempt: PaperAttempt) {
    localStorage.setItem(
        `attempt-${attempt.id}`,
        JSON.stringify(attempt)
    );
}

export function loadAttempt(id: string) {
    const raw = localStorage.getItem(`attempt-${id}`);

    return raw
        ? JSON.parse(raw)
        : null;
}

export function getPaperAttempts(
  paperId: string
) {
  const ids =
    JSON.parse(
      localStorage.getItem(`paper-${paperId}-attempts`) ?? "[]"
    );

  return ids
    .map(loadAttempt)
    .filter(Boolean);
}

export function registerAttempt(
  paperId: string,
  id: string
) {
  const attempts =
    JSON.parse(
      localStorage.getItem(`paper-${paperId}-attempts`) ?? "[]"
    );

  attempts.push(id);

  localStorage.setItem(
    `paper-${paperId}-attempts`,
    JSON.stringify(attempts)
  );
}