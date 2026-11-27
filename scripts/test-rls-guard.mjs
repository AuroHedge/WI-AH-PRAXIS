/**
 * Tests for the RLS safety decisions in `scripts/lib/rls-guard.mjs`.
 *
 *   node scripts/test-rls-guard.mjs
 *
 * These are the checks that decide whether `npm run db:secure -- --apply` is
 * allowed to enable Row-Level Security. A wrong answer in either direction is
 * expensive: too permissive and it takes the site down, too cautious and the
 * table stays public.
 *
 * No database is involved. The script's DDL cannot be exercised against pg-mem
 * (it does not parse ENABLE ROW LEVEL SECURITY or REVOKE — verified), so the
 * decisions are kept pure and pinned here instead of being claimed in a
 * comment.
 */
import {
  hardenedProblems,
  rlsAppliesToUs,
  sessionCountWarning,
} from "./lib/rls-guard.mjs";

let pass = 0;
let fail = 0;

function check(name, condition, detail = "") {
  if (condition) {
    pass += 1;
    console.log(`  ok    ${name}`);
  } else {
    fail += 1;
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

console.log("\nrls guard");

const owner = {
  role: "postgres",
  owner: "postgres",
  superuser: "off",
  bypassrls: false,
  rls_enabled: false,
  rls_forced: false,
};

/* ---- would enabling RLS break the app? ---- */

check(
  "the table owner is not subject to RLS",
  rlsAppliesToUs(owner) === false
);

check(
  "a non-owner role IS subject to RLS",
  rlsAppliesToUs({ ...owner, role: "app_user" }) === true
);

check(
  "the anon role is subject to RLS",
  rlsAppliesToUs({ ...owner, role: "anon" }) === true
);

check(
  "a superuser is never subject to RLS",
  rlsAppliesToUs({ ...owner, role: "not_owner", superuser: "on" }) === false
);

check(
  "a BYPASSRLS role is never subject to RLS",
  rlsAppliesToUs({ ...owner, role: "not_owner", bypassrls: true }) === false
);

check(
  "an unknown state is treated as unsafe",
  rlsAppliesToUs(null) === true
);

check(
  "a missing role is treated as unsafe",
  rlsAppliesToUs({ ...owner, role: undefined }) === true
);

check(
  "ownership compares by name, not by shape",
  rlsAppliesToUs({ ...owner, role: "postgres", owner: "someone_else" }) === true
);

/* ---- is the fix actually complete? ---- */

const closed = { ...owner, rls_enabled: true, rls_forced: false };

check(
  "closed table with no grants has no problems",
  hardenedProblems(closed, [], null).length === 0
);

check(
  "RLS still off is a problem",
  hardenedProblems({ ...closed, rls_enabled: false }, [], null).length === 1
);

check(
  "FORCE RLS is a problem even though RLS is on",
  hardenedProblems({ ...closed, rls_forced: true }, [], null).length === 1
);

check(
  "a leftover anon grant is a problem",
  hardenedProblems(closed, [{ grantee: "anon" }], null).length === 1
);

check(
  "a broken app query is a problem",
  hardenedProblems(closed, [], "permission denied").length === 1
);

check(
  "an invisible table is a problem on its own",
  hardenedProblems(null, [], null).length === 1
);

check(
  "several faults are all reported, not just the first",
  hardenedProblems({ ...closed, rls_enabled: false, rls_forced: true }, [{}, {}], "boom").length === 4
);

/* ---- does the session count look like an intrusion? ---- */

check(
  "a normal beta session count is quiet",
  sessionCountWarning(18, 34) === null
);

check(
  "several devices per tester is still plausible",
  sessionCountWarning(200, 34) === null
);

check(
  "an implausible count warns",
  typeof sessionCountWarning(4000, 34) === "string"
);

check(
  "no accounts means no opinion rather than a division",
  sessionCountWarning(10, 0) === null
);

check(
  "a non-numeric count does not warn",
  sessionCountWarning(Number.NaN, 34) === null
);

console.log(`\n${pass} passed, ${fail} failed\n`);

process.exit(fail === 0 ? 0 : 1);
