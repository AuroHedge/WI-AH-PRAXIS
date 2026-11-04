/**
 * Re-add the cross-platform optional native bindings to package-lock.json.
 *
 * npm prunes `optionalDependencies` for platforms other than the one it ran on,
 * so a lockfile generated on Windows keeps only the `*-win32-x64-msvc` entries.
 * `npm ci` on Linux/macOS then installs no native binding at all and
 * `vite build` fails with "Cannot find module @rolldown/binding-<platform>".
 * Removing such a binding from `package.json` is not enough — the lock has to
 * carry every platform's entry, which is why this script exists.
 *
 * It walks every declared optional dependency of every locked package, asks the
 * registry (through `npm view`, so the user's registry/proxy config applies)
 * for the exact pin, and inserts the missing entries plus anything those
 * entries depend on. Run it from the repo root after changing dependencies on
 * Windows:
 *
 *   node scripts/fix-lockfile-platforms.mjs
 *
 * It is idempotent: with a complete lockfile it changes nothing.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const lockPath = path.resolve("package-lock.json");
const lock = JSON.parse(fs.readFileSync(lockPath, "utf8"));
const packages = lock.packages;

/** Resolve one range to its registry manifest, honouring the npm config. */
function registryManifest(name, range) {
  const fields = [
    "version",
    "dist",
    "os",
    "cpu",
    "libc",
    "engines",
    "license",
    "bin",
    "dependencies",
    "optionalDependencies",
    "peerDependencies",
  ];

  const output = execFileSync(
    npm,
    ["view", `${name}@${range}`, ...fields, "--json"],
    { encoding: "utf8", shell: process.platform === "win32" }
  );

  const parsed = JSON.parse(output);
  const manifest = Array.isArray(parsed) ? parsed[parsed.length - 1] : parsed;

  if (!manifest?.version || !manifest?.dist?.tarball) {
    throw new Error(`${name}@${range}: registry returned no manifest`);
  }

  return { name, version: manifest.version, manifest };
}

/**
 * Missing (name, range, dev, optional) tuples, discovered from the lock itself.
 *
 * npm prunes optional packages that do not match the machine it ran on, and it
 * also drops the dependencies that only those pruned packages needed. Both show
 * up here; `dev` and `optional` are inherited from the parent so the restored
 * entries stay in the same install group they would have had.
 */
function collectMissing() {
  const missing = new Map();

  for (const [key, entry] of Object.entries(packages)) {
    const dev = entry.dev ?? false;

    for (const field of ["dependencies", "optionalDependencies"]) {
      const deps = entry[field];
      if (!deps) continue;

      const optional = field === "optionalDependencies" || Boolean(entry.optional);

      for (const [name, range] of Object.entries(deps)) {
        if (packages[`node_modules/${name}`]) continue;

        // A missing hard dependency of the root manifest is a real lock bug;
        // everything else was pruned by a platform-specific install.
        if (field === "dependencies" && key === "") continue;

        missing.set(name, { name, range, dev, optional });
      }
    }
  }

  return missing;
}

const added = [];

/** Breadth-first: add a binding, then whatever that binding depends on. */
function ensureDeps(entry) {
  for (const field of ["dependencies", "optionalDependencies"]) {
    const deps = entry.manifest[field];
    if (!deps) continue;

    const optional = field === "optionalDependencies" || entry.optional;

    for (const [name, range] of Object.entries(deps)) {
      if (packages[`node_modules/${name}`]) continue;

      add(name, range, entry.dev, optional);
    }
  }
}

function add(name, range, dev, optional) {
  const key = `node_modules/${name}`;

  if (packages[key]) return;

  const { version, manifest } = registryManifest(name, range);

  const entry = {
    version,
    resolved: manifest.dist.tarball,
    integrity: manifest.dist.integrity,
  };

  if (manifest.cpu) entry.cpu = manifest.cpu;
  if (dev) entry.dev = true;
  if (manifest.license) entry.license = manifest.license;
  if (manifest.libc) entry.libc = manifest.libc;
  if (manifest.os) entry.os = manifest.os;
  if (optional) entry.optional = true;
  if (manifest.engines) entry.engines = manifest.engines;
  if (manifest.bin) entry.bin = manifest.bin;
  if (manifest.dependencies) entry.dependencies = manifest.dependencies;

  packages[key] = entry;
  added.push(`${name}@${version}`);
  console.log(`+ ${name}@${version}`);

  ensureDeps({ manifest, dev, optional });
}

// Optional bindings are pruned; retry until a pass finds nothing new, because
// adding a binding can reveal dependencies of its own.
for (;;) {
  const missing = collectMissing();

  if (missing.size === 0) break;

  for (const { name, range, dev, optional } of missing.values()) {
    add(name, range, dev, optional);
  }
}

if (added.length === 0) {
  console.log("Lockfile already has every platform binding.");
  process.exit(0);
}

// npm writes `packages` sorted by key.
lock.packages = Object.fromEntries(
  Object.entries(packages).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
);

fs.writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);

console.log(`\nAdded ${added.length} entries to package-lock.json.`);
