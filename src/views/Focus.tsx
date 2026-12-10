import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Pause,
  Play,
  Plus,
  ArrowCounterClockwise,
  Trash,
} from "@phosphor-icons/react";

import {
  FOCUS_PRESETS,
  POMODORO,
  clockFraction,
  formatClock,
  pomodoroRound,
  useFocus,
} from "../lib/focusStore";

import "./Focus.css";

export default function Focus() {
  const focus = useFocus();
  const [draft, setDraft] = useState("");

  const {
    minutes,
    remaining,
    running,
    tasks,
    sessions,
    mode,
    phase,
    round,
    start,
    pause,
    reset,
    setMinutes,
    setMode,
    addTask,
    toggleTask,
    removeTask,
  } = focus;

  const fraction = clockFraction(focus);

  const todaySessions = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    return sessions.filter((session) => session.at >= startOfDay.getTime());
  }, [sessions]);

  const todayMinutes = todaySessions.reduce(
    (sum, session) => sum + session.minutes,
    0
  );

  const doneTasks = tasks.filter((task) => task.done).length;

  const state =
    remaining === 0
      ? "завершён"
      : running
      ? "идёт"
      : remaining === minutes * 60
      ? "готов"
      : "пауза";

  // A break keeps the number of the round it follows; `pomodoroRound` owns the
  // rule so the rail, the dashboard card and this panel cannot drift apart.
  const roundNumber = pomodoroRound(focus);

  const phaseLabel =
    mode === "pomodoro"
      ? `${
          phase === "work"
            ? "работа"
            : round === 0
            ? "длинный перерыв"
            : "короткий перерыв"
        } · круг ${roundNumber}/${POMODORO.cycle}`
      : null;

  return (
    <div className="app-page focus-page">
      <header className="app-page-head">
        <h1>Фокусировка</h1>
        <div className="app-page-meta">
          сегодня · {todaySessions.length} сессий · {todayMinutes} мин
        </div>
      </header>

      <div className="panel-grid">
        {/* TIMER ---------------------------------------------------- */}

        <section className="panel panel--7 focus-timer-panel">
          <div className="panel-head">
            <h2 className="panel-title">Таймер</h2>
            <span className={`focus-state${running ? " is-running" : ""}`}>
              {state}
            </span>
          </div>

          <div className="focus-modes" role="group" aria-label="Режим таймера">
            <button
              type="button"
              className={`focus-mode${mode === "plain" ? " is-selected" : ""}`}
              aria-pressed={mode === "plain"}
              onClick={() => setMode("plain")}
            >
              Обычный
            </button>
            <button
              type="button"
              className={`focus-mode${mode === "pomodoro" ? " is-selected" : ""}`}
              aria-pressed={mode === "pomodoro"}
              onClick={() => setMode("pomodoro")}
            >
              Помодоро
            </button>
          </div>

          <div
            className={`focus-clock stroke-count${running ? " is-running" : ""}${
              !running && remaining > 0 && remaining !== minutes * 60
                ? " is-idle"
                : ""
            }${remaining === minutes * 60 ? " is-fresh" : ""}${
              remaining > 0 && remaining <= 60 ? " is-low" : ""
            }${remaining > 0 && remaining <= 30 ? " is-critical" : ""}`}
            style={{ "--p": fraction } as CSSProperties}
          >
            <span className="focus-clock-time">{formatClock(remaining)}</span>
            <span className="focus-clock-label">
              {phaseLabel ?? `${minutes} мин · ${state}`}
            </span>
          </div>

          {mode === "plain" ? (
            <div className="focus-presets" role="group" aria-label="Длительность">
              {FOCUS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`focus-preset${
                    preset === minutes ? " is-selected" : ""
                  }`}
                  aria-pressed={preset === minutes}
                  onClick={() => setMinutes(preset)}
                >
                  {preset}
                  <span>мин</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="focus-cycle-note">
              {POMODORO.work} / {POMODORO.shortBreak} / {POMODORO.longBreak} ·
              длинный перерыв после {POMODORO.cycle} кругов
            </p>
          )}

          <div className="focus-controls">
            <button
              type="button"
              className="focus-btn focus-btn--primary"
              onClick={running ? pause : start}
            >
              {running ? <Pause size={15} /> : <Play size={15} />}
              {running ? "Пауза" : remaining === 0 ? "Заново" : "Старт"}
            </button>

            <button type="button" className="focus-btn" onClick={reset}>
              <ArrowCounterClockwise size={14} />
              Сбросить
            </button>
          </div>

          <div className="metric-row focus-metrics">
            <div className="metric">
              <span className="metric-value">{todaySessions.length}</span>
              <span className="metric-label">сессий сегодня</span>
            </div>
            <div className="metric">
              <span className="metric-value metric-value--amber">
                {todayMinutes}
              </span>
              <span className="metric-label">минут в фокусе</span>
            </div>
            <div className="metric">
              <span className="metric-value">{doneTasks}</span>
              <span className="metric-label">пунктов закрыто</span>
            </div>
          </div>
        </section>

        {/* CHECKLIST ------------------------------------------------ */}

        <section className="panel panel--5">
          <div className="panel-head">
            <h2 className="panel-title">Чек-лист</h2>
            <span className="focus-count">
              {doneTasks}/{tasks.length}
            </span>
          </div>

          <form
            className="focus-add"
            onSubmit={(event) => {
              event.preventDefault();
              addTask(draft);
              setDraft("");
            }}
          >
            <input
              className="focus-add-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Что разобрать?"
              aria-label="Новый пункт чек-листа"
              maxLength={200}
            />

            <button
              type="submit"
              className="focus-add-btn"
              aria-label="Добавить пункт"
              disabled={!draft.trim()}
            >
              <Plus size={15} />
            </button>
          </form>

          {tasks.length === 0 ? (
            <p className="panel-empty">Список пуст</p>
          ) : (
            <ul className="focus-tasks">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className={`focus-task${task.done ? " is-done" : ""}`}
                >
                  <button
                    type="button"
                    className="focus-task-check"
                    aria-pressed={task.done}
                    aria-label={
                      task.done ? "Снять отметку" : "Отметить выполненным"
                    }
                    onClick={() => toggleTask(task.id)}
                  >
                    {task.done ? <Check size={12} /> : null}
                  </button>

                  <span className="focus-task-text">{task.text}</span>

                  <button
                    type="button"
                    className="focus-task-remove"
                    aria-label="Удалить пункт"
                    onClick={() => removeTask(task.id)}
                  >
                    <Trash size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* HISTORY -------------------------------------------------- */}

        <section className="panel panel--12">
          <div className="panel-head">
            <h2 className="panel-title">Сессии</h2>
            <Link className="panel-link" to="/papers">
              К заданиям
            </Link>
          </div>

          {sessions.length === 0 ? (
            <p className="panel-empty">Ещё не было</p>
          ) : (
            <ul className="focus-history">
              {sessions.slice(0, 10).map((session) => (
                <li key={`${session.at}-${session.minutes}`}>
                  <span className="focus-history-minutes">
                    {session.minutes} мин
                  </span>
                  <span className="focus-history-date">
                    {new Intl.DateTimeFormat("ru-RU", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(new Date(session.at))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
