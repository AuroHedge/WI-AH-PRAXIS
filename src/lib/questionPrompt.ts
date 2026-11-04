/**
 * The paper content is authored in a light markup:
 *
 *   | paragraph of task instructions
 *   # Big heading
 *   ## Small heading
 *   A) … / B) …      option or sentence bank
 *   1. …             numbered item
 *   -> …             explanation / alternative
 *   <audiofile>      audio slot (no track named yet)
 *   <audiofile path> listening track, relative to DATA_DIR/listening
 *
 * The exam UI should never show those markers as raw text, so the prompt is
 * parsed into blocks here and rendered by `QuestionPrompt`.
 */

export type PromptBlock =
  | { kind: "instruction"; text: string }
  | { kind: "heading"; text: string; sub: boolean }
  | { kind: "audio"; file: string | null }
  | { kind: "item"; text: string }
  | { kind: "bank"; items: Array<{ letter: string; text: string }> }
  | { kind: "list"; items: string[] }
  | { kind: "rule" }
  | { kind: "note"; text: string }
  | { kind: "paragraph"; text: string };

type ParseOptions = {
  /** Drop the trailing A)–K) list — used when the options render as buttons. */
  stripOptions?: boolean;
  /** Drop every A)–K) bank anywhere in the prompt. */
  stripBank?: boolean;
  /** Drop a block with exactly this text. */
  omitText?: string;
  /** Drop "Enter the capital letter…" lines — the widget says it already. */
  stripLetterPrompt?: boolean;
};

const isLetterOption = (line: string) => /^[A-N]\)\s*/.test(line);
const isNumberedItem = (line: string) => /^\d+\.\s*/.test(line);

export function parsePrompt(
  prompt: string | undefined,
  { stripOptions = false, stripBank = false, omitText, stripLetterPrompt = false }: ParseOptions = {}
): PromptBlock[] {
  const lines = (prompt ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd());

  const blocks: PromptBlock[] = [];

  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    const audio = /^<audiofile(?:\s+(.+?))?>$/i.exec(trimmed);

    if (audio) {
      // `<audiofile>` alone keeps the slot and asks for a file; a named track
      // (`<audiofile listening-1.mp3>`) resolves against the audio library.
      blocks.push({ kind: "audio", file: audio[1]?.trim() || null });
      index += 1;
      continue;
    }

    if (trimmed.startsWith("|")) {
      const collected: string[] = [];

      while (index < lines.length && lines[index].trim().startsWith("|")) {
        collected.push(lines[index].trim().replace(/^\|\s?/, ""));
        index += 1;
      }

      blocks.push({ kind: "instruction", text: collected.join(" ") });
      continue;
    }

    if (trimmed.startsWith("## ")) {
      blocks.push({ kind: "heading", text: trimmed.slice(3).trim(), sub: true });
      index += 1;
      continue;
    }

    if (trimmed.startsWith("# ")) {
      blocks.push({ kind: "heading", text: trimmed.slice(2).trim(), sub: false });
      index += 1;
      continue;
    }

    if (/^(Example|Comment)\s*:/i.test(trimmed)) {
      blocks.push({ kind: "note", text: trimmed });
      index += 1;
      continue;
    }

    if (/^_{3,}$|^-{3,}$/.test(trimmed)) {
      blocks.push({ kind: "rule" });
      index += 1;
      continue;
    }

    if (trimmed.startsWith("•")) {
      const items: string[] = [];

      while (index < lines.length && lines[index].trim().startsWith("•")) {
        items.push(lines[index].trim().replace(/^•\s*/, ""));
        index += 1;
      }

      blocks.push({ kind: "list", items });
      continue;
    }

    if (isLetterOption(trimmed)) {
      const items: Array<{ letter: string; text: string }> = [];

      while (index < lines.length && isLetterOption(lines[index].trim())) {
        const line = lines[index].trim();
        const match = line.match(/^([A-N])\)\s*/);

        items.push({
          letter: match ? match[1] : "",
          text: line.replace(/^[A-N]\)\s*/, ""),
        });
        index += 1;
      }

      blocks.push({ kind: "bank", items });
      continue;
    }

    if (isNumberedItem(trimmed) || /^->\s*/.test(trimmed)) {
      blocks.push({
        kind: "item",
        text: trimmed.replace(/^->\s*/, ""),
      });
      index += 1;
      continue;
    }

    blocks.push({
      kind: "paragraph",
      text: trimmed.replace(/^\s+/, ""),
    });
    index += 1;
  }

  let result = blocks;

  if (stripOptions) {
    while (result.length > 0) {
      const last = result[result.length - 1];

      if (last.kind === "bank") {
        result = result.slice(0, -1); // drop trailing option list
      } else {
        break;
      }
    }
  }

  if (stripBank) {
    result = result.filter(
      (block) =>
        block.kind !== "bank" &&
        !(block.kind === "heading" && /^sentences:?$/i.test(block.text.trim()))
    );
  }

  if (omitText) {
    const needle = omitText.trim();

    result = result.filter(
      (block) =>
        !(
          (block.kind === "paragraph" || block.kind === "item") &&
          block.text.trim() === needle
        )
    );
  }

  if (stripLetterPrompt) {
    result = result.filter(
      (block) =>
        !(
          block.kind === "paragraph" &&
          /\benter the (capital )?(letter|word)\b/i.test(block.text)
        )
    );
  }

  return result;
}

/** Last plain line of a prompt — used by the error-highlight task. */
export function extractSentence(prompt: string | undefined): string {
  const lines = (prompt ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index];

    if (
      !line.startsWith("|") &&
      !line.startsWith("#") &&
      !line.startsWith("<") &&
      !isLetterOption(line) &&
      !isNumberedItem(line)
    ) {
      return line;
    }
  }

  return "";
}

export function tokenizeSentence(sentence: string): string[] {
  return sentence.split(/\s+/).filter(Boolean);
}
