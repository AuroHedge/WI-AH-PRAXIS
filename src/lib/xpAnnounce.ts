import { XP_NOTIFICATIONS } from "../content/notifications";
import { levelProgress } from "./levels";
import type { Award } from "./levelStore";
import { levelUpIfCrossed } from "./levelUp";
import { notify } from "./notify";

/**
 * Announce an XP award.
 *
 * There are exactly two places that pay XP — a checked run and a finished
 * focus session — and both go through here, so every award looks the same
 * wherever it came from. The card is keyed: two awards in one tick replace each
 * other instead of stacking, and the number the student sees is the latest one.
 *
 * A level crossing is layered on top of the award: the toast still reports the
 * XP, and `LevelUpOverlay` takes the screen for its beat. The overlay listens
 * for the event this module raises, so the detection lives here once.
 */
export function announceXp(award: Award, options: { force?: boolean } = {}) {
  if (award.gained <= 0) {
    // A re-check of an already-paid run is worth a quiet note, not a party.
    notify({
      ...XP_NOTIFICATIONS.unchanged(award.xp, levelProgress(award.xp).title),
      key: "xp",
      force: options.force,
    });

    return;
  }

  // `award.xp` is the total after the award, so the previous total is the
  // difference. Comparing them is what detects the crossing.
  levelUpIfCrossed(award.xp - award.gained, award.xp);

  const progress = levelProgress(award.xp);

  notify({
    ...XP_NOTIFICATIONS.awarded(award.gained, award.xp, progress.title),
    confetti: true,
    key: "xp",
    force: options.force,
  });
}
