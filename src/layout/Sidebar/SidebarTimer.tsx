import type { CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { Pause, Play } from "lucide-react";

import {
  POMODORO,
  clockFraction,
  formatClock,
  useFocus,
} from "../../lib/focusStore";

import "./SidebarTimer.css";

/**
 * The focus countdown, docked in the sidebar.
 *
 * This is the only place the timer surfaces outside `/focus`: it is always in
 * the same place, always the same size, and never floats over the page. The
 * clock doubles as the link to the full panel, so there is no separate "open"
 * affordance competing for space.
 *
 * Collapsed, the rail is 72px wide, so the label and the bar give way and only
 * the digits and the transport button remain stacked.
 */
export default function SidebarTimer() {
  const focus = useFocus();
  const { pathname } = useLocation();

  // `/focus` already shows a full-size clock; a second one in the rail would be
  // the same number twice on one screen.
  if (pathname.startsWith("/focus")) return null;

  const { running, remaining, minutes, mode, phase, round, start, pause } =
    focus;

  const untouched = remaining === minutes * 60;
  const done = remaining === 0;
  const fraction = clockFraction(focus);

  const phaseLabel =
    mode === "pomodoro" ? (phase === "work" ? "работа" : "перерыв") : "фокус";

  // Which round of the cycle is on the clock, 1-based. During work it is the
  // round being worked; during a break it is the round that just finished, so
  // break 1 still reads as round 1. The store counts *completed* work rounds,
  // which makes the last break of the cycle wrap to 0 — that is the long break
  // after round `cycle`, not round zero.
  const roundNumber =
    phase === "work" ? round + 1 : round === 0 ? POMODORO.cycle : round;
  const roundLabel = `${roundNumber}/${POMODORO.cycle}`;

  // The rail shows the mode as well as the phase. «фокус» alone was ambiguous:
  // a plain 25-minute session and a Pomodoro work round both read as "running
  // focus", and the number cannot tell them apart.
  //
  // The plain timer is «сессия», not «обычный»: "regular" described the settings
  // screen poorly, while "session" is the word the rest of the app already uses
  // for one sitting at the clock. Pomodoro is spelled the usual way — the old
  // «помидоро» was a typo that read as "tomatoes".
  //
  // Two labels: the rail is 260px unfolded but only 52px of content collapsed,
  // so the mode chip swaps to a short form rather than being clipped. The full
  // word stays in the tooltip and in the aria-label either way.
  const modeLabel = mode === "pomodoro" ? "помодоро" : "сессия";
  const modeShort = mode === "pomodoro" ? "пом" : "сес";
  const modeTitle =
    mode === "pomodoro" ? "Режим: помодоро" : "Режим: сессия";

  return (
    <div
      className={[
        "sidebar-timer",
        mode === "pomodoro" ? "is-pomodoro" : "is-plain",
        running ? "is-running" : "",
        done ? "is-done" : "",
        !running && !untouched && !done ? "is-paused" : "",
        remaining > 0 && remaining <= 60 ? "is-low" : "",
        remaining > 0 && remaining <= 30 ? "is-critical" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="sidebar-timer-head">
        <span className="sidebar-timer-label">
          {done ? "готово" : phaseLabel}
        </span>

        <span
          className="sidebar-timer-mode"
          aria-label={modeTitle}
          title={modeTitle}
        >
          <span className="sidebar-timer-mode-full">{modeLabel}</span>

          <span className="sidebar-timer-mode-short" aria-hidden="true">
            {modeShort}
          </span>
        </span>

        <span
          className="sidebar-timer-total"
          title={
            mode === "pomodoro"
              ? `Круг ${roundNumber} из ${POMODORO.cycle}`
              : undefined
          }
        >
          {mode === "pomodoro" ? roundLabel : `${minutes} мин`}
        </span>
      </div>

      <div className="sidebar-timer-row">
        <Link
          to="/focus"
          className="sidebar-timer-time"
          title="Открыть фокусировку"
        >
          {formatClock(remaining)}
        </Link>

        <button
          type="button"
          className="sidebar-timer-btn"
          onClick={running ? pause : start}
          aria-label={
            running ? "Пауза" : done ? "Начать заново" : "Продолжить"
          }
          title={running ? "Пауза" : done ? "Начать заново" : "Продолжить"}
        >
          {running ? <Pause size={13} /> : <Play size={13} />}
        </button>
      </div>

      <div className="sidebar-timer-bar" aria-hidden="true">
        <span style={{ "--p": fraction } as CSSProperties} />
      </div>
    </div>
  );
}
