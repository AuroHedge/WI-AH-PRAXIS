/**
 * Naming rules for the module library.
 *
 * The library's whole contract is "filename = title, subfolder chain = tag",
 * and it is stated once here because three places must agree on it:
 *
 *   - `server/modules.js`, which scans a developer's `DATA_DIR/modules`;
 *   - `scripts/build-module-manifest.mjs`, which scans the committed
 *     `public/modules` catalogue and writes the manifest every host serves;
 *   - the docs, which quote the same two examples.
 *
 * If a rule lived only in the scanner, the manifest generator would drift and a
 * file would be titled one thing on a laptop and another on the deployment.
 */

const PDF_EXT = ".pdf";

/** `audio_task_2` -> `Audio task 2`; the filename is the title, tidied. */
export function titleFromFilename(filename) {
  const base = filename.toLowerCase().endsWith(PDF_EXT)
    ? filename.slice(0, -PDF_EXT.length)
    : filename;

  const spaced = base.replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();

  if (!spaced) return base;

  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * The folder chain above a file, as the tag the list groups by.
 *
 * `Relative/path` always uses `/` here: ids are URL-safe and stable across
 * platforms, so a Windows path separator must never reach a tag.
 */
export function tagFromId(id) {
  const segments = String(id ?? "").split("/");

  return segments.slice(0, -1).join(" / ");
}
