/**
 * Thin wrapper around the Praxis API.
 *
 * Every call is same-origin, sends the session cookie and the custom
 * `X-Praxis-Request` header the server requires for state-changing requests
 * (a cross-site form cannot set it, which blocks CSRF).
 */

import type {
  AdminPollSummary,
  DraftQuestion,
  Poll,
  PollAnswers,
  PollResults,
  PollSummary,
} from "./polls/types";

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
/**
 * Turn an error response into a sentence a person can act on.
 *
 * The API's own errors are `{ error: "…" }`, a string. A crash on the platform
 * is different: Vercel answers `{ error: { code, message } }`, an *object*. Both
 * used to reach `ApiError` as `message`, and `super(object)` stringifies to
 * "[object Object]" — so the login form printed that instead of saying the
 * server had failed. Unwrapping the nested shape here keeps the two cases
 * apart, and the status is always included so a bare number is never the whole
 * story.
 */
function messageFor(payload: unknown, status: number, code?: string): string {
  const body = (payload ?? {}) as { error?: unknown; message?: unknown };

  const raw = body.error ?? body.message;

  if (typeof raw === "string" && raw.trim()) return raw.trim();

  if (raw && typeof raw === "object") {
    const nested = raw as { code?: unknown; message?: unknown };

    if (typeof nested.message === "string" && nested.message.trim()) {
      return nested.message.trim();
    }

    if (typeof nested.code === "string" && nested.code.trim()) {
      return nested.code === "api-not-configured"
        ? "Сервер Praxis ещё не подключён к базе данных"
        : `Сервер Praxis недоступен (${nested.code})`;
    }
  }

  if (code === "api-not-configured") {
    return "Сервер Praxis ещё не подключён к базе данных";
  }

  return code ? `Что-то пошло не так (${code})` : `Что-то пошло не так (${status})`;
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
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
    const data = (payload ?? {}) as { error?: unknown; code?: unknown };

    throw new ApiError(
      response.status,
      messageFor(
        payload,
        response.status,
        typeof data.code === "string" ? data.code : undefined
      ),
      typeof data.code === "string" ? data.code : undefined
    );
  }

  return payload as T;
}

export type AccountRole = "admin" | "student";

export type AuthUser = {
  username: string;
  role: AccountRole;
};

/**
 * One row of the admin dashboard.
 *
 * This is deliberately the same data the student themself sees — progress
 * counters and the ladder — because an admin needs to notice "this account has
 * not moved in a week", not to read anyone's answers. The server never returns
 * answers, hashes or tokens here.
 */
export type AdminAccount = {
  username: string;
  role: AccountRole;
  createdAt: number;
  lastLoginAt: number;
  /** Tasks answered across every paper, from the progress snapshots. */
  answered: number;
  papersStarted: number;
  /** Newest progress write, i.e. the last time they did anything. */
  lastActiveAt: number;
  level: {
    /** Lifetime answers the ladder paid for. */
    answered: number;
    /** Tasks ever answered correctly — the one-time half of the ladder. */
    solved: number;
    focusMinutes: number;
  };
};

export type SiteStats = {
  users: number;
  answers: number;
};

/**
 * The product dashboard.
 *
 * Aggregates only: `server/metrics.js` computes them and both API
 * implementations return the same shape. Nothing here identifies a student —
 * the numbers are counts, shares and week boundaries.
 */
export type MetricsWeek = {
  /** Monday 00:00 UTC of the week. */
  weekStart: number;
  activeAccounts: number;
  runs: number;
  perAccount: number;
};

export type MetricsRetention = {
  weekStart: number;
  activeAccounts: number;
  returned: number;
  /** `null` when nobody was active that week, so a rate would be a lie. */
  rate: number | null;
};

export type MetricsOpen = {
  /** Storage slot: a paper id, or `practice-<paperId>-<sectionId>`. */
  slot: string;
  accounts: number;
};

export type MetricsCheck = {
  paperId: string;
  scope: "mock" | "practice";
  sectionId?: string;
  accounts: number;
  runs: number;
};

export type MetricsFeedbackKind = {
  kind: string;
  useful: number;
  notUseful: number;
  dismissed: number;
};

export type MetricsRecommendations = {
  totals: {
    events: number;
    accounts: number;
    useful: number;
    notUseful: number;
    dismissed: number;
    /** Share judged useful, dismissals excluded; `null` with no votes. */
    usefulRate: number | null;
  };
  byKind: MetricsFeedbackKind[];
};

export type MetricsTrafficDay = {
  /** `YYYY-MM-DD`, UTC. */
  date: string;
  visits: number;
};

export type MetricsTrafficWeek = {
  weekStart: number;
  visits: number;
  /** Distinct browsers that showed up that week. */
  visitors: number;
};

export type MetricsTraffic = {
  /** Every recorded arrival, all time. */
  visits: number;
  /** Distinct browsers, all time. */
  visitors: number;
  /** Newest day first, at most 30 entries. */
  daily: MetricsTrafficDay[];
  weekly: MetricsTrafficWeek[];
};

export type AdminMetrics = {
  generatedAt: number;
  weeks: number;
  totals: {
    accounts: number;
    /** Runs still present in the attempt slots, not a lifetime counter. */
    runs: number;
    withRun: number;
  };
  funnel: {
    accounts: number;
    opened: number;
    checked: number;
    activation: number | null;
  };
  northStar: {
    value: number | null;
    unit: string;
    /** Weeks averaged over; the current, incomplete week is excluded. */
    basis: number[];
  };
  weekly: MetricsWeek[];
  retention: MetricsRetention[];
  /** Arrivals: the only non-outcome block, and the only one that sees anonymous traffic. */
  traffic: MetricsTraffic;
  materials: {
    opens: MetricsOpen[];
    checks: MetricsCheck[];
  };
  /** Verdicts on recommendation cards: the training loop, as counts. */
  recommendations: MetricsRecommendations;
  /** Metrics that need a survey instrument the product does not have yet. */
  deferred: Record<string, { available: false; reason: string }>;
};

/**
 * One PDF in the library.
 *
 * There are two sources and `source` says which one a row came from:
 *
 * - `"static"` — committed under `public/modules`, listed in
 *   `public/modules/manifest.json`, served from the CDN. This is the catalogue
 *   that exists on Vercel.
 * - `"disk"` — the developer's `DATA_DIR/modules` folder, listed by
 *   `/api/modules` and streamed through it. It cannot exist on Vercel, so the UI
 *   never treats its absence as an error.
 *
 * `title` is the filename tidied up and `tag` is the subfolder chain. `id` is the
 * path relative to the library root, which is what the reader requests.
 */
export type ModulePdf = {
  id: string;
  title: string;
  tag: string;
  bytes: number;
  pages: number | null;
  modifiedAt: number;
  source: "static" | "disk";
};

/**
 * Raw files shipped in `public/` — the only place listening audio lives.
 *
 * Recordings are build artefacts, not a server library: `public/listening/` is
 * copied into `dist/` by Vite and served as static files on every host, so the
 * player needs a URL builder (below) and no API type or route.
 */

export const api = {
  me: () => request<{ user: AuthUser }>("/api/auth/me"),

  stats: () => request<SiteStats>("/api/stats"),

  /**
   * Fire-and-forget arrival ping.
   *
   * Deliberately returns nothing and is never awaited by callers: a visit that
   * fails — offline, blocked, API down — must not surface as an error anywhere.
   * The server answers `204` either way, so there is no body to read.
   */
  visit: (visitorKey: string) =>
    request<void>("/api/visits", {
      method: "POST",
      body: { visitorKey },
    }),

  adminAccounts: () =>
    request<{ accounts: AdminAccount[] }>("/api/admin/accounts"),

  adminMetrics: () => request<AdminMetrics>("/api/admin/metrics"),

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

  /**
   * The developer's disk library.
   *
   * Empty on Vercel by design — there is no volume — so the caller treats a
   * failure here as "no disk library", never as a page error. The committed
   * catalogue is fetched separately by `listStaticModules()`.
   */
  listModules: () =>
    request<{ modules: Array<Omit<ModulePdf, "source">> }>("/api/modules").then(
      ({ modules }) =>
        modules.map((module) => ({ ...module, source: "disk" as const }))
    ),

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

  /* ---- authored polls ---- */

  polls: () => request<{ polls: PollSummary[] }>("/api/polls"),

  poll: (id: string) =>
    request<{ poll: Poll; answers: PollAnswers }>(
      `/api/polls/${encodeURIComponent(id)}`
    ),

  savePollAnswers: (id: string, answers: PollAnswers) =>
    request<{ answers: PollAnswers; answered: number }>(
      `/api/polls/${encodeURIComponent(id)}/answers`,
      { method: "PUT", body: { answers } }
    ),

  adminPolls: () => request<{ polls: AdminPollSummary[] }>("/api/admin/polls"),

  createPoll: (draft: {
    title: string;
    intro: string;
    audience: string[] | null;
    questions: DraftQuestion[];
  }) =>
    request<{ id: string }>("/api/admin/polls", {
      method: "POST",
      body: draft,
    }),

  setPollClosed: (id: string, closed: boolean) =>
    request<{ id: string; closedAt: number | null }>(
      `/api/admin/polls/${encodeURIComponent(id)}`,
      { method: "PATCH", body: { closed } }
    ),

  adminPollResults: (id: string, reveal = false) =>
    request<PollResults>(
      `/api/admin/polls/${encodeURIComponent(id)}${reveal ? "?reveal=1" : ""}`
    ),

  deletePoll: (id: string) =>
    request<void>(`/api/admin/polls/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};

/** Streamed URL for the viewer. Same-origin, so the session cookie applies. */
export function moduleFileUrl(id: string) {
  return `/api/modules/${encodeURIComponent(id)}/file`;
}

/**
 * URL for a module that ships in `public/modules`.
 *
 * Two library sources, two URLs, and the difference matters: a PDF committed as
 * content is a static build artefact (Vite copies `public/` into `dist/`, and
 * every host serves it, including Vercel's CDN), so it needs no session, no API
 * route and no volume. Only the developer's disk folder — which cannot exist on
 * Vercel — goes through `/api/modules/:id/file`.
 *
 * `id` is the relative path inside `public/modules`, so each segment is
 * percent-encoded but the slashes are kept.
 */
export function staticModuleFileUrl(id: string) {
  return `/modules/${id
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")}`;
}

/**
 * The committed catalogue.
 *
 * Written at build time by `scripts/build-module-manifest.mjs`, because a
 * static file cannot report its own page count and the list must not parse
 * every PDF to render. `BASE_URL` keeps it correct under a sub-path deploy.
 */
export async function listStaticModules(): Promise<ModulePdf[]> {
  let response: Response;

  try {
    response = await fetch(`${import.meta.env.BASE_URL}modules/manifest.json`, {
      cache: "no-cache",
    });
  } catch {
    return [];
  }

  // A checkout with no committed catalogue has no manifest, and that is a valid
  // state - not an error worth showing anyone.
  if (!response.ok) return [];

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    return [];
  }

  const rows = (payload as { modules?: unknown })?.modules;

  if (!Array.isArray(rows)) return [];

  return rows
    .filter((row): row is Record<string, unknown> => Boolean(row))
    .filter((row) => typeof row.id === "string" && row.id.endsWith(".pdf"))
    .map((row) => ({
      id: String(row.id),
      title: typeof row.title === "string" ? row.title : String(row.id),
      tag: typeof row.tag === "string" ? row.tag : "",
      bytes: Number(row.bytes) || 0,
      pages: Number(row.pages) || null,
      modifiedAt: Number(row.modifiedAt) || 0,
      source: "static" as const,
    }));
}

/**
 * URL for a listening track.
 *
 * Audio is a *build artefact*, not a server library: the files live in
 * `public/listening/<paper>/listening-1.mp3`, and Vite copies `public/` into
 * `dist/` verbatim. Every host therefore serves them as ordinary static files -
 * Vercel from its CDN, the Node server from `dist`, the dev server straight
 * from `public/`. None of those need a route, a session cookie or a volume.
 *
 * That is deliberately unlike the PDF library, which needs a server because a
 * developer uploads documents after deploy. Recordings are exam content: they
 * change only when the paper does, so they ship with the paper. Served
 * statically they also get range requests for free, which is what the player
 * needs to seek inside a 14-minute track.
 *
 * `id` is the stem the paper declares (`municipal-2025-9/listening-1`).
 */
export function listeningFileUrl(id: string) {
  return `/listening/${id
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")}.mp3`;
}

/**
 * Downloadable task paper.
 *
 * The official municipal papers are branded at build time into
 * `public/papers/<paper id>.pdf` (see `scripts/build-paper-pdfs.py`) and served
 * as static files for the same reason the audio is: they change only when the
 * paper does. That also keeps them off `/api/modules`, which is a
 * developer-managed folder and is empty on Vercel.
 */
export function paperFileUrl(paperId: string) {
  return `/papers/${encodeURIComponent(paperId)}.pdf`;
}

/** Filename a saved paper gets, rather than the bare id from the URL. */
export function paperFileName(paper: { title: string; level: string }) {
  return `${paper.title} — ${paper.level}.pdf`;
}
