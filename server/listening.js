import fs from "node:fs";
import path from "node:path";

import { config } from "./config.js";
import { HttpError, sendJson } from "./http.js";

/**
 * Listening audio — the other half of the library.
 *
 * Same contract as `modules.js`: the folder *is* the catalogue, and the file's
 * path relative to the root is its id.
 *
 *   DATA_DIR/listening/municipal-2025/listening-1.mp3   → id "municipal-2025/listening-1.mp3"
 *
 * A paper names its track in content (`audioFile: "listening-1.mp3"`), and the
 * server resolves that name to a file. Adding audio is therefore a file copy on
 * the host that owns the data volume — there is no upload route and no database
 * table, because there is nothing an upload would add that a copy does not.
 *
 * Why not upload through the app: the API runs with a persistent volume, but
 * Vercel Functions do not, so an upload endpoint would accept a file into one
 * instance's `/tmp` and lose it on the next cold start. Copying onto the volume
 * is the only honest answer for this deployment shape.
 */

/** Container types a browser can play natively. */
const AUDIO_TYPES = new Map([
  [".mp3", "audio/mpeg"],
  [".m4a", "audio/mp4"],
  [".aac", "audio/aac"],
  [".ogg", "audio/ogg"],
  [".opus", "audio/ogg"],
  [".wav", "audio/wav"],
  [".flac", "audio/flac"],
]);

const MAX_DEPTH = 4;

fs.mkdirSync(config.listeningDir, { recursive: true });

function toId(relative) {
  return relative.split(path.sep).join("/");
}

/**
 * Resolve an id to a file inside the library, or null.
 *
 * The id may be a bare filename (`listening-1.mp3`) or a relative path
 * (`municipal-2025/listening-1.mp3`); both are resolved beneath the root and
 * rejected if the result escapes it.
 *
 * An id *without* an extension names a track by stem: the first supported file
 * whose name matches is used. Papers therefore declare `…/listening-1` and the
 * host may supply `.mp3`, `.m4a` or `.wav` without a content edit.
 */
function fromId(id) {
  const normalised = path.posix.normalize(String(id ?? "").replace(/\\/g, "/"));

  if (!normalised || normalised.startsWith("/") || normalised.startsWith("../")) {
    return null;
  }

  if (normalised === ".." || normalised.includes("\0")) return null;

  const root = path.resolve(config.listeningDir);

  const resolveInside = (relative) => {
    const absolute = path.resolve(root, relative);
    return absolute !== root && absolute.startsWith(root + path.sep) ? absolute : null;
  };

  const extension = path.extname(normalised).toLowerCase();

  if (extension && AUDIO_TYPES.has(extension)) {
    const absolute = resolveInside(normalised);

    if (!absolute) return null;

    return { absolute, relative: normalised, type: AUDIO_TYPES.get(extension) };
  }

  if (extension) return null;

  // No extension: treat the id as a stem and look for any supported container.
  const stem = normalised;
  const directory = resolveInside(path.posix.dirname(stem));

  if (!directory) return null;

  let entries;

  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return null;
  }

  const base = path.posix.basename(stem).toLowerCase();
  const wanted = [...AUDIO_TYPES.keys()];

  const match = entries.find(
    (entry) =>
      entry.isFile() &&
      path.basename(entry.name, path.extname(entry.name)).toLowerCase() === base &&
      wanted.includes(path.extname(entry.name).toLowerCase())
  );

  if (!match) return null;

  const relative = toId(path.posix.join(stem, path.extname(match.name)));

  return {
    absolute: path.join(directory, match.name),
    relative,
    type: AUDIO_TYPES.get(path.extname(match.name).toLowerCase()),
  };
}

/** The file's stem is a usable fallback label; the paper supplies the real one. */
function titleFromFilename(filename) {
  const base = filename.slice(0, filename.length - path.extname(filename).length);

  const spaced = base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();

  if (!spaced) return base;

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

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

      const type = AUDIO_TYPES.get(path.extname(entry.name).toLowerCase());
      if (!type) continue;

      const relative = toId(path.relative(config.listeningDir, absolute));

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
        folder: segments.slice(0, -1).join(" / "),
        bytes: stat.size,
        modifiedAt: Math.round(stat.mtimeMs),
      });
    }
  }

  walk(config.listeningDir, 0);

  found.sort((a, b) => {
    if (a.folder !== b.folder) return a.folder.localeCompare(b.folder, "ru");
    return a.title.localeCompare(b.title, "ru");
  });

  return found;
}

export function listListening() {
  return scan();
}

/**
 * Stream one track.
 *
 * Range support matters here for the same reason it does for PDFs: a 20-minute
 * listening track is a few megabytes, and the player seeks inside it. Without
 * `Accept-Ranges` every seek would re-download from zero.
 */
export function streamListening(req, res, id) {
  const file = fromId(id);

  if (!file) throw new HttpError(404, "Аудиозапись не найдена");

  let stat;

  try {
    stat = fs.statSync(file.absolute);

    if (!stat.isFile()) throw new Error("not a file");
  } catch {
    throw new HttpError(404, "Аудиозапись не найдена");
  }

  const baseHeaders = {
    "Content-Type": file.type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
  };

  const range = req.headers.range;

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

/** True when a paper's `audioFile` resolves to a real file on this host. */
export function listeningExists(id) {
  const file = fromId(id);

  if (!file) return false;

  try {
    return fs.statSync(file.absolute).isFile();
  } catch {
    return false;
  }
}

export function registerListeningRoutes(route, { requireUser }) {
  route("GET", /^\/api\/listening$/, async (req, res) => {
    requireUser(req);
    sendJson(res, 200, { tracks: listListening() });
  });

  route("GET", /^\/api\/listening\/(.+)\/file$/, async (req, res, params) => {
    requireUser(req);
    streamListening(req, res, params[0]);
  });

  route("HEAD", /^\/api\/listening\/(.+)\/file$/, async (req, res, params) => {
    requireUser(req);

    const file = fromId(params[0]);

    if (!file) throw new HttpError(404, "Аудиозапись не найдена");

    let stat;

    try {
      stat = fs.statSync(file.absolute);
    } catch {
      throw new HttpError(404, "Аудиозапись не найдена");
    }

    res.writeHead(200, {
      "Content-Type": file.type,
      "Accept-Ranges": "bytes",
      "Content-Length": stat.size,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    });

    res.end();
  });
}
