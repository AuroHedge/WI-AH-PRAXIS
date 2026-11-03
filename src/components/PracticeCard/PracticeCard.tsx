import { Link } from "react-router-dom";
import { ArrowRight, Timer } from "lucide-react";

import type { Paper, PaperSection } from "../../types/paper";
import { getPracticeStats } from "../../lib/paperStats";
import { loadProgress } from "../../lib/storage";

import "./PracticeCard.css";

type Props = {
  paper: Paper;
  section: PaperSection;
  /** 1-based position, used only for the small index label. */
  index: number;
};

export default function PracticeCard({ paper, section, index }: Props) {
  const key = `${paper.id}-${section.id}`;
  const saved = loadProgress(`practice-${key}`);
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

        <span className="practice-card-flag">
          <Timer size={12} aria-hidden="true" />
          без таймера
        </span>
      </div>

      <h3>{title}</h3>

      <p>
        {stats.total} {stats.total === 1 ? "задание" : "заданий"}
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
