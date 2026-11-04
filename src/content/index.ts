import type { Paper } from "../types/paper";

import municipal2025 from "./papers/municipal2025";
import municipal2025Nine from "./papers/municipal2025Nine";
import municipal2025Eight from "./papers/municipal2025Eight";

/**
 * The municipal-stage 2025–2026 papers, hardest first: the dashboard features
 * `papers[0]`, and the older student should land on the older paper.
 *
 * The 10–11 paper was renamed to the year-and-grade id, so its old key lives in
 * `legacyIds`; progress and attempt history written under it still resolve.
 */
export const papers: Paper[] = [
  municipal2025,
  municipal2025Nine,
  municipal2025Eight,
];

/** Look a paper up by its current id, or by one it used to be stored under. */
export function paperById(id: string): Paper | undefined {
  return papers.find(
    (paper) => paper.id === id || paper.legacyIds?.includes(id)
  );
}

/**
 * Every id a paper's saved state may live under. Progress is written under the
 * current id, but a paper that was renamed still has rows from before.
 */
export function paperStorageIds(paper: Paper): string[] {
  return [paper.id, ...(paper.legacyIds ?? [])];
}
