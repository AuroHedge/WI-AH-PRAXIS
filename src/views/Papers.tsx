import { papers } from "../content";

import PaperCard from "../components/PaperCard/PaperCard";
import PracticeCard from "../components/PracticeCard/PracticeCard";
import PaperHistory from "../components/AttemptHistory/PaperHistory";

import "./Papers.css";

export default function Papers() {
  return (
    <div className="app-page papers-page">
      <header className="app-page-head">
        <h1>Задания</h1>
        <div className="app-page-meta">
          {papers.length} вариант · 4 раздела
        </div>
      </header>

      {/* FULL PAPER ------------------------------------------------ */}

      <section className="papers-block">
        <div className="papers-block-head">
          <h2>Полный вариант</h2>
          <span className="papers-block-meta">
            {papers[0]?.duration ?? 180} мин
          </span>
        </div>

        <div className="papers-grid">
          {papers.map((paper) => (
            <PaperCard key={paper.id} paper={paper} />
          ))}
        </div>
      </section>

      {/* SECTIONS --------------------------------------------------- */}

      <section className="papers-block">
        <div className="papers-block-head">
          <h2>По разделам</h2>
          <span className="papers-block-meta">без таймера</span>
        </div>

        <div className="practice-grid">
          {papers.flatMap((paper) =>
            paper.sections
              .filter((section) =>
                section.questions.some((question) => question.type !== "none")
              )
              .map((section, index) => (
                <PracticeCard
                  key={`${paper.id}-${section.id}`}
                  paper={paper}
                  section={section}
                  index={index + 1}
                />
              ))
          )}
        </div>
      </section>

      {/* HISTORY ---------------------------------------------------- */}

      {papers.map((paper) => (
        <section key={paper.id} className="papers-block">
          <div className="papers-block-head">
            <h2>История попыток</h2>
            <span className="papers-block-meta">{paper.title}</span>
          </div>

          <PaperHistory paper={paper} />
        </section>
      ))}
    </div>
  );
}
