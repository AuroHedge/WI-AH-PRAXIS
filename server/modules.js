import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { config } from "./config.js";
import { db } from "./db.js";
import { HttpError, readJson, sendJson } from "./http.js";

/**
 * Module PDFs — the developer's reading library.
 *
 * The bytes live on disk (one file per module, named by a random id) and the
 * catalogue lives in SQLite. Keeping them apart means listing the library is a
 * single table read, a download is a file stream with range support, and the
 * database never grows to hundreds of megabytes of opaque blobs.
 *
 * Upload and delete are admin-only. Reading is open to any signed-in account:
 * the library is course material, not private data.
 */

const MODULE_ID_RE = /^[a-z0-9]{8,32}$/;

/** Inline PDFs need a distinct Content-Type from JSON responses. */
const PDF_TYPE = "application/pdf";

fs.mkdirSync(config.pdfDir, { recursive: true });

/** Public shape. Deliberately omits the on-disk filename. */
function toModule(row) {
  return {
    id: row.id,
    title: row.title,
    note: row.note,
    bytes: row.bytes,
    pages: row.pages ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function requireAdmin(session) {
  if (session.role !== "admin") {
    throw new HttpError(403, "Недостаточно прав", "forbidden");
  }
}

/**
 * Read a raw request body up to `limit` bytes.
 *
 * Separate from `readJson` because a PDF is `application/pdf` and can be tens
 * of megabytes. Resolves with the buffer, or throws a 413 once the ceiling is
 * crossed — checked both on the declared length (cheap, early) and while
 * streaming (a client can lie about Content-Length).
 */
export async function readBinary(req, limit) {
  const declared = Number(req.headers["content-length"] ?? 0);

  if (declared > limit) {
    throw new HttpError(413, "Файл слишком большой");
  }

  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;

    if (size > limit) throw new HttpError(413, "Файл слишком большой");

    chunks.push(chunk);
  }

  return Buffer.concat(chunks);
}

/**
 * A PDF must start with `%PDF-`. Checking the magic number rejects an image or
 * an HTML page renamed to `.pdf` before it ever reaches the disk.
 */
function looksLikePdf(buffer) {
  return (
    buffer.length > 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  );
}

/** `Security` comes from node:path's basename, so no separators survive. */
function safeFilename(raw) {
  const base = path.basename(String(raw ?? "module.pdf"));
  const cleaned = base.replace(/[^\w.\- ()[\]]+/g, "_").slice(0, 160);

  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}

function filePathFor(filename) {
  return path.join(config.pdfDir, filename);
}

export function listModules() {
  return db
    .prepare(
      `SELECT id, title, note, filename, bytes, pages, created_at, updated_at
         FROM modules
        ORDER BY created_at DESC`
    )
    .all()
    .map(toModule);
}

/**
 * Store an uploaded PDF.
 *
 * The title falls back to the filename minus its extension, so an upload with
 * no metadata still shows something readable instead of a bare id.
 */
export async function createModule({ session, filename, title, note, buffer }) {
  if (!looksLikePdf(buffer)) {
    throw new HttpError(400, "Файл не похож на PDF");
  }

  const id = randomUUID().replace(/-/g, "").slice(0, 20);
  const stored = `${id}.pdf`;
  const now = Date.now();

  const cleanTitle =
    String(title ?? "").trim().slice(0, 160) ||
    safeFilename(filename).replace(/\.pdf$/i, "");

  if (!cleanTitle) throw new HttpError(400, "Нужно название");

  // Write the bytes first; if the row fails, remove the orphan.
  await fs.promises.writeFile(filePathFor(stored), buffer, { flag: "wx" });

  try {
    db.prepare(
      `INSERT INTO modules
         (id, title, note, filename, bytes, pages, uploaded_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)`
    ).run(
      id,
      cleanTitle,
      String(note ?? "").trim().slice(0, 500),
      stored,
      buffer.length,
      session.userId,
      now,
      now
    );
  } catch (error) {
    await fs.promises.rm(filePathFor(stored), { force: true });
    throw error;
  }

  const row = db
    .prepare(
      `SELECT id, title, note, filename, bytes, pages, created_at, updated_at
         FROM modules WHERE id = ?`
    )
    .get(id);

  return toModule(row);
}

export function getModule(id) {
  if (!MODULE_ID_RE.test(id)) return null;

  const row = db
    .prepare(
      `SELECT id, title, note, filename, bytes, pages, created_at, updated_at
         FROM modules WHERE id = ?`
    )
    .get(id);

  return row ?? null;
}

export async function deleteModule(id) {
  const row = getModule(id);

  if (!row) throw new HttpError(404, "Модуль не найден");

  db.prepare("DELETE FROM modules WHERE id = ?").run(id);

  await fs.promises.rm(filePathFor(row.filename), { force: true });

  return toModule(row);
}

/**
 * Store the page count reported by the client after it opens the file.
 *
 * Optional and best-effort: the viewer works without it, but the library can
 * then show "24 стр." instead of making every visitor open the file to find
 * out. Only admin sessions may write it, and only once — a second write is a
 * no-op rather than an update, so the number cannot drift.
 */
export function setModulePages(id, pages) {
  const safe = Math.max(1, Math.min(5000, Math.floor(Number(pages) || 0)));

  if (!safe) throw new HttpError(400, "Некорректное число страниц");

  db.prepare(
    "UPDATE modules SET pages = ? WHERE id = ? AND pages IS NULL"
  ).run(safe, id);
}

/**
 * Stream a stored PDF.
 *
 * Range support is what makes the viewer's page-jump feel instant: pdf.js asks
 * for the bytes of the page range it needs instead of the whole file, and a
 * 40 MB scan opens like a 2 MB one.
 */
export function streamModule(req, res, row) {
  const file = filePathFor(row.filename);

  let stat;

  try {
    stat = fs.statSync(file);
  } catch {
    throw new HttpError(404, "Файл модуля не найден");
  }

  const range = req.headers.range;
  const baseHeaders = {
    "Content-Type": PDF_TYPE,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(
      row.title
    )}.pdf`,
  };

  if (typeof range === "string") {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());

    if (match) {
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Number(match[2]) : stat.size - 1;

      if (
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start <= end &&
        end < stat.size
      ) {
        res.writeHead(206, {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${end}/${stat.size}`,
          "Content-Length": end - start + 1,
        });

        fs.createReadStream(file, { start, end }).pipe(res);
        return;
      }
    }

    res.writeHead(416, {
      ...baseHeaders,
      "Content-Range": `bytes */${stat.size}`,
    });
    res.end();
    return;
  }

  res.writeHead(200, {
    ...baseHeaders,
    "Content-Length": stat.size,
  });

  fs.createReadStream(file).pipe(res);
}

/** Register the module routes. Called from `server/index.js`. */
export function registerModuleRoutes(route, { requireUser, assertAuthRequest }) {
  route("GET", /^\/api\/modules$/, async (req, res) => {
    requireUser(req);
    sendJson(res, 200, { modules: listModules() });
  });

  /**
   * Multipart would need a parser and a dependency; a single-file POST with the
   * raw body plus metadata in headers is enough for one developer uploading a
   * PDF, and it keeps the CSRF story the same as every other write (custom
   * header + same origin).
   */
  route("POST", /^\/api\/modules$/, async (req, res) => {
    assertAuthRequest(req);

    const session = requireUser(req);
    requireAdmin(session);

    const buffer = await readBinary(req, config.maxPdfBytes);

    if (buffer.length === 0) throw new HttpError(400, "Пустой файл");

    const decodeHeader = (name) => {
      const raw = req.headers[name];

      if (typeof raw !== "string") return "";

      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    };

    const filename = decodeHeader("x-pdf-filename");
    const title = decodeHeader("x-module-title");
    const note = decodeHeader("x-module-note");

    const module = await createModule({
      session,
      filename,
      title,
      note,
      buffer,
    });

    sendJson(res, 201, { module });
  });

  route("GET", /^\/api\/modules\/([^/]+)\/file$/, async (req, res, params) => {
    requireUser(req);

    const row = getModule(params[0]);

    if (!row) throw new HttpError(404, "Модуль не найден");

    streamModule(req, res, row);
  });

  /**
   * pdf.js probes with HEAD before it decides whether it can do ranged reads,
   * so answer it with the same headers and no body rather than a 404.
   */
  route("HEAD", /^\/api\/modules\/([^/]+)\/file$/, async (req, res, params) => {
    requireUser(req);

    const row = getModule(params[0]);

    if (!row) throw new HttpError(404, "Модуль не найден");

    const file = filePathFor(row.filename);

    let stat;

    try {
      stat = fs.statSync(file);
    } catch {
      throw new HttpError(404, "Файл модуля не найден");
    }

    res.writeHead(200, {
      "Content-Type": PDF_TYPE,
      "Accept-Ranges": "bytes",
      "Content-Length": stat.size,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    });
    res.end();
  });

  /** The viewer reports the page count once, after it has opened the file. */
  route("PUT", /^\/api\/modules\/([^/]+)$/, async (req, res, params) => {
    assertAuthRequest(req);

    const session = requireUser(req);
    requireAdmin(session);

    const row = getModule(params[0]);

    if (!row) throw new HttpError(404, "Модуль не найден");

    const body = await readJson(req);

    if (body.pages !== undefined) {
      setModulePages(params[0], body.pages);
    }

    sendJson(res, 200, {
      module: toModule(getModule(params[0])),
    });
  });

  route("DELETE", /^\/api\/modules\/([^/]+)$/, async (req, res, params) => {
    assertAuthRequest(req);

    const session = requireUser(req);
    requireAdmin(session);

    const module = await deleteModule(params[0]);

    sendJson(res, 200, { module });
  });
}
