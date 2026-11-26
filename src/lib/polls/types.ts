/**
 * Poll types for the client.
 *
 * These mirror `server/polls.js` and `server/pollResults.js`. The server is the
 * authority — it re-validates every answer against the stored poll — so these
 * exist for typing and for the UI to know what to render, not for trust.
 */

export type QuestionType = "scale" | "boolean" | "text" | "single" | "multi";

type QuestionBase = {
  id: string;
  prompt: string;
};

export type ScaleQuestion = QuestionBase & {
  type: "scale";
  min: number;
  max: number;
};

export type BooleanQuestion = QuestionBase & {
  type: "boolean";
  trueLabel: string;
  falseLabel: string;
};

export type TextQuestion = QuestionBase & {
  type: "text";
  maxLength: number;
};

export type ChoiceQuestion = QuestionBase & {
  type: "single";
  options: string[];
};

export type MultiQuestion = QuestionBase & {
  type: "multi";
  options: string[];
  maxChoices: number;
};

export type PollQuestion =
  | ScaleQuestion
  | BooleanQuestion
  | TextQuestion
  | ChoiceQuestion
  | MultiQuestion;

export type Poll = {
  id: string;
  title: string;
  intro: string;
  createdAt: number;
  closedAt: number | null;
  /** `null` means every account; an array means those accounts only. */
  audience: string[] | null;
  questions: PollQuestion[];
};

/** A stored answer map: question id → the value for that question's type. */
export type PollAnswers = Record<string, string | number | boolean | string[]>;

/** The list item the student sees: enough to show progress without a fetch. */
export type PollSummary = {
  id: string;
  title: string;
  intro: string;
  createdAt: number;
  questions: number;
  answered: number;
};

/** The admin's list: response counts, not the responses themselves. */
export type AdminPollSummary = {
  id: string;
  title: string;
  createdAt: number;
  closedAt: number | null;
  questions: number;
  audience: string[] | null;
  audienceSize: number | null;
  responses: number;
};

export type PollScaleResult = {
  id: string;
  type: "scale";
  prompt: string;
  answered: number;
  min: number;
  max: number;
  /** One key per point on the scale, including zeros. */
  counts: Record<string, number>;
  mean: number | null;
};

export type PollBooleanResult = {
  id: string;
  type: "boolean";
  prompt: string;
  answered: number;
  trueLabel: string;
  falseLabel: string;
  yes: number;
  no: number;
  share: number | null;
};

export type PollTextResult = {
  id: string;
  type: "text";
  prompt: string;
  answered: number;
  items: Array<{ text: string; at: number; username?: string }>;
};

export type PollChoiceResult = {
  id: string;
  type: "single" | "multi";
  prompt: string;
  answered: number;
  options: Array<{ option: string; count: number }>;
  maxChoices: number;
};

export type PollQuestionResult =
  | PollScaleResult
  | PollBooleanResult
  | PollTextResult
  | PollChoiceResult;

export type PollResults = {
  id: string;
  title: string;
  intro: string;
  createdAt: number;
  closedAt: number | null;
  audience: string[] | null;
  audienceSize: number | null;
  respondents: number;
  completed: number;
  finished: number;
  questions: PollQuestionResult[];
  who?: Array<{ username: string; answered: number; total: number; at: number }>;
};

/** The composer's working shape, before the server assigns ids. */
export type DraftQuestion = {
  type: QuestionType;
  prompt: string;
  min?: number;
  max?: number;
  trueLabel?: string;
  falseLabel?: string;
  maxLength?: number;
  options?: string[];
  maxChoices?: number;
};
