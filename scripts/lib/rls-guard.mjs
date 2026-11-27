/**
 * The decisions `secure-db.mjs` makes, as pure functions.
 *
 * These are separated from the script for one reason: the script's entire value
 * is that it refuses in the dangerous case, and a guarantee that is only
 * asserted in prose is not a guarantee. A pure function can be pinned by a test
 * with no database at all.
 *
 * The domain is small but the failure is expensive — enabling RLS in a way that
 * also applies to the application's own role takes the site down, and the
 * symptom points at credentials rather than at the change that caused it.
 */

/**
 * Would RLS apply to this connection, i.e. would enabling it break the app?
 *
 * Row-Level Security is bypassed by a table's owner, by a superuser, and by a
 * role with `BYPASSRLS`. Any *other* role is subject to it — and with no policy
 * (which is the intent here) the default is deny.
 *
 * The app connects as the owner, so this returns false for a correctly
 * configured `DATABASE_URL` and true for the dangerous ones: an `anon` key, a
 * restricted role, or a role that merely has table privileges.
 */
export function rlsAppliesToUs(state) {
  if (!state) return true;

  const owner = typeof state.owner === "string" ? state.owner : null;
  const role = typeof state.role === "string" ? state.role : null;

  // `is_superuser` comes back as the text 'on' from current_setting().
  const superuser = state.superuser === "on" || state.superuser === true;

  return !(superuser || state.bypassrls === true || (owner !== null && owner === role));
}

/**
 * What still looks wrong after applying the hardening.
 *
 * Empty means the table is closed to the Data API and the app's own path was
 * not broken by the change. Anything non-empty must fail the script rather than
 * print a reassuring summary over a half-applied fix.
 */
export function hardenedProblems(after, heldGrants, appQueryError) {
  const problems = [];

  if (!after) {
    problems.push("table public.kv is not visible after applying");
    return problems;
  }

  if (!after.rls_enabled) problems.push("RLS is still disabled");
  if (after.rls_forced) problems.push("RLS is FORCED (the app will be denied)");
  if (Array.isArray(heldGrants) && heldGrants.length > 0) {
    problems.push("API roles still hold table grants");
  }

  if (appQueryError) {
    problems.push(`the app's own query now fails: ${appQueryError}`);
  }

  return problems;
}

/**
 * A session count that looks like someone else has been writing.
 *
 * One row is one logged-in device. A beta of ~34 testers produces tens of rows
 * over a week, not hundreds; a number far above the roster means the table was
 * used by something other than the app. This is a hint for a human, never proof
 * either way — which is why it returns a warning string and never blocks.
 */
export function sessionCountWarning(count, accounts) {
  if (!Number.isFinite(count) || !Number.isFinite(accounts)) return null;

  if (accounts <= 0) return null;

  // Generous on purpose: several devices per tester, plus stale rows.
  const plausible = accounts * 12;

  if (count <= plausible) return null;

  return (
    `${count} session rows for ${accounts} accounts — more than expected. ` +
    "Treat every session as forfeit and rotate the database password."
  );
}
