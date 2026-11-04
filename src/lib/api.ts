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
  /** `admin` may upload and delete module PDFs. Everyone else reads. */
  role: "student" | "admin";
};

export type SiteStats = {
  users: number;
  answers: number;
};

/** A catalogue entry for one uploaded module PDF. */
export type ModulePdf = {
  id: string;
  title: string;
  note: string;
  bytes: number;
  pages: number | null;
  createdAt: number;
  updatedAt: number;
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
   * Upload one PDF.
   *
   * The body is the raw file, not JSON, so this bypasses `request()` — but it
   * keeps the same CSRF pair (`X-Praxis-Request` plus same-origin credentials)
   * that every other write uses. Metadata travels in headers because a
   * multipart parser is not worth a dependency for a single-file upload.
   */
  uploadModule: async (
    file: File,
    meta: { title: string; note: string }
  ): Promise<ModulePdf> => {
    const response = await fetch("/api/modules", {
      method: "POST",
      headers: {
        "Content-Type": "application/pdf",
        "X-Praxis-Request": "1",
        "X-PDF-Filename": encodeURIComponent(file.name),
        "X-Module-Title": encodeURIComponent(meta.title),
        "X-Module-Note": encodeURIComponent(meta.note),
      },
      credentials: "same-origin",
      body: file,
    });

    const text = await response.text();

    let payload: unknown = null;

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
        data.error ?? "Не удалось загрузить файл",
        data.code
      );
    }

    return (payload as { module: ModulePdf }).module;
  },

  setModulePages: (id: string, pages: number) =>
    request<{ module: ModulePdf }>(`/api/modules/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: { pages },
    }),

  deleteModule: (id: string) =>
    request<{ module: ModulePdf }>(`/api/modules/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};

/** Streamed URL for the viewer. Same-origin, so the session cookie applies. */
export function moduleFileUrl(id: string) {
  return `/api/modules/${encodeURIComponent(id)}/file`;
}
