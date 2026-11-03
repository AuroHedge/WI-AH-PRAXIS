/**
 * Resource library types.
 *
 * The list is content, not user data: it is written by whoever maintains the
 * course and shipped with the build. There is no editor in the app, no API
 * call and no per-account copy — every student sees the same curated set.
 *
 * To add a link, edit `src/content/resources.ts`.
 */

export type ResourceKind =
  | "official"
  | "language"
  | "listening"
  | "reading"
  | "writing"
  | "exam"
  | "tool";

export type Resource = {
  title: string;

  /** Absolute URL. Must start with http:// or https://. */
  url: string;

  kind: ResourceKind;

  /** One line: what it is and why it is worth opening. */
  note?: string;

  /** Short right-aligned chip, e.g. "2024" or "≈45 мин". */
  tag?: string;
};

export type ResourceGroup = {
  id: string;

  title: string;

  /** Sentence under the group title. Explains the selection, not the links. */
  description: string;

  items: Resource[];
};

export const RESOURCE_KINDS: Array<{
  value: ResourceKind;
  label: string;
}> = [
  { value: "official", label: "Официальное" },
  { value: "language", label: "Язык" },
  { value: "listening", label: "Аудирование" },
  { value: "reading", label: "Чтение" },
  { value: "writing", label: "Письмо" },
  { value: "exam", label: "Экзамен" },
  { value: "tool", label: "Инструмент" },
];
