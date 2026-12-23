import type { ShortQuestion, TrueFalseQuestion } from "../types/paper.ts";

const clean = (text: string | undefined) => (text ?? "").replace(/\r\n/g, "\n");

const lines = (text: string | undefined) =>
  clean(text)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** Number carried by the question id ("1.7" → 7). */
const idNumber = (id: string) => Number(id.split(".").pop());

/**
 * The numbered line that belongs to this question. Prompts repeat earlier lines
 * as context (and the line-correction task reprints the whole passage), so the
 * line is matched by its number rather than by position.
 */
export function numberedText(prompt: string | undefined, number: number): string {
  let fallback = "";

  for (const line of lines(prompt)) {
    const match = line.match(/^(?:->\s*)?(\d{1,2})\.\s+(.+)$/);
    if (!match) continue;

    if (Number(match[1]) === number) return match[2];

    // "00." and "0." are worked examples, never the item itself.
    if (!fallback && Number(match[1]) > 0) fallback = match[2];
  }

  return fallback;
}

export type TrueFalseRow = { question: TrueFalseQuestion; statement: string };

export function trueFalseRows(items: TrueFalseQuestion[]): TrueFalseRow[] {
  return items.map((question) => ({
    question,
    statement: numberedText(question.prompt, idNumber(question.id)),
  }));
}

/* ------------------------------------------------------------------ */
/* Shared                                                              */
/* ------------------------------------------------------------------ */

/** The "| …" instruction lines, reflowed into one paragraph per run. */
export function taskInstructions(prompt: string | undefined): string[] {
  const collected: string[] = [];

  for (const line of clean(prompt).split("\n")) {
    const trimmed = line.trim();

    if (!trimmed.startsWith("|")) continue;

    collected.push(trimmed.replace(/^\|\s?/, ""));
  }

  return collected.length > 0 ? [collected.join(" ")] : [];
}

/* ------------------------------------------------------------------ */
/* Task 1 — line correction ("The King's Speech")                      */
/* ------------------------------------------------------------------ */

export type CorrectionRow = {
  question: ShortQuestion;
  number: number;
  text: string;
};

/**
 * Each prompt repeats the passage up to its own line, so the last prompt holds
 * every line — one request instead of fifteen near-identical ones.
 */
export function correctionRows(items: ShortQuestion[]): CorrectionRow[] {
  const lead = items[0];
  const last = items[items.length - 1];
  const raw = clean(lead?.context ?? last?.prompt);
  const body = raw.split("\n");
  const heading = body.findIndex((line) => /^#\s+/.test(line.trim()));

  const textByNumber = new Map<number, string>();

  body.slice(heading === -1 ? 0 : heading + 1).forEach((line) => {
    const match = line.trim().match(/^(?:->\s*)?(\d{1,2})\.\s+(.+)$/);
    if (!match) return;

    const number = Number(match[1]);
    if (number > 0 && !textByNumber.has(number)) {
      textByNumber.set(number, match[2]);
    }
  });

  return items
    .map((question) => {
      const number = idNumber(question.id);

      return { question, number, text: textByNumber.get(number) ?? "" };
    })
    .filter((row) => row.text !== "");
}

/** The worked examples ("0." / "00.") shown above the table. */
export function correctionExamples(
  prompt: string | undefined
): Array<{ text: string; answer: string }> {
  const rows = lines(prompt);
  const examples: Array<{ text: string; answer: string }> = [];

  rows.forEach((line, index) => {
    const match = line.match(/^0{1,2}\.\s+(.+)$/);
    if (!match) return;

    const answer = rows[index + 1]?.match(/^Answer:\s*"([^"]+)"/)?.[1] ?? "";

    examples.push({ text: match[1], answer });
  });

  return examples;
}

/* ------------------------------------------------------------------ */
/* Task 2 — sentence transformation                                    */
/* ------------------------------------------------------------------ */

export type TransformationRow = {
  question: ShortQuestion;
  number: number;
  original: string;
  cue: string;
  /** Target sentence with the blank run left in place. */
  target: string;
  words?: number;
  comment?: string;
};

type TransformationParts = {
  original: string;
  cue: string;
  target: string;
  words?: number;
  comment?: string;
};

/**
 * Reads the "1. original / [cue] / target with ___" block. Everything before
 * the numbered line is the shared instruction and the worked example.
 */
function parseTransformation(
  prompt: string | undefined,
  number: number
): TransformationParts | null {
  const rows = lines(prompt);
  const start = rows.findIndex((line) => {
    const match = line.match(/^(\d{1,2})\.\s+/);
    return match !== null && Number(match[1]) === number;
  });

  if (start === -1) return null;

  const original = rows[start].replace(/^\d{1,2}\.\s+/, "");
  let cue = "";
  let target = "";
  let words: number | undefined;
  let comment: string | undefined;

  for (let index = start + 1; index < rows.length; index += 1) {
    const line = rows[index];

    if (/^Comment\s*:/i.test(line)) {
      comment = line.replace(/^Comment\s*:\s*/i, "");
      continue;
    }

    if (!cue) {
      const bracket = line.match(/^\[([^\]]+)\]$/);
      if (bracket) {
        cue = bracket[1];
        continue;
      }
    }

    if (!target && /_{2,}/.test(line)) {
      const count = line.match(/\((\d+)\s*words?\)/i);
      if (count) words = Number(count[1]);

      target = line.replace(/\s*\(\d+\s*words?\)\s*$/i, "").trim();
      continue;
    }
  }

  if (!original || !cue || !target) return null;

  return { original, cue, target, words, comment };
}

export function transformationRows(items: ShortQuestion[]): TransformationRow[] {
  return items.flatMap((question) => {
    const number = idNumber(question.id);
    const parts = parseTransformation(question.prompt, number);

    return parts ? [{ question, number, ...parts }] : [];
  });
}

/** The worked example ("0. The pool isn't deep enough… [too]") once per page. */
export function transformationExample(
  prompt: string | undefined
): { original: string; cue: string; target: string } | null {
  const rows = lines(prompt);
  const start = rows.findIndex((line) => /^(?:Example:\s*)?0\.\s+/.test(line));

  if (start === -1) return null;

  const original = rows[start].replace(/^(?:Example:\s*)?0\.\s+/, "");
  const cue = rows[start + 1]?.match(/^\[([^\]]+)\]$/)?.[1] ?? "";
  const raw = rows[start + 2] ?? "";

  if (!cue || !raw) return null;

  return {
    original,
    cue,
    target: raw.replace(/<([^>]+)>/g, "$1"),
  };
}

/* ------------------------------------------------------------------ */
/* Task 3 — word formation                                             */
/* ------------------------------------------------------------------ */

export type GapRow = { number: number; question?: ShortQuestion; cue: string };

export type WordFormationTask = {
  instructions: string[];
  /** Passage title ("Five horror film clichés"), when the text carries one. */
  title?: string;
  /** Passage with `(n) ____` markers and cue words stripped. */
  passage: string;
  gaps: GapRow[];
  example?: { sentence: string; cue: string; answer: string };
};

export function wordFormationTask(items: ShortQuestion[]): WordFormationTask {
  const lead = items[0];
  const raw = clean(lead?.context || items[items.length - 1]?.prompt);
  const rows = raw.split("\n");

  const answerIndex = rows.findIndex((line) => /^Answer:\s*"/.test(line.trim()));

  const exampleLine = rows
    .slice(0, Math.max(answerIndex, 0))
    .reverse()
    .find((line) => /\(\d\)\s*_+/.test(line));

  const exampleCue = exampleLine?.match(/\[([^\]]+)\]\s*$/)?.[1];
  const exampleAnswer = rows[answerIndex]?.match(/"([^"]+)"/)?.[1];

  /**
   * The passage is every line of the shared context that is not the instruction
   * block and not the worked example ("0. … (0) ____ [CUE]" plus its Answer
   * line). The heading above it stays: it is the passage's title.
   */
  const exampleStart = rows.findIndex((line) => /^0{1,2}\.\s+/.test(line.trim()));

  const body = rows.filter((line, index) => {
    const trimmed = line.trim();

    if (/^\s*[|<]/.test(line)) return false;
    if (/^Answer:\s*"/i.test(trimmed)) return false;
    if (exampleStart !== -1 && index >= exampleStart && index <= answerIndex) {
      return false;
    }

    return true;
  });

  /**
   * A leading "# Title" line names the passage. It is lifted out so the
   * renderer can print it as a heading rather than as the first line of body
   * text; everything after it is the text with its gaps.
   */
  const heading = body.find((line) => /^#{1,2}\s+/.test(line.trim()));
  const title = heading?.trim().replace(/^#{1,2}\s+/, "");

  const passage = body
    .filter((line) => line !== heading)
    .map((line) => line.replace(/^#{1,2}\s+/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const gaps: GapRow[] = items.map((question) => {
    // Each prompt keeps only its own cue, at the very end — the example block
    // above it uses a bracket too, so take the last one in the prompt.
    const brackets = [...clean(question.prompt).matchAll(/\[([^\]]+)\]/g)];

    return {
      number: idNumber(question.id),
      question,
      cue: brackets[brackets.length - 1]?.[1] ?? "",
    };
  });

  return {
    instructions: taskInstructions(items[0]?.prompt),
    title,
    passage,
    gaps,
    example:
      exampleLine && exampleCue && exampleAnswer
        ? {
            sentence: exampleLine
              .replace(/\s*\[[^\]]+\]\s*$/, "")
              .replace(/\(\d+\)\s*_{2,}/g, "____")
              .trim(),
            cue: exampleCue,
            answer: exampleAnswer,
          }
        : undefined,
  };
}

/* ------------------------------------------------------------------ */
/* Task 4 — matching (items 1–10 to phenomena A–N)                     */
/* ------------------------------------------------------------------ */

export type MatchRow = { question: ShortQuestion; number: number; label: string };

/** The A)–N) bank of a passage/bank block, in order. */
export function bankOptions(
  text: string | undefined
): Array<{ letter: string; text: string }> {
  const items: Array<{ letter: string; text: string }> = [];

  for (const line of lines(text)) {
    const match = line.match(/^([A-P])\)\s+(.+)$/);

    if (match && !items.some((item) => item.letter === match[1])) {
      items.push({ letter: match[1], text: match[2] });
    }
  }

  return items;
}

/**
 * Rows of a matching task. The item name may sit in the question's own prompt
 * ("1. Greenwich") or in the shared numbered list in `context`; reading gaps
 * have neither, so their rows carry just a number.
 */
export function matchRows(items: ShortQuestion[]): MatchRow[] {
  const lead = items[0];

  if (!lead) return [];

  const last = items[items.length - 1];
  const source = last.context ?? lead.context ?? "";
  const textByNumber = new Map<number, string>();

  lines(source).forEach((line) => {
    const match = line.match(/^(\d{1,2})\.\s+(.+)$/);
    if (!match) return;

    const number = Number(match[1]);
    if (number > 0 && !textByNumber.has(number)) {
      textByNumber.set(number, match[2]);
    }
  });

  return items.map((question) => {
    const number = idNumber(question.id);

    return {
      question,
      number,
      label: numberedText(question.prompt, number) || textByNumber.get(number) || "",
    };
  });
}

/* ------------------------------------------------------------------ */
/* Answer table — a list of prompts each answered in its own field      */
/* ------------------------------------------------------------------ */

export type TableRow = { question: ShortQuestion; number: number; label: string };

/**
 * The label of a table item is the last plain line of its prompt: the word to
 * give an antonym for ("danger"), or the line of a poem to finish. Its number
 * is the question id, shown in a separate column.
 */
export function tableRows(items: ShortQuestion[]): TableRow[] {
  return items.map((question) => {
    const label = lines(question.prompt)
      .filter((line) => !line.startsWith("|"))
      .pop() ?? "";

    return {
      question,
      number: idNumber(question.id),
      // The number is shown in its own column, so drop any "3. " prefix.
      label: label.replace(/^\d{1,2}\.\s+/, ""),
    };
  });
}

/* ------------------------------------------------------------------ */
/* Inline split helpers                                                */
/* ------------------------------------------------------------------ */

export type PassagePiece =
  | { kind: "text"; text: string }
  | { kind: "gap"; number: number };

/**
 * Split "(3) ____" markers out of a passage so inputs can sit inline.
 *
 * `(0) ____` is a worked example, not an answer field: leave it in the text
 * (the word-formation renderer prints its own example card above the passage)
 * so it cannot become a blank input with no answer slot behind it.
 */
export function splitGaps(passage: string): PassagePiece[] {
  const pieces: PassagePiece[] = [];
  const pattern = /\((\d{1,2})\)\s*_{2,}/g;

  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(passage)) !== null) {
    if (Number(match[1]) === 0) continue;

    if (match.index > cursor) {
      pieces.push({ kind: "text", text: passage.slice(cursor, match.index) });
    }

    pieces.push({ kind: "gap", number: Number(match[1]) });
    cursor = match.index + match[0].length;
  }

  if (cursor < passage.length) {
    pieces.push({ kind: "text", text: passage.slice(cursor) });
  }

  return pieces;
}

export type ClozePiece = { kind: "text"; text: string } | { kind: "gap" };

/** Split a "___ ___ ___" run out of a target sentence. */
export function splitCloze(target: string): ClozePiece[] {
  const pieces: ClozePiece[] = [];
  const pattern = /_{2,}(?:\s+_{2,})*/g;

  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(target)) !== null) {
    if (match.index > cursor) {
      pieces.push({ kind: "text", text: target.slice(cursor, match.index) });
    }

    pieces.push({ kind: "gap" });
    cursor = match.index + match[0].length;
  }

  if (cursor < target.length) {
    pieces.push({ kind: "text", text: target.slice(cursor) });
  }

  return pieces;
}

export { idNumber };
