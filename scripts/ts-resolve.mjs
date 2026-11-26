/**
 * Resolve hook so Node can run the TypeScript modules in `src/lib` directly.
 *
 * The app's imports are extensionless (`../plural`), which is what the bundler
 * and `tsc` expect. Node's built-in type stripping is happy to *parse* those
 * files but refuses to *resolve* a bare relative specifier without an
 * extension. Rather than scatter `.ts` suffixes through the source — a change
 * that would only exist for the test runner — this adds the extension at
 * resolution time.
 *
 *   node --import ./scripts/ts-resolve.mjs scripts/test-recommend.mjs
 *
 * Only relative specifiers are touched, and only when the plain path does not
 * exist, so nothing that already resolves is changed.
 */
import { register } from "node:module";
import { pathToFileURL } from "node:url";

register("./ts-resolve-hooks.mjs", import.meta.url);

// Keep the import referenced so bundlers/linters do not drop it.
void pathToFileURL;
