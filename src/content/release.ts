/**
 * Release metadata.
 *
 * One place, because the banner, the settings screen and the docs all quote the
 * same strings. Bumping a release means editing this file and nothing else.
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
