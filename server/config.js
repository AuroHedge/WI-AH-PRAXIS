import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

export const config = {
  root,
  isProd: process.env.NODE_ENV === "production",

  host: process.env.HOST ?? "127.0.0.1",
  port: Number(process.env.PORT ?? 8787),

  /** Where the SQLite file lives. Mount a volume here in production. */
  dataDir: process.env.DATA_DIR ?? path.join(root, "server", "data"),

  /** Built SPA, served by this same server in production. */
  staticDir: path.join(root, "dist"),

  /**
   * Module PDFs. This folder is the library: filename = title, subfolder
   * chain = tag. Nothing else indexes it, so a file added here shows up on the
   * next request.
   */
  pdfDir: path.join(
    process.env.DATA_DIR ?? path.join(root, "server", "data"),
    "modules"
  ),

  /**
   * Listening audio. Same contract as the PDF library — the folder is the
   * catalogue, the relative path is the id — so a task can name its track in
   * content and a file added on the host appears without a rebuild.
   */
  listeningDir: path.join(
    process.env.DATA_DIR ?? path.join(root, "server", "data"),
    "listening"
  ),

  sessionCookie: "praxis_session",

  /** Rolling idle window and hard cap for a session. */
  sessionIdleMs: 14 * 24 * 60 * 60 * 1000,
  sessionAbsoluteMs: 30 * 24 * 60 * 60 * 1000,

  /** Only trust X-Forwarded-For when explicitly behind a proxy. */
  trustProxy: process.env.TRUST_PROXY === "1",

  /**
   * Extra `Origin` hosts accepted by the CSRF check, comma separated.
   *
   * Only needed when the SPA is served from a different origin than this API
   * and a proxy in front forwards the browser's `Origin` unchanged — for
   * example Vercel serving `dist/` while `/api/*` is rewritten to another host.
   * A same-origin deployment needs nothing here.
   */
  allowedOrigins: new Set(
    String(process.env.ALLOWED_ORIGINS ?? "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
  ),

  /** Set to 0 when running behind a proxy that already terminates TLS. */
  secureCookies:
    process.env.SECURE_COOKIES === "1" ||
    (process.env.SECURE_COOKIES !== "0" && process.env.NODE_ENV === "production"),

  maxBodyBytes: 512 * 1024,
};
