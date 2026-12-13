import { papers, paperStorageIds } from "../content";
import { useAllAttempts } from "../lib/attemptStore";
import { plural } from "../lib/plural";

import PaperCard from "../components/PaperCard/PaperCard";
import PracticeCard from "../components/PracticeCard/PracticeCard";
import PaperHistory from "../components/AttemptHistory/PaperHistory";

import "./Papers.css";

/** "7–8 классы" → "7–8" for the small group label. */
function gradeLabel(level: string) {
  return level.replace(/\s*класс(ы)?$/i, "").trim();
}

function sectionsOf(paper: (typeof papers)[number]) {
  return paper.sections.filter((section) =>
    section.questions.some((question) => question.type !== "none")
  );
}

export default function Papers() {
  const attempts = useAllAttempts();

  const minutes = papers.map((paper) => paper.duration);
  const shortest = Math.min(...minutes);
  const longest = Math.max(...minutes);

  // Only papers that have a checked run get a history block. A heading and an
  // "ещё не проходили" line under every paper is a page of placeholders; the
  // history is useful exactly when it exists.
  const history = papers.filter((paper) => {
    const ids = paperStorageIds(paper);

    return attempts.some((row) => ids.includes(row.paperId));
  });

  return (
    <div className="app-page papers-page">
      <header className="app-page-head">
        <h1>Задания</h1>
        <div className="app-page-meta">
          {papers.length} {plural(papers.length, "вариант", "варианта", "вариантов")} · муниципальный этап
        </div>
      </header>

      {/* FULL PAPER ------------------------------------------------ */}

      <section className="papers-block">
        <div className="papers-block-head">
          <h2>Полный вариант</h2>
          <span className="papers-block-meta">
            {shortest === longest
              ? `${shortest} мин`
              : `${shortest}–${longest} мин`}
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

        {papers.map((paper) => {
          const sections = sectionsOf(paper);

          return (
            <div className="practice-group" key={paper.id}>
              <span className="practice-group-label">
                {gradeLabel(paper.level)}
              </span>

              <div className="practice-grid">
                {sections.map((section, index) => (
                  <PracticeCard
                    key={`${paper.id}-${section.id}`}
                    paper={paper}
                    section={section}
                    index={index + 1}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* HISTORY ---------------------------------------------------- */}

      {history.length > 0 ? (
        <section className="papers-block">
          <div className="papers-block-head">
            <h2>История попыток</h2>
            <span className="papers-block-meta">
              проверенные работы
            </span>
          </div>

          {history.map((paper) => (
            <div className="practice-group" key={paper.id}>
              <span className="practice-group-label">
                {gradeLabel(paper.level)}
              </span>

              <PaperHistory paper={paper} />
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
