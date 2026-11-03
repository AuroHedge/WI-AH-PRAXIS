import { api } from "./api";

/**
 * Resource library.
 *
 * A small per-account list, persisted through the generic `notes` slot
 * (`resources`). It is the same store the focus timer uses, so no new table or
 * endpoint is needed — a resource list is a few kilobytes at most.
 */

export type ResourceKind = "paper" | "article" | "video" | "audio" | "other";

export type Resource = {
  id: string;
  title: string;
  url: string;
  kind: ResourceKind;
  /** Optional one-line note. */
  note?: string;
  addedAt: number;
};

export const RESOURCE_KINDS: Array<{
  value: ResourceKind;
  label: string;
  hint: string;
}> = [
  { value: "paper", label: "Вариант", hint: "прошлый год, другой этап" },
  { value: "article", label: "Статья", hint: "разбор, методичка" },
  { value: "video", label: "Видео", hint: "лекция, разбор" },
  { value: "audio", label: "Аудио", hint: "подкаст, запись" },
  { value: "other", label: "Другое", hint: "всё остальное" },
];

export function kindLabel(kind: ResourceKind) {
  return RESOURCE_KINDS.find((entry) => entry.value === kind)?.label ?? "Другое";
}

/** "example.com/x" → "https://example.com/x"; leave real schemes alone. */
export function normalizeUrl(raw: string) {
  const value = raw.trim();

  if (!value) return "";

  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return value;

  return `https://${value}`;
}

export function isWebUrl(value: string) {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Host without "www." — shown next to the title instead of the full URL. */
export function hostOf(value: string) {
  try {
    return new URL(value).host.replace(/^www\./, "");
  } catch {
    return value;
  }
}

/** Newest first, but a pinned/manual order is not worth a field yet. */
function sort(resources: Resource[]) {
  return [...resources].sort((a, b) => b.addedAt - a.addedAt);
}

export function readResources(data: unknown): Resource[] {
  if (!Array.isArray(data)) return [];

  const seen = new Set<string>();
  const out: Resource[] = [];

  for (const entry of data) {
    if (!entry || typeof entry !== "object") continue;

    const value = entry as Partial<Resource>;

    if (typeof value.id !== "string" || seen.has(value.id)) continue;
    if (typeof value.title !== "string" || !value.title.trim()) continue;
    if (typeof value.url !== "string" || !isWebUrl(value.url)) continue;

    seen.add(value.id);

    out.push({
      id: value.id,
      title: value.title.trim().slice(0, 140),
      url: value.url.slice(0, 2000),
      kind: RESOURCE_KINDS.some((kind) => kind.value === value.kind)
        ? (value.kind as ResourceKind)
        : "other",
      note: typeof value.note === "string" ? value.note.slice(0, 200) : undefined,
      addedAt: typeof value.addedAt === "number" ? value.addedAt : 0,
    });

    if (out.length >= MAX_RESOURCES) break;
  }

  return sort(out);
}

const SLOT = "resources";

/**
 * The whole list lives in one note slot, and the server rejects anything over
 * 32 KiB. Stop short of that with room for JSON overhead rather than letting a
 * save fail silently at the ceiling.
 */
const MAX_RESOURCES = 120;
const MAX_BYTES = 30 * 1024;

export { MAX_RESOURCES };

let cached: Resource[] | null = null;

export async function loadResources() {
  if (cached) return cached;

  const stored = await api.getNote(SLOT);

  cached = readResources(stored.data);

  return cached;
}

export async function saveResources(resources: Resource[]) {
  let next = sort(resources).slice(0, MAX_RESOURCES);

  while (next.length && encodedSize(next) > MAX_BYTES) {
    next = next.slice(0, -1);
  }

  await api.putNote(SLOT, next);

  // Only after the write lands: caching an unsaved list would make a failed
  // add look saved until the next reload.
  cached = next;

  return next;
}

/** UTF-8 byte length of the serialised list, as the server will measure it. */
function encodedSize(resources: Resource[]) {
  return new TextEncoder().encode(JSON.stringify(resources)).length;
}

/** The account changed; forget the in-memory copy. */
export function resetResourceCache() {
  cached = null;
}
