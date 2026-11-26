import type { Paper } from "../../types/paper";
import type { Attempt } from "../attemptStore";
import type { LearnerSignal } from "./types";

import { getCombinedStats } from "../paperStats";
import { buildSignal } from "./signal";

/**
 * `buildSignal` with the answered counts read from saved progress.
 *
 * The pure builder takes the counters as an argument so it has no storage
 * dependency and can be tested in Node; this wrapper is the one place that
 * knows where those counters come from. Keeping it separate is what lets the
 * test suite assert the recommender's decisions without a browser.
 */
export function signalFromProgress(
  papers: Paper[],
  attempts: Attempt[],
  focusMinutes = 0,
  now = Date.now()
): LearnerSignal {
  return buildSignal(
    papers,
    attempts,
    (paper) => getCombinedStats(paper),
    focusMinutes,
    now
  );
}
