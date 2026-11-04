/**
 * Thin wrapper around the Praxis API.
 *
 * Every call is same-origin, sends the session cookie and the custom
 * `X-Praxis-Request` header the server requires for state-changing requests
 * (a cross-site form cannot set it, which blocks CSRF).
 */

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
};

async function request<T>(path: string, options: Options = {}): Promise<T> {
  const method = options.method ?? "GET";

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    headers["X-Praxis-Request"] = "1";
  }

  let response: Response;

  try {
    response = await fetch(path, {
      method,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;

    throw new ApiError(0, "Нет связи с сервером");
  }

  if (response.status === 204) return undefined as T;

  let payload: unknown = null;

  const text = await response.text();

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const data = (payload ?? {}) as { error?: string; code?: string };

    throw new ApiError(
      response.status,
      data.error ?? "Что-то пошло не так",
      data.code
    );
  }

  return payload as T;
}

export type AuthUser = {
  username: string;
};

export type SiteStats = {
  users: number;
  answers: number;
};

/**
 * One PDF in the library.
 *
 * The library is a folder on the server: `title` is the filename tidied up and
 * `tag` is the subfolder chain. `id` is the path relative to the library root,
 * which is what the reader requests.
 */
export type ModulePdf = {
  id: string;
  title: string;
  tag: string;
  bytes: number;
  pages: number | null;
  modifiedAt: number;
};

/** One track in the listening library. `id` is its path under the root. */
export type ListeningTrack = {
  id: string;
  title: string;
  folder: string;
  bytes: number;
  modifiedAt: number;
};

export const api = {
  me: () => request<{ user: AuthUser }>("/api/auth/me"),

  stats: () => request<SiteStats>("/api/stats"),

  login: (username: string, password: string) =>
    request<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: { username, password },
    }),

  register: (username: string, password: string) =>
    request<{ user: AuthUser }>("/api/auth/register", {
      method: "POST",
      body: { username, password },
    }),

  logout: () => request<void>("/api/auth/logout", { method: "POST" }),

  changePassword: (currentPassword: string, nextPassword: string) =>
    request<void>("/api/auth/password", {
      method: "POST",
      body: { currentPassword, nextPassword },
    }),

  deleteAccount: (password: string) =>
    request<void>("/api/auth/delete", {
      method: "POST",
      body: { password },
    }),

  getProgress: () =>
    request<{
      progress: Record<string, { data: unknown; updatedAt: number }>;
    }>("/api/progress"),

  putProgress: (paperId: string, data: unknown) =>
    request<void>(`/api/progress/${encodeURIComponent(paperId)}`, {
      method: "PUT",
      body: { data },
    }),

  getNote: (slot: string) =>
    request<{ data: unknown; updatedAt: number }>(
      `/api/notes/${encodeURIComponent(slot)}`
    ),

  putNote: (slot: string, data: unknown) =>
    request<void>(`/api/notes/${encodeURIComponent(slot)}`, {
      method: "PUT",
      body: { data },
    }),

  /* ---- module library ---- */

  listModules: () => request<{ modules: ModulePdf[] }>("/api/modules"),

  /**
   * Report a file's page count the first time it is opened.
   *
   * Optional and best-effort: the reader works without it, but the list can
   * then show «24 стр.» without every visitor re-parsing the PDF. The server
   * keeps the first value, so a second report is a no-op.
   */
  setModulePages: (id: string, pages: number) =>
    request<{ pages: number | null }>(
      `/api/modules/${encodeURIComponent(id)}`,
      { method: "PUT", body: { pages } }
    ),

  /* ---- listening library ---- */

  listListening: () =>
    request<{ tracks: ListeningTrack[] }>("/api/listening"),
};

/** Streamed URL for the viewer. Same-origin, so the session cookie applies. */
export function moduleFileUrl(id: string) {
  return `/api/modules/${encodeURIComponent(id)}/file`;
}

/** Streamed URL for a listening track. Same-origin cookie, range-capable. */
export function listeningFileUrl(id: string) {
  return `/api/listening/${id
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")}/file`;
}
