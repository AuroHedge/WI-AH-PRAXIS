import type { Paper } from "../types/paper";
import type { PaperAttempt } from "../types/attempt";

export default function createAttempt(
  paper: Paper
): PaperAttempt {

  return {

    id: crypto.randomUUID(),

    paperId: paper.id,

    startedAt: Date.now(),

    duration: paper.duration * 60,

    remainingTime: paper.duration * 60,

    paused: false,

    currentSection: 0,

    currentQuestion: 0,

    answers: {},

    bookmarked: [],

    submitted: false

  };

}