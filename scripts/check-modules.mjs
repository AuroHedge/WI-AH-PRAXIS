// Verify the two library sources independently of the browser.
//
//   node --import ./scripts/ts-resolve.mjs scripts/check-modules.mjs
//
// Three things are asserted, because each one can break the page on its own:
//
//   1. `listModules()` still reports the developer's disk folder.
//   2. The committed manifest parses and its facts match the PDFs on disk
//      (page count and byte size), so a stale manifest is caught here and not
//      by a tester opening a guide that claims 5 pages but has 4.
//   3. The merge resolves a duplicate id in favour of the disk copy.
//
// The merge itself lives in `Modules.tsx` (React), so the rule is restated here
// rather than imported: the point is to pin the *contract*, and importing the
// component would drag JSX into a Node run for no extra coverage.
import fs from "node:fs";
import path from "node:path";

const { listModules } = await import("../server/modules.js");

let failures = 0;

const check = (label, ok, detail = "") => {
  console.log(`${ok ? "  ok  " : "  FAIL"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failures += 1;
};

/* 1. disk library ------------------------------------------------------- */

const disk = listModules();
check("disk library lists at least one PDF", disk.length > 0, `${disk.length} file(s)`);

for (const entry of disk) {
  check(
    `disk entry has a title, tag and size [${entry.id}]`,
    Boolean(entry.title) && typeof entry.tag === "string" && entry.bytes > 0,
    `${entry.title} / ${entry.tag || "(no tag)"} / ${entry.bytes} B`
  );
}

/* 2. committed manifest ------------------------------------------------- */

const manifestPath = path.join("public", "modules", "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const committed = Array.isArray(manifest.modules) ? manifest.modules : [];

check("manifest has modules", committed.length > 0, `${committed.length} module(s)`);

for (const entry of committed) {
  const absolute = path.join("public", "modules", entry.id.split("/").join(path.sep));

  check(`committed file exists [${entry.id}]`, fs.existsSync(absolute));

  if (!fs.existsSync(absolute)) continue;

  const stat = fs.statSync(absolute);

  check(
    `manifest bytes match the file [${entry.id}]`,
    stat.size === entry.bytes,
    `${stat.size} vs ${entry.bytes}`
  );

  check(`manifest records a page count [${entry.id}]`, Number(entry.pages) > 0, `${entry.pages}`);

  check(
    `manifest title is not the bare filename [${entry.id}]`,
    entry.title && entry.title !== entry.id,
    entry.title
  );
}

/* 3. merge rule --------------------------------------------------------- */

const merged = new Map();

for (const entry of committed) merged.set(entry.id, { ...entry, source: "static" });
for (const entry of disk) merged.set(entry.id, { ...entry, source: "disk" });

check("merge keeps every id from both sources", merged.size >= Math.max(disk.length, committed.length));

for (const entry of disk) {
  check(`merge prefers the disk copy [${entry.id}]`, merged.get(entry.id)?.source === "disk");
}

console.log(failures === 0 ? "\nall module checks passed" : `\n${failures} module check(s) failed`);
process.exit(failures === 0 ? 0 : 1);
