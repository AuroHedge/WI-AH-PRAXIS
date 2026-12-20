import { Link } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";

import type { Paper, PaperSection } from "../../types/paper";
import { getPracticeStats, practiceStorageId } from "../../lib/paperStats";
import { taskWord } from "../../lib/plural";
import { loadProgress } from "../../lib/storage";

import "./PracticeCard.css";

type Props = {
  paper: Paper;
  section: PaperSection;
  /** 1-based position, used only for the small index label. */
  index: number;
};

/**
 * One section of one paper, as a tile.
 *
 * The four sections of a paper are the unit a student actually practises, so
 * this stays a per-section tile — the panel above it is what changes variant,
 * not the card. A card is a plain link into the section's practice slot; the
 * untimed run then hands off to the next section on its own once this one is
 * checked.
 */
export default function PracticeCard({ paper, section, index }: Props) {
  const saved = loadProgress(practiceStorageId(paper, section.id));
  const stats = getPracticeStats(paper, section);

  const minutes = (() => {
    if (typeof section.duration === "number") return section.duration;

    const match = /\((\d+)\s*min\)/i.exec(section.title);

    return match ? Number(match[1]) : 0;
  })();

  const title = section.title.replace(/\s*\(.*?\)\s*$/, "").trim();

  return (
    <Link className="practice-card" to={`/practice/${paper.id}/${section.id}`}>
      <div className="practice-card-top">
        <span className="practice-card-index">
          {String(index).padStart(2, "0")}
        </span>
      </div>

      <h3>{title}</h3>

      <p>
        {stats.total} {taskWord(stats.total)}
        {minutes > 0 ? ` · ~${minutes} мин` : ""}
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

      <span className="practice-card-go">
        {saved ? "Продолжить" : "Открыть"}
        <ArrowRight size={14} aria-hidden="true" />
      </span>
    </Link>
  );
}
