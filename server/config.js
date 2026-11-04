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
   * Uploaded module PDFs. Beside the database so one mounted volume carries
   * both; the catalogue rows live in SQLite, the bytes do not.
   */
  pdfDir: path.join(
    process.env.DATA_DIR ?? path.join(root, "server", "data"),
    "modules",
    "pdf"
  ),

  /** Hard ceiling for one uploaded PDF. */
  maxPdfBytes: Number(process.env.MAX_PDF_BYTES ?? 40 * 1024 * 1024),  /**
   * Accounts that may upload and remove module PDFs. The first name in this
   * list is promoted to `admin` on boot if it exists. Empty by default: an
   * operator opts in with ADMIN_USERNAMES.
   */
  adminUsernames: String(process.env.ADMIN_USERNAMES ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean),

  sessionCookie: "praxis_session",

  /** Rolling idle window and hard cap for a session. */
  sessionIdleMs: 14 * 24 * 60 * 60 * 1000,
  sessionAbsoluteMs: 30 * 24 * 60 * 60 * 1000,

  /** Only trust X-Forwarded-For when explicitly behind a proxy. */
  trustProxy: process.env.TRUST_PROXY === "1",

  /** Set to 0 when running behind a proxy that already terminates TLS. */
  secureCookies:
    process.env.SECURE_COOKIES === "1" ||
    (process.env.SECURE_COOKIES !== "0" && process.env.NODE_ENV === "production"),

  maxBodyBytes: 512 * 1024,
};
