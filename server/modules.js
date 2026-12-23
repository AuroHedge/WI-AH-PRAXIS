import fs from "node:fs";
import path from "node:path";

import { config } from "./config.js";
import { HttpError, readJson, sendJson } from "./http.js";
import { tagFromId, titleFromFilename } from "./moduleNames.js";

/**
 * Module PDFs — the reading library.
 *
 * This server side covers **one** of the library's two sources: the developer's
 * own folder, `DATA_DIR/modules`, next to SQLite. It is never committed and is
 * never present on Vercel.
 *
 * The other source is `public/modules` — PDFs committed as content, copied into
 * `dist/` by Vite and served from the CDN. Those need no server at all: the
 * browser reads `public/modules/manifest.json` (written by
 * `scripts/build-module-manifest.mjs`) and fetches the file from `/modules/...`.
 * `src/views/Modules.tsx` merges the two lists, which is the only place the
 * merge lives.
 *
 * Both folders use the same contract — filename = title, subfolder chain = tag
 * — so a file reads identically wherever it came from:
 *
 *   Writing - structure.pdf      -> title, no tag
 *   Writing/Linking words.pdf    -> title + tag "Writing"
 *   Reading/2024/Passage A.pdf   -> title + tag "Reading / 2024"
 *
 * There is no upload route and no database table, so there is nothing to keep
 * in sync - adding a file is a file copy, and removing it is a file delete.
 *
 * The library is read-only over HTTP. Listing walks the tree on each request,
 * which is fine at the scale of a course library (tens of files) and means a
 * new PDF appears without a restart. Reading is open to any signed-in account:
 * this is course material, not private data.
 */

const PDF_TYPE = "application/pdf";
const PDF_EXT = ".pdf";

/** Depth ceiling: a runaway symlink farm must not turn into an infinite walk. */
const MAX_DEPTH = 4;

/**
 * Page counts, learned the first time a file is opened.
 *
 * Kept in a JSON file beside the PDFs rather than in SQLite: the folder is the
 * catalogue, and this is just a cache of one expensive fact. Losing it costs a
 * re-parse, never a broken library.
 */
const PAGES_FILE = path.join(config.pdfDir, ".pages.json");

let pageStore = loadPages();

function loadPages() {
  try {
    const raw = JSON.parse(fs.readFileSync(PAGES_FILE, "utf8"));

    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      return new Map(
        Object.entries(raw)
          .map(([id, pages]) => [id, Math.floor(Number(pages))])
          .filter(([, pages]) => Number.isFinite(pages) && pages > 0)
      );
    }
  } catch {
    // Missing or corrupt cache: start empty.
  }

  return new Map();
}

function savePages() {
  try {
    fs.writeFileSync(PAGES_FILE, JSON.stringify(Object.fromEntries(pageStore)));
  } catch {
    // A read-only data volume still serves the library; the hint is optional.
  }
}

fs.mkdirSync(config.pdfDir, { recursive: true });

/**
 * Module ids are the path relative to the library root, so they are stable
 * across restarts and across machines. The id is URL-safe: each segment is
 * percent-encoded when it is echoed to the client, but the value itself is
 * kept as a plain relative path with forward slashes.
 */
function toId(relative) {
  return relative.split(path.sep).join("/");
}

function fromId(id) {
  // Reject anything that could climb out of the root before it touches disk.
  const normalised = path.posix.normalize(String(id ?? "").replace(/\\/g, "/"));

  if (
    !normalised ||
    normalised.startsWith("/") ||
    normalised.startsWith("../") ||
    normalised === ".." ||
    !normalised.toLowerCase().endsWith(PDF_EXT)
  ) {
    return null;
  }

  const absolute = path.resolve(config.pdfDir, normalised);

  // A resolved path must still live under the root (defends against odd
  // normalisation cases the string checks above might miss).
  const root = path.resolve(config.pdfDir);

  if (absolute !== root && !absolute.startsWith(root + path.sep)) return null;

  return { absolute, relative: normalised };
}

/**
 * Walk the library and describe every PDF.
 *
 * Sorted by tag then title so a subfolder reads as a section. Hidden files and
 * anything that is not a regular file are skipped.
 */
function scan() {
  const found = [];

  function walk(directory, depth) {
    if (depth > MAX_DEPTH) return;

    let entries;

    try {
      entries = fs.readdirSync(directory, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;

      const absolute = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        walk(absolute, depth + 1);
        continue;
      }

      if (!entry.isFile()) continue;
      if (!entry.name.toLowerCase().endsWith(PDF_EXT)) continue;

      const relative = toId(path.relative(config.pdfDir, absolute));

      let stat;

      try {
        stat = fs.statSync(absolute);
      } catch {
        continue;
      }

      const segments = relative.split("/");

      found.push({
        id: relative,
        title: titleFromFilename(segments[segments.length - 1]),
        tag: tagFromId(relative),
        bytes: stat.size,
        pages: pageStore.get(relative) ?? null,
        modifiedAt: Math.round(stat.mtimeMs),
      });
    }
  }

  walk(config.pdfDir, 0);

  found.sort((a, b) => {
    if (a.tag !== b.tag) return a.tag.localeCompare(b.tag, "ru");
    return a.title.localeCompare(b.title, "ru");
  });

  return found;
}

export function listModules() {
  return scan();
}

/**
 * Store the page count reported by the client after it opens the file.
 *
 * Best-effort: the viewer works without it, but the library can then show
 * «24 стр.» instead of making every visitor open the file to find out. One
 * write per file — a second write keeps the first, so the number cannot drift
 * if a browser mis-reports it.
 *
 * Only the developer's disk folder is written to. A committed PDF in
 * `public/modules` carries its page count in the manifest, and that copy is
 * read-only here anyway.
 */
export function setModulePages(id, pages) {
  const file = fromId(id);

  if (!file || !isFile(file.absolute)) {
    throw new HttpError(404, "Файл модуля не найден");
  }

  const safe = Math.max(1, Math.min(5000, Math.floor(Number(pages) || 0)));

  if (!safe) throw new HttpError(400, "Некорректное число страниц");

  if (pageStore.has(file.relative)) return;

  pageStore.set(file.relative, safe);
  savePages();
}

function isFile(absolute) {
  try {
    return fs.statSync(absolute).isFile();
  } catch {
    return false;
  }
}

/**
 * Stream a stored PDF.
 *
 * Range support is what makes the viewer's page-jump feel instant: pdf.js asks
 * for the bytes of the page range it needs instead of the whole file, and a
 * 40 MB scan opens like a 2 MB one.
 */
export function streamModule(req, res, id) {
  const file = fromId(id);

  if (!file) throw new HttpError(404, "Модуль не найден");

  let stat;

  try {
    stat = fs.statSync(file.absolute);

    if (!stat.isFile()) throw new Error("not a file");
  } catch {
    throw new HttpError(404, "Файл модуля не найден");
  }

  const title = titleFromFilename(path.basename(file.absolute));

  const range = req.headers.range;
  const baseHeaders = {
    "Content-Type": PDF_TYPE,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=0, must-revalidate",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(
      title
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

        fs.createReadStream(file.absolute, { start, end }).pipe(res);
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

  fs.createReadStream(file.absolute).pipe(res);
}

/** Register the module routes. Called from `server/index.js`. */
export function registerModuleRoutes(route, { requireRateLimitedUser, assertAuthRequest }) {
  route("GET", /^\/api\/modules$/, async (req, res) => {
    requireRateLimitedUser(req, res);
    sendJson(res, 200, { modules: listModules() });
  });

  route("GET", /^\/api\/modules\/(.+)\/file$/, async (req, res, params) => {
    requireRateLimitedUser(req, res);
    streamModule(req, res, params[0]);
  });

  /**
   * pdf.js probes with HEAD before it decides whether it can do ranged reads,
   * so answer it with the same headers and no body rather than a 404.
   */
  route("HEAD", /^\/api\/modules\/(.+)\/file$/, async (req, res, params) => {
    requireRateLimitedUser(req, res);

    const file = fromId(params[0]);

    if (!file) throw new HttpError(404, "Модуль не найден");

    let stat;

    try {
      stat = fs.statSync(file.absolute);
    } catch {
      throw new HttpError(404, "Файл модуля не найден");
    }

    res.writeHead(200, {
      "Content-Type": PDF_TYPE,
      "Accept-Ranges": "bytes",
      "Content-Length": stat.size,
      "Cache-Control": "private, max-age=0, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    });
    res.end();
  });

  /**
   * The viewer reports a file's page count the first time it is opened, so the
   * list can show «24 стр.» without anyone re-parsing the PDF. Any signed-in
   * reader may report it: the value is clamped, written once, and only ever
   * affects a hint. Nothing here can change what file is served.
   */
  route("PUT", /^\/api\/modules\/(.+)$/, async (req, res, params) => {
    assertAuthRequest(req);
    requireRateLimitedUser(req, res);

    setModulePages(params[0], (await readJson(req)).pages);

    const id = fromId(params[0])?.relative;

    sendJson(res, 200, { pages: id ? pageStore.get(id) ?? null : null });
  });
}
