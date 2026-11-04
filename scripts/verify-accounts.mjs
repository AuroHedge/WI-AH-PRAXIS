/**
 * Verify that every generated credential actually signs in.
 *
 * Reads a tab-separated `username<TAB>password` list from the file named on the
 * command line (default: accounts.tsv in the temp dir) and posts each pair to
 * the running API. Nothing is written back; passwords stay out of the repo.
 */
import fs from "node:fs";

const ORIGIN = process.env.PRAXIS_ORIGIN ?? "http://127.0.0.1:8787";
const file = process.argv[2];

if (!file) {
  console.error("Usage: node scripts/verify-accounts.mjs <accounts.tsv>");
  process.exit(2);
}

const rows = fs
  .readFileSync(file, "utf8")
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter(Boolean)
  .filter((line) => !line.startsWith("username"))
  .map((line) => {
    const [username, password] = line.split("\t");
    return { username, password };
  });

let ok = 0;
const failed = [];

for (const { username, password } of rows) {
  const response = await fetch(`${ORIGIN}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Praxis-Request": "1",
      Origin: ORIGIN,
    },
    body: JSON.stringify({ username, password }),
  });

  if (response.status === 200) {
    ok += 1;
    console.log(`ok    ${username}`);
  } else {
    const body = await response.text();
    failed.push(username);
    console.log(`FAIL  ${username}  ${response.status} ${body}`);
  }
}

console.log(`\n${ok}/${rows.length} signed in`);

if (failed.length) {
  console.log(`failed: ${failed.join(", ")}`);
  process.exitCode = 1;
}
