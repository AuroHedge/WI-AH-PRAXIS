import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

import {
  FOCUS_PRESETS,
  clockFraction,
  formatClock,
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
    start,
    pause,
    reset,
    setMinutes,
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
      ? "закрыто"
      : running
      ? "идёт"
      : remaining === minutes * 60
      ? "готов"
      : "пауза";

  return (
    <div className="app-page focus-page">
      <div className="page-ambient" aria-hidden="true" />

      <header className="app-page-head">
        <div>
          <span className="eyebrow">Инструменты</span>
          <h1>Фокусировка</h1>
          <p>
            Отдельный таймер для разбора заданий. Он не связан с экзаменационным
            — можно запускать сколько нужно и закрывать чек-лист по ходу.
          </p>
        </div>

        <div className="app-page-meta">
          сегодня · {todaySessions.length} сессий · {todayMinutes} мин
        </div>
      </header>

      <div className="panel-grid">
        {/* TIMER ---------------------------------------------------- */}

        <section className="panel panel--7 focus-timer-panel liquid panel--amber">
          <div className="panel-head">
            <h2 className="panel-title panel-title--accent">Таймер</h2>
            <span className="focus-state">{state}</span>
          </div>

          <div className="focus-clock-wrap">
            <div
              className={`focus-clock${running ? " is-running" : ""}`}
              style={{ "--p": fraction } as CSSProperties}
            >
              <div className="focus-clock-inner">
                <span className="focus-clock-time">
                  {formatClock(remaining)}
                </span>
                <span className="focus-clock-label">
                  {minutes} мин · сессия
                </span>
              </div>
            </div>
          </div>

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

          <div className="focus-controls">
            <button
              type="button"
              className="focus-btn focus-btn--primary"
              onClick={running ? pause : start}
            >
              {running ? <Pause size={16} /> : <Play size={16} />}
              {running ? "Пауза" : remaining === 0 ? "Заново" : "Старт"}
            </button>

            <button type="button" className="focus-btn" onClick={reset}>
              <RotateCcw size={15} />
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

        <section className="panel panel--5 liquid">
          <div className="panel-head">
            <h2 className="panel-title">Чек-лист сессии</h2>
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
              placeholder="Что разобрать за эту сессию?"
              aria-label="Новый пункт чек-листа"
              maxLength={200}
            />

            <button
              type="submit"
              className="focus-add-btn"
              aria-label="Добавить пункт"
              disabled={!draft.trim()}
            >
              <Plus size={16} />
            </button>
          </form>

          {tasks.length === 0 ? (
            <p className="panel-empty">
              <strong>Список пуст</strong>
              Добавьте 1–3 конкретных пункта: «сделать Task 3 cloze», «повторить
              словообразование». Так проще не расползаться.
            </p>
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
                    {task.done ? <Check size={13} /> : null}
                  </button>

                  <span className="focus-task-text">{task.text}</span>

                  <button
                    type="button"
                    className="focus-task-remove"
                    aria-label="Удалить пункт"
                    onClick={() => removeTask(task.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* JUMP ----------------------------------------------------- */}

        <section className="panel panel--7 focus-jump liquid">
          <div>
            <h2 className="panel-title">Вернуться к делу</h2>
            <p className="panel-lead">
              Таймер и чек-лист остаются на месте, пока вы работаете в других
              вкладках — они всплывают в углу экрана.
            </p>
          </div>

          <div className="focus-jump-actions">
            <Link className="focus-btn focus-btn--primary" to="/papers">
              К заданиям
            </Link>
          </div>
        </section>

        {/* HISTORY -------------------------------------------------- */}

        <section className="panel panel--5 liquid">
          <div className="panel-head">
            <h2 className="panel-title">Сессии</h2>
          </div>

          {sessions.length === 0 ? (
            <p className="panel-empty">
              <strong>Ещё не было</strong>
              Закрытые сессии появятся здесь — с датой и длительностью.
            </p>
          ) : (
            <ul className="focus-history">
              {sessions.slice(0, 8).map((session) => (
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
