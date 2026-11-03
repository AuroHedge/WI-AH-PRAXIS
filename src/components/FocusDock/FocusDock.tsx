import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, ListChecks, Pause, Play, Plus, X } from "lucide-react";

import { useFocus, formatClock, clockFraction } from "../../lib/focusStore";

import "./FocusDock.css";

/**
 * Floating dock that keeps the focus timer and checklist one click away on
 * every page except /focus itself (where the full panel is already on screen).
 *
 * The pill's own outline is the countdown: it drains clockwise as the session
 * runs, so there is no separate ring competing for space inside it.
 */
export default function FocusDock() {
  const focus = useFocus();
  const location = useLocation();

  const [open, setOpen] = useState<"timer" | "tasks" | null>(null);
  const [draft, setDraft] = useState("");

  const rootRef = useRef<HTMLDivElement | null>(null);

  const { running, remaining, minutes, tasks, mode, phase, start, pause, addTask, toggleTask } =
    focus;

  const phaseLabel =
    mode === "pomodoro" ? (phase === "work" ? "работа" : "перерыв") : null;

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
            <span className="focus-pop-title">Фокус</span>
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
            <span
              className={`focus-pop-time${
                remaining > 0 && remaining <= 60 ? " is-low" : ""
              }`}
            >
              {formatClock(remaining)}
            </span>
            <span className="focus-pop-meta">
              {phaseLabel ? `${phaseLabel} · ` : ""}
              {minutes} мин · {running ? "идёт" : remaining === 0 ? "завершён" : "пауза"}
            </span>
          </div>

          <div className="bar bar--amber">
            <span style={{ width: `${fraction * 100}%` }} />
          </div>

          <Link className="focus-pop-btn" to="/focus" onClick={() => setOpen(null)}>
            Настроить
          </Link>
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
            <p className="focus-pop-empty">Пока пусто.</p>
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

      <div
        className={`focus-dock-bar stroke-count${running ? " is-running" : ""}${
          remaining === 0 ? " is-done" : ""
        }${!running && remaining > 0 ? " is-idle" : ""}${
          remaining === minutes * 60 ? " is-fresh" : ""
        }${remaining > 0 && remaining <= 60 ? " is-low" : ""}${
          remaining > 0 && remaining <= 30 ? " is-critical" : ""
        }`}
        style={{ "--p": fraction } as CSSProperties}
      >
        <button
          type="button"
          className="focus-dock-clock"
          onClick={() => setOpen(open === "timer" ? null : "timer")}
          aria-expanded={open === "timer"}
          aria-label={`Фокус-таймер, ${formatClock(remaining)}`}
        >
          <span className="focus-dock-time">{formatClock(remaining)}</span>
        </button>

        <span className="focus-dock-divider" aria-hidden="true" />

        <button
          type="button"
          className="focus-dock-btn focus-dock-btn--transport"
          onClick={running ? pause : start}
          aria-label={
            running ? "Пауза" : remaining === 0 ? "Начать заново" : "Продолжить"
          }
          title={
            running ? "Пауза" : remaining === 0 ? "Начать заново" : "Продолжить"
          }
        >
          {running ? <Pause size={14} /> : <Play size={14} />}
        </button>

        <button
          type="button"
          className={`focus-dock-btn focus-dock-btn--tasks${
            pending > 0 ? " has-pending" : ""
          }`}
          onClick={() => setOpen(open === "tasks" ? null : "tasks")}
          aria-expanded={open === "tasks"}
          aria-label={`Чек-лист, ${pending} не закрыто`}
          title="Чек-лист"
        >
          <ListChecks size={15} aria-hidden="true" />
          {pending > 0 ? <span className="focus-dock-count">{pending}</span> : null}
        </button>
      </div>
    </div>
  );
}
