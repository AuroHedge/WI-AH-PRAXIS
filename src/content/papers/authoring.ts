import type {
  LongQuestion,
  MCQQuestion,
  MultiQuestion,
  NoQuestion,
  ShortQuestion,
  TrueFalseQuestion,
} from "../../types/paper";

/**
 * Small builders for the paper files.
 *
 * A municipal paper numbers every item by hand ("1.1", "2.6", "3.12"), repeats
 * one instruction over a whole task and shares a passage between a dozen
 * questions. Writing the objects out in full makes those three facts easy to
 * get out of sync, so each builder takes the task once and produces the whole
 * run of items.
 *
 * Conventions the renderers rely on:
 *
 *   - the instruction lines live in the *first* item's prompt, marked with "|";
 *   - every item of a grouped task shares one `task` id, which is what puts
 *     them on a single page;
 *   - `context` is the reading passage, sentence bank or word box, printed once
 *     by `TaskContext`;
 *   - the item's own number in its prompt matches the last segment of its id,
 *     because `numberedText` looks the line up by that number.
 */
export type Group = {
  /** First segment of every id: "2.6" → "2". */
  prefix: string;
  /** Shared task id. Defaults to the prefix. */
  task?: string;
  /** Navigator title, before "- Item N". */
  title: string;
  /** Instruction paragraphs, without the "|" marker. */
  instructions?: string;
  /** Passage / bank / word box, printed once. */
  context?: string;
  /** Listening tasks show one audio slot above the items. */
  audio?: boolean;
  /**
   * Track id under `public/listening`, e.g. "municipal-2025/listening-1" — the
   * `.mp3` is appended by `listeningFileUrl()`.
   * Implies `audio`. Omit it while the recording does not exist yet: the slot
   * then renders a calm "not added" card instead of a dead player.
   */
  audioFile?: string;  /** First item number, when the source does not start at 1. */
  start?: number;
};

const numberAt = (group: Group, index: number) => (group.start ?? 1) + index;

const idAt = (group: Group, index: number) =>
  `${group.prefix}.${numberAt(group, index)}`;

const titleAt = (group: Group, index: number) =>
  `${group.title} - Item ${numberAt(group, index)}`;

function promptAt(group: Group, index: number, body?: string) {
  const parts: string[] = [];

  if (index === 0) {
    const instructions = group.instructions
      ?.split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    if (instructions?.length) {
      parts.push(instructions.map((line) => `| ${line}`).join("\n"));
    }

    if (group.audioFile) {
      parts.push(`<audiofile ${group.audioFile}>`);
    } else if (group.audio) {
      parts.push("<audiofile>");
    }
  }

  if (body) parts.push(`${numberAt(group, index)}. ${body}`);

  return parts.join("\n\n");
}

/** A TRUE/FALSE run, e.g. "decide whether the statements are TRUE or FALSE". */
export function trueFalse(
  group: Group,
  items: Array<{ text: string; answer: boolean }>
): TrueFalseQuestion[] {
  return items.map((item, index) => ({
    id: idAt(group, index),
    task: group.task ?? group.prefix,
    title: titleAt(group, index),
    context: group.context,
    prompt: promptAt(group, index, item.text),
    type: "truefalse",
    correctAnswer: item.answer,
    userAnswer: null,
  }));
}

/** A multiple-choice run. Leave `stem` out inside a gapped passage. */
export function choices(
  group: Group,
  items: Array<{ stem?: string; options: string[]; answer: number }>
): MCQQuestion[] {
  return items.map((item, index) => ({
    id: idAt(group, index),
    task: group.task ?? group.prefix,
    title: titleAt(group, index),
    context: group.context,
    prompt: promptAt(group, index, item.stem),
    type: "mcq",
    options: item.options,
    correctAnswer: item.answer,
    userAnswer: null,
  }));
}

/** "Mark all the people that …" — graded as an exact set. */
export function checkboxes(
  base: { id: string; title: string; prompt: string; context?: string },
  options: string[],
  answers: number[]
): MultiQuestion {
  return {
    id: base.id,
    title: base.title,
    context: base.context,
    prompt: base.prompt,
    type: "multi",
    options,
    correctAnswers: [...answers].sort((a, b) => a - b),
    userAnswer: null,
  };
}

/** A run of one-line answers: reading gaps, sentence cards, matching items. */
export function blanks(
  group: Group,
  items: Array<{
    label?: string;
    answer: string;
    accept?: string[];
    /** "letters" | "table" | "match" — picks the grouped layout. */
    format?: ShortQuestion["format"];
  }>
): ShortQuestion[] {
  return items.map((item, index) => ({
    id: idAt(group, index),
    task: group.task ?? group.prefix,
    title: titleAt(group, index),
    context: group.context,
    prompt: promptAt(group, index, item.label),
    type: "short",
    format: item.format,
    correctAnswer: item.answer,
    accept: item.accept,
    userAnswer: null,
  }));
}

/** Table layout ("danger → ?", the -ation poem). */
export function table(
  group: Group,
  items: Array<{ label: string; answer: string; accept?: string[] }>
): ShortQuestion[] {
  return blanks(
    group,
    items.map((item) => ({ ...item, format: "table" as const }))
  );
}

/** Matching layout: each row picks a letter from the A–N bank in `context`. */
export function matching(
  group: Group,
  items: Array<{ label?: string; answer: string }>
): ShortQuestion[] {
  return blanks(
    group,
    items.map((item) => ({ ...item, format: "match" as const }))
  );
}

/** Line correction: a good line is "V", a bad one loses the extra word. */
export function correction(
  group: Group,
  items: Array<{ text: string; answer: string }>,
  examples: Array<{ text: string; answer: string }> = []
): ShortQuestion[] {
  const numbered = items
    .map((item, index) => `${numberAt(group, index)}. ${item.text}`)
    .join("\n");

  const context = [group.context, numbered].filter(Boolean).join("\n\n");

  const exampleBlock = examples
    .map(
      (example, index) =>
        `${index === 0 ? "0" : "00"}. ${example.text}\nAnswer: "${example.answer}"`
    )
    .join("\n");

  const instructions =
    group.instructions
      ?.split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `| ${line}`)
      .join("\n") ?? "";

  const lead = [instructions, exampleBlock].filter(Boolean).join("\n\n");

  return items.map((item, index) => ({
    id: idAt(group, index),
    task: group.task ?? group.prefix,
    title: titleAt(group, index),
    context,
    prompt:
      index === 0
        ? [lead, `${numberAt(group, 0)}. ${item.text}`].filter(Boolean).join("\n\n")
        : `${numberAt(group, index)}. ${item.text}`,
    type: "short",
    correctAnswer: item.answer,
    userAnswer: null,
  }));
}

/** "Complete the second sentence…" — one block per item, plus one example. */
export function transformations(
  group: Group & { example?: { original: string; cue: string; target: string } },
  items: Array<{
    original: string;
    cue: string;
    target: string;
    answer: string;
    accept?: string[];
    words?: number;
  }>
): ShortQuestion[] {
  const example = group.example
    ? `Example: 0. ${group.example.original}\n[${group.example.cue}]\n${group.example.target}`
    : "";

  const instructions =
    group.instructions
      ?.split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `| ${line}`)
      .join("\n") ?? "";

  return items.map((item, index) => {
    const block = [
      `${numberAt(group, index)}. ${item.original}`,
      `[${item.cue}]`,
      item.words ? `${item.target} (${item.words} words)` : item.target,
    ].join("\n");

    return {
      id: idAt(group, index),
      task: group.task ?? group.prefix,
      title: titleAt(group, index),
      context: group.context,
      prompt:
        index === 0
          ? [instructions, example, block].filter(Boolean).join("\n\n")
          : block,
      type: "short",
      correctAnswer: item.answer,
      accept: item.accept,
      userAnswer: null,
    };
  });
}

/** Word formation: one cue per gap, the gapped passage shared as context. */
export function wordFormation(
  group: Group & {
    /** Worked example printed above the passage, e.g. "(0) ____ (SPECIFY)". */
    example?: { sentence: string; cue: string; answer: string };
  },
  items: Array<{ cue: string; answer: string; accept?: string[] }>
): ShortQuestion[] {
  const example = group.example
    ? `0. ${group.example.sentence} [${group.example.cue}]\nAnswer: "${group.example.answer}"`
    : "";

  const context = [group.context, example].filter(Boolean).join("\n\n");

  const instructions =
    group.instructions
      ?.split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `| ${line}`)
      .join("\n") ?? "";

  return items.map((item, index) => ({
    id: idAt(group, index),
    task: group.task ?? group.prefix,
    title: titleAt(group, index),
    context,
    prompt: index === 0
      ? [instructions, item.cue ? `[${item.cue}]` : ""].filter(Boolean).join("\n\n")
      : item.cue
        ? `[${item.cue}]`
        : "",
    type: "short",
    correctAnswer: item.answer,
    accept: item.accept,
    userAnswer: null,
  }));
}

/** The "you may earn up to N points" card that opens a section. */
export function intro(id: string, title: string, prompt: string): NoQuestion {
  return { id, title, prompt, type: "none", userAnswer: true };
}

/** Writing: no key, graded by hand. */
export function writing(id: string, title: string, prompt: string): LongQuestion {
  return { id, title, prompt, type: "long", userAnswer: null };
}
