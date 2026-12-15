import type { Paper } from "../types/paper";

import municipal2026 from "./papers/municipal2026";
import municipal2026Nine from "./papers/municipal2026Nine";
import municipal2026Eight from "./papers/municipal2026Eight";
import municipal2025 from "./papers/municipal2025";
import municipal2025Nine from "./papers/municipal2025Nine";
import municipal2025Eight from "./papers/municipal2025Eight";
import municipal2024 from "./papers/municipal2024";
import municipal2024Nine from "./papers/municipal2024Nine";
import municipal2024Eight from "./papers/municipal2024Eight";

/**
 * The municipal-stage papers, hardest first and newest year first: the
 * dashboard features `papers[0]`, and the older student should land on the
 * older paper.
 *
 * The 10–11 paper was renamed to the year-and-grade id, so its old key lives in
 * `legacyIds`; progress and attempt history written under it still resolve.
 *
 * 2024–2025 ids carry the full grade suffix. `municipal-2024` alone is not one
 * of them: that key belongs to the 2025–2026 10–11 paper's history.
 */
export const papers: Paper[] = [
  municipal2026,
  municipal2026Nine,
  municipal2026Eight,
  municipal2025,
  municipal2025Nine,
  municipal2025Eight,
  municipal2024,
  municipal2024Nine,
  municipal2024Eight,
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
