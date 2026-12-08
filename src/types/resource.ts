/**
 * Resource library types.
 *
 * The list is content, not user data: it is written by whoever maintains the
 * course and shipped with the build. There is no editor in the app, no API
 * call and no per-account copy — every student sees the same set.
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
  | "tool"
  | "community";

export type Resource = {
  title: string;

  /** Absolute URL. Must start with http:// or https://. */
  url: string;

  kind: ResourceKind;

  /** Short right-aligned chip, e.g. "≈6 мин". */
  tag?: string;
};

export type ResourceGroup = {
  id: string;

  title: string;

  items: Resource[];

  /**
   * A pinned group is a fixture of the page, not a category: it renders above
   * the kind filters, is not counted by them, and stays visible under every
   * filter. Only the project's own channel is pinned.
   */
  pinned?: boolean;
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
  { value: "community", label: "Канал" },
];
