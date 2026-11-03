import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ListChecks,
  Pause,
  Play,
  Plus,
  X,
} from "lucide-react";

import { useFocus, formatClock, clockFraction } from "../../lib/focusStore";

import "./FocusDock.css";

/**
 * Floating dock that keeps the focus timer and checklist one click away on
 * every page except /focus itself (where the full panel is already on screen).
 */
export default function FocusDock() {
  const focus = useFocus();
  const location = useLocation();

  const [open, setOpen] = useState<"timer" | "tasks" | null>(null);
  const [draft, setDraft] = useState("");

  const rootRef = useRef<HTMLDivElement | null>(null);

  const { running, remaining, minutes, tasks, start, pause, addTask, toggleTask } =
    focus;

  const fraction = clockFraction(focus);
  const pending = tasks.filter((task) => !task.done).length;
  const onFocusPage = location.pathname.startsWith("/focus");

  // Close the popover on outside click / Escape.
  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(null);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // While a session runs, the browser tab itself carries the countdown, so
  // switching to another tab still shows how much is left.
  useEffect(() => {
    const base = document.title.replace(/^\d{2,}:\d{2} · фокус — /, "");

    document.title = running
      ? `${formatClock(remaining)} · фокус — ${base}`
      : base;
  }, [running, remaining]);

  if (onFocusPage) return null;

  // Nothing to surface until the user has started a session or written a task.
  if (remaining === minutes * 60 && !running && tasks.length === 0) return null;

  // A finished session with no checklist has nothing left to show.
  if (remaining === 0 && !running && tasks.length === 0) return null;

  return (
    <div className="focus-dock" ref={rootRef}>
      {open === "timer" ? (
        <div className="focus-pop" role="dialog" aria-label="Таймер фокусировки">
          <div className="focus-pop-head">
            <span className="focus-pop-title">Фокус-сессия</span>
            <button
              type="button"
              className="focus-pop-close"
              aria-label="Закрыть"
              onClick={() => setOpen(null)}
            >
              <X size={14} />
            </button>
          </div>

          <div className="focus-pop-clock">
            <span className="focus-pop-time">{formatClock(remaining)}</span>
            <span className="focus-pop-meta">{minutes} мин · сессия</span>
          </div>

          <div className="bar bar--amber">
            <span style={{ width: `${fraction * 100}%` }} />
          </div>

          <div className="focus-pop-actions">
            <button
              type="button"
              className="focus-pop-btn focus-pop-btn--primary"
              onClick={running ? pause : start}
            >
              {running ? <Pause size={14} /> : <Play size={14} />}
              {running ? "Пауза" : remaining === 0 ? "Заново" : "Продолжить"}
            </button>

            <Link className="focus-pop-btn" to="/focus" onClick={() => setOpen(null)}>
              Настроить
            </Link>
          </div>
        </div>
      ) : null}

      {open === "tasks" ? (
        <div
          className="focus-pop focus-pop--tasks"
          role="dialog"
          aria-label="Чек-лист сессии"
        >
          <div className="focus-pop-head">
            <span className="focus-pop-title">
              Чек-лист <span className="focus-pop-count">{pending}</span>
            </span>
            <button
              type="button"
              className="focus-pop-close"
              aria-label="Закрыть"
              onClick={() => setOpen(null)}
            >
              <X size={14} />
            </button>
          </div>

          {tasks.length === 0 ? (
            <p className="focus-pop-empty">Пока пусто — добавьте первый пункт.</p>
          ) : (
            <ul className="focus-pop-tasks">
              {tasks.map((task) => (
                <li
                  key={task.id}
                  className={`focus-pop-task${task.done ? " is-done" : ""}`}
                >
                  <button
                    type="button"
                    className="focus-pop-check"
                    aria-pressed={task.done}
                    aria-label={
                      task.done ? "Снять отметку" : "Отметить выполненным"
                    }
                    onClick={() => toggleTask(task.id)}
                  >
                    {task.done ? <Check size={11} /> : null}
                  </button>

                  <span>{task.text}</span>
                </li>
              ))}
            </ul>
          )}

          <form
            className="focus-pop-add"
            onSubmit={(event) => {
              event.preventDefault();
              addTask(draft);
              setDraft("");
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Новый пункт…"
              aria-label="Новый пункт чек-листа"
              maxLength={200}
            />

            <button type="submit" aria-label="Добавить" disabled={!draft.trim()}>
              <Plus size={14} />
            </button>
          </form>
        </div>
      ) : null}

      <div className="focus-dock-bar">
        <button
          type="button"
          className={`focus-dock-chip${running ? " is-running" : ""}`}
          onClick={() => setOpen(open === "timer" ? null : "timer")}
          aria-expanded={open === "timer"}
          aria-label="Таймер фокусировки"
        >
          <span className="focus-dock-ring" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" className="focus-dock-ring-track" />
              <circle
                cx="12"
                cy="12"
                r="9"
                className="focus-dock-ring-fill"
                style={{
                  strokeDasharray: `${fraction * 56.5} 56.5`,
                }}
              />
            </svg>
          </span>

          <span className="focus-dock-time">{formatClock(remaining)}</span>

          <ChevronDown
            size={13}
            className={`focus-dock-chevron${open === "timer" ? " is-open" : ""}`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          className={`focus-dock-chip focus-dock-chip--tasks${
            pending > 0 ? " has-pending" : ""
          }`}
          onClick={() => setOpen(open === "tasks" ? null : "tasks")}
          aria-expanded={open === "tasks"}
          aria-label={`Чек-лист, ${pending} не закрыто`}
        >
          <ListChecks size={15} aria-hidden="true" />
          <span className="focus-dock-count">{pending}</span>
        </button>
      </div>
    </div>
  );
}
