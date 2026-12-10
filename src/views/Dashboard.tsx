import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";

import { papers } from "../content";
import { getCombinedStats, loadPaperProgress } from "../lib/paperStats";
import { taskWordGenitive } from "../lib/plural";

import EduXpPanel from "../components/EduXpPanel/EduXpPanel";
import Polls from "../components/Polls/Polls";
import Recommendations from "../components/Recommendations/Recommendations";

import "./Dashboard.css";

function greeting() {
  const hour = new Date().getHours();

  if (hour < 5) return "Доброй ночи";
  if (hour < 12) return "Доброе утро";
  if (hour < 18) return "Добрый день";

  return "Добрый вечер";
}

const today = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
}).format(new Date());

export default function Dashboard() {
  const paper = papers[0];

  const saved = useMemo(() => loadPaperProgress(paper), [paper]);

  // Answers are not persisted, so the counts come from the snapshots written on
  // every save; untimed practice runs contribute too.
  const stats = useMemo(() => getCombinedStats(paper), [paper]);

  const savedSection = saved
    ? stats.sections[saved.sectionIndex]?.title ?? null
    : null;

  const started = stats.answered > 0;

  return (
    <div className="app-page dashboard-page">
      <header className="app-page-head">
        <h1>{greeting()}</h1>

        <div className="app-page-head-side">
          <div className="app-page-meta">{today}</div>
        </div>
      </header>

      <div className="panel-grid">
        {/* PAPER ---------------------------------------------------- */}

        <section className="panel panel--7">
          <div className="panel-head">
            <h2 className="panel-title">Вариант</h2>
            <Link className="panel-link" to="/papers">
              Все варианты
            </Link>
          </div>

          <div className="dash-paper">
            <h3>{paper.title}</h3>

            <p className="dash-paper-meta">
              {paper.level} · {paper.year} · {paper.duration} мин
              {savedSection ? ` · остановились на «${savedSection}»` : ""}
            </p>
          </div>

          <div className="dash-progress">
            <div className="dash-progress-head">
              <span>
                {stats.answered} из {stats.total} {taskWordGenitive(stats.total)}
              </span>
              <span className="dash-progress-pct">{stats.progress}%</span>
            </div>

            <div
              className="bar"
              role="progressbar"
              aria-label="Прогресс по варианту"
              aria-valuemin={0}
              aria-valuemax={stats.total}
              aria-valuenow={stats.answered}
            >
              <span style={{ width: `${stats.progress}%` }} />
            </div>
          </div>

          <div className="dash-actions">
            <Link className="dash-cta" to={`/paper/${paper.id}`}>
              {started || saved ? "Продолжить" : "Начать вариант"}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>

            <Link
              className="dash-cta dash-cta--ghost"
              to={`/practice/${paper.id}/${paper.sections[0]?.id ?? ""}`}
            >
              Первый раздел
            </Link>
          </div>
        </section>

        {/* SECTIONS ------------------------------------------------ */}

        <section className="panel panel--5 dash-sections-panel">
          <div className="panel-head">
            <h2 className="panel-title">Разделы</h2>
            <Link className="panel-link" to={`/paper/${paper.id}`}>
              К варианту
            </Link>
          </div>

          <ul className="dash-sections">
            {stats.sections.map((section) => (
              <li key={section.id} className="dash-section">
                <Link
                  className="dash-section-link"
                  to={`/practice/${paper.id}/${section.id}`}
                >
                  <span className="dash-section-name">{section.title}</span>
                  <span className="dash-section-meta">
                    {section.answered}/{section.total}
                  </span>
                </Link>

                <div className="bar">
                  <span
                    style={{
                      width: `${
                        section.total === 0
                          ? 0
                          : (section.answered / section.total) * 100
                      }%`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* EDUXP ---------------------------------------------------- */}

        <EduXpPanel />

        {/* RECOMMENDATIONS ------------------------------------------ */}

        <Recommendations />

        {/* POLL ----------------------------------------------------- */}

        <Polls />
      </div>
    </div>
  );
}
