import { LayoutGrid, Timer } from "lucide-react";

import { papers } from "../content";

import PaperCard from "../components/PaperCard/PaperCard";
import PracticeCard from "../components/PracticeCard/PracticeCard";

import "./Papers.css";

export default function Papers() {
  return (
    <div className="app-page papers-page">
      <div className="page-ambient" aria-hidden="true" />

      <header className="app-page-head">
        <div>
          <span className="eyebrow">Задания</span>
          <h1>Практика</h1>
          <p>
            Два режима: полный мок с таймером, как на олимпиаде, — или отдельный
            раздел без ограничения времени, когда хочется спокойно разобрать
            формат.
          </p>
        </div>

        <div className="app-page-meta">
          {papers.length} вариант · 4 раздела
        </div>
      </header>

      {/* TIMED MOCKS ------------------------------------------------ */}

      <section className="papers-block">
        <div className="papers-block-head">
          <span className="papers-block-icon">
            <Timer size={14} aria-hidden="true" />
          </span>

          <div>
            <h2>Тайминговые моки</h2>
            <p>Полный вариант с обратным отсчётом. 180 минут на всё.</p>
          </div>
        </div>

        <div className="papers-grid">
          {papers.map((paper) => (
            <PaperCard key={paper.id} paper={paper} />
          ))}
        </div>
      </section>

      {/* UNTIMED PRACTICE ------------------------------------------- */}

      <section className="papers-block">
        <div className="papers-block-head">
          <span className="papers-block-icon papers-block-icon--amber">
            <LayoutGrid size={14} aria-hidden="true" />
          </span>

          <div>
            <h2>Практика без таймера</h2>
            <p>
              Разделы по отдельности. Таймер выключен, прогресс считается
              отдельно по каждому разделу.
            </p>
          </div>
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
    </div>
  );
}
