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
};
