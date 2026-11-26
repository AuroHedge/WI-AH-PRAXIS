/**
 * The hook itself, registered by `ts-resolve.mjs`.
 *
 * Node 22 strips types but does not guess extensions. Try the exact path, then
 * `<path>.ts`, then `<path>/index.ts`. Nothing else is rewritten: a genuine
 * missing module must still fail loudly.
 */
import { existsSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const CANDIDATES = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

export async function resolve(specifier, context, nextResolve) {
  if (!specifier.startsWith(".")) return nextResolve(specifier, context);

  const parent = context.parentURL;

  if (!parent) return nextResolve(specifier, context);

  const base = new URL(specifier, parent);

  if (base.protocol !== "file:") return nextResolve(specifier, context);

  const path = fileURLToPath(base);

  for (const suffix of CANDIDATES) {
    const candidate = `${path}${suffix}`;

    // Files only: a directory must fall through to its `index.ts`, which is
    // what the bundler would have picked.
    if (isFile(candidate)) {
      return nextResolve(pathToFileURL(candidate).href, context);
    }
  }

  return nextResolve(specifier, context);
}
