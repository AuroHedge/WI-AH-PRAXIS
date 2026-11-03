import type { PaperSection, Question } from "../types/paper.ts";

/**
 * A "step" is what the paper shows as one page.
 *
 * Most questions are their own step. Questions that carry the same `task` id
 * are collapsed into one step so a numbered exam task with ten short inputs
 * (TRUE/FALSE statements, cloze lines, a sentence-transformation set) is
 * answered on a single page instead of ten near-identical ones.
 */
export type QuestionStep = {
  /** Stable key for React and for bookmark storage. */
  key: string;
  questions: Question[];
  /** The question whose id/title is shown in the header and navigator tile. */
  lead: Question;
  /**
   * Label for the header and the navigator tile. A single question keeps its
   * own id ("2.7"); a whole task collapses to the task number ("1"), because
   * that is what the paper itself calls it.
   */
  rangeLabel: string;
  /** First question index in the section, so `goTo` can jump back. */
  startIndex: number;
  /** Last question index in the section (inclusive). */
  endIndex: number;
};

export function buildSteps(section: PaperSection): QuestionStep[] {
  const steps: QuestionStep[] = [];

  section.questions.forEach((question, index) => {
    const previous = steps[steps.length - 1];
    const groupable =
      Boolean(question.task) &&
      previous !== undefined &&
      previous.lead.task === question.task &&
      previous.endIndex === index - 1;

    if (groupable && previous) {
      previous.questions.push(question);
      previous.endIndex = index;
      previous.rangeLabel = taskNumber(previous.lead.id);
      return;
    }

    steps.push({
      key: question.task ?? question.id,
      questions: [question],
      lead: question,
      rangeLabel: question.task ? taskNumber(question.id) : question.id,
      startIndex: index,
      endIndex: index,
    });
  });

  return steps;
}

/**
 * "1.7" → "1": a whole task is referred to by its number, not by the range of
 * item ids it happens to own.
 */
function taskNumber(id: string) {
  return id.split(".")[0] || id;
}

/** Which step a section/question index belongs to. */
export function stepIndexFor(steps: QuestionStep[], questionIndex: number) {
  const index = steps.findIndex(
    (step) => questionIndex >= step.startIndex && questionIndex <= step.endIndex
  );

  return index === -1 ? 0 : index;
}

/** True when the step owns more than one question. */
export function isGrouped(step: QuestionStep): boolean {
  return step.questions.length > 1;
}

/**
 * Answers every question in a step at once. Grouped tasks submit a map of
 * `id → answer`; single questions just submit their own value.
 */
export function applyStepAnswer(
  section: PaperSection,
  step: QuestionStep,
  value: unknown
) {
  if (isGrouped(step) && value && typeof value === "object") {
    const answers = value as Record<string, unknown>;

    step.questions.forEach((question) => {
      const index = section.questions.indexOf(question);
      if (index === -1) return;
      if (!(question.id in answers)) return;

      section.questions[index].userAnswer = answers[question.id];
    });

    return;
  }

  step.questions.forEach((question) => {
    const index = section.questions.indexOf(question);
    if (index === -1) return;

    section.questions[index].userAnswer = value;
  });
}
