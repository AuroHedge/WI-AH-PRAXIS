import { Link } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";

import type { Paper } from "../../types/paper";
import { getCombinedStats } from "../../lib/paperStats";
import { plural, taskWord } from "../../lib/plural";

import "./PracticeCard.css";

type Props = {
  paper: Paper;
  /** Graded sections, in paper order. */
  sections: Array<{ id: string }>;
};

/**
 * Untimed practice for a whole variant, as one button.
 *
 * Practice used to be a grid of one tile per section, which made the reader pick
 * a section before they could start and left the run dead in the water after the
 * first block. Untimed mode is a single path now: this button opens the first
 * unfinished section and every checked block offers the next one, so the paper
 * walks itself section by section.
 *
 * Progress is the merged mock + practice view, because "continue" should mean
 * "from where you left off", whichever mode got you there.
 */
export default function PracticeCard({ paper, sections }: Props) {
  const stats = getCombinedStats(paper);

  // Resume at the first section still short of its total. A finished paper
  // opens again from the top rather than refusing.
  const next =
    sections.find((section) => {
      const stat = stats.sections.find((row) => row.id === section.id);

      return stat ? stat.answered < stat.total : true;
    }) ?? sections[0];

  return (
    <article className="practice-card practice-card--paper">
      <div className="practice-card-top">
        <span className="practice-card-index">
          {paper.level} · {paper.year}
        </span>
      </div>

      <h3>Все разделы</h3>

      <p>
        {stats.total} {taskWord(stats.total)} · {sections.length}{" "}
        {plural(sections.length, "раздел", "раздела", "разделов")}
      </p>

      <div className="practice-card-progress">
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${stats.progress}%` }}
          />
        </div>
        <span>
          {stats.answered}/{stats.total}
        </span>
      </div>

      <Link
        className="practice-card-action"
        to={`/practice/${paper.id}/${next.id}`}
      >
        {stats.answered > 0 ? "Продолжить" : "Начать"}
        <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </article>
  );
}
