/**
 * Release metadata.
 *
 * One place, because the banner, the settings screen and the docs all quote the
 * same strings. Bumping a release means editing this file and nothing else.
 *
 * ── how the name and the number are chosen ───────────────────────────────
 *
 * The number is plain semantic versioning, read as `major.minor`:
 *
 *   major — the ladder's arithmetic changed, or a stored key became
 *           incompatible without a migration. Existing accounts could lose XP
 *           or progress, so a major bump is a promise that they will not.
 *   minor — anything a returning student can see or do differently: a new
 *           screen, a reworked flow, a new award rule. Minor bumps are
 *           frequent and never break stored data.
 *
 * Starting at 0.4 records that this is still a beta: the schema and the XP
 * model are still allowed to move, and 1.0 is reserved for the day the paper
 * content and the ladder are both considered settled.
 *
 * The name is a separate, human label chosen per minor line — one word, read
 * as a codename rather than a feature list. It is not derived from the number,
 * because the two answer different questions: the number says how compatible a
 * release is, the name makes it easy to talk about ("the Aurora beta"). A new
 * name lands with each minor bump; patch-level fixes keep the current name.
 *
 *   Aurora 0.4  — liquid glass on the dashboard, folder-driven module library
 *
 * There is deliberately no separate "build" number: the commit hash already
 * identifies an exact build, and a fourth number that nobody reads is just one
 * more thing to bump and forget.
 * ─────────────────────────────────────────────────────────────────────────
 */
export const RELEASE = {
  /** Short label shown in the ribbon. */
  channel: "closed beta test",

  /** The release's own name, shown beside the channel. */
  version: "Aurora 0.4",

  /** Greek letter used as the ribbon's mark. */
  greek: "β",
} as const;

/** The ribbon's full line: channel first, version in parentheses. */
export const RELEASE_LINE = `${RELEASE.channel} | (${RELEASE.version})`;
