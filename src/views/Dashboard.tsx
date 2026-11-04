import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Pause, Play } from "lucide-react";

import { papers } from "../content";
import { getCombinedStats } from "../lib/paperStats";
import { loadProgress } from "../lib/storage";
import {
  POMODORO,
  formatClock,
  pomodoroRound,
  useFocus,
} from "../lib/focusStore";

import EduXpPanel from "../components/EduXpPanel/EduXpPanel";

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

function plural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;

  return many;
}

export default function Dashboard() {
  const paper = papers[0];
  const focus = useFocus();

  const focusRound = pomodoroRound(focus);

  const saved = useMemo(() => loadProgress(paper.id), [paper.id]);

  // Answers are not persisted, so the counts come from the snapshots written on
  // every save; untimed practice runs contribute too.
  const stats = useMemo(() => getCombinedStats(paper), [paper]);

  const savedSection = saved
    ? stats.sections[saved.sectionIndex]?.title ?? null
    : null;

  const started = stats.answered > 0;

  const todaySessions = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    return focus.sessions.filter((session) => session.at >= startOfDay.getTime());
  }, [focus.sessions]);

  const todayMinutes = todaySessions.reduce(
    (sum, session) => sum + session.minutes,
    0
  );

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
                {stats.answered} из {stats.total}{" "}
                {plural(stats.total, "задания", "заданий", "заданий")}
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

        {/* FOCUS --------------------------------------------------- */}

        <section className="panel panel--5 dash-focus">
          <div className="panel-head">
            <h2 className="panel-title">Фокус</h2>
            <Link className="panel-link" to="/focus">
              Настроить
            </Link>
          </div>

          <div className="dash-focus-mode">
            <span className="dash-focus-mode-chip">
              {focus.mode === "pomodoro" ? "помодоро" : "сессия"}
            </span>

            <span className="dash-focus-mode-note">
              {focus.mode === "pomodoro"
                ? `${
                    focus.phase === "work" ? "работа" : "перерыв"
                  } · раунд ${focusRound}/${POMODORO.cycle}`
                : `сессия ${focus.minutes} мин`}
            </span>
          </div>

          <span
            className={`dash-focus-time${
              focus.remaining > 0 && focus.remaining <= 60 ? " is-low" : ""
            }${focus.remaining > 0 && focus.remaining <= 30 ? " is-critical" : ""}`}
          >
            {formatClock(focus.remaining === 0 ? focus.minutes * 60 : focus.remaining)}
          </span>

          <div className="dash-focus-actions">
            <button
              type="button"
              className="dash-cta"
              onClick={focus.running ? focus.pause : focus.start}
            >
              {focus.running ? <Pause size={14} /> : <Play size={14} />}
              {focus.running
                ? "Пауза"
                : focus.remaining === 0
                ? "Заново"
                : focus.remaining === focus.minutes * 60
                ? "Старт"
                : "Продолжить"}
            </button>

            {todaySessions.length > 0 ? (
              <span className="dash-focus-meta">
                сегодня {todaySessions.length} · {todayMinutes} мин
              </span>
            ) : null}
          </div>
        </section>

        {/* SECTIONS ------------------------------------------------ */}

        <section className="panel panel--12">
          <div className="panel-head">
            <h2 className="panel-title">Разделы</h2>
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
      </div>
    </div>
  );
}
