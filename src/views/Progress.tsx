import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";

import { useAllAttempts } from "../lib/attemptStore";
import { useFocus } from "../lib/focusStore";
import { useLevels } from "../lib/levelStore";
import { plural } from "../lib/plural";
import { buildTrajectory } from "../lib/trajectory";
import type { DayBucket, TrajectoryPoint } from "../lib/trajectory";

import "./Progress.css";

type Series = "all" | "mock" | "practice";

const SERIES_LABELS: Record<Series, string> = {
  all: "Все попытки",
  mock: "Пробники",
  practice: "Практика",
};

const shortDate = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
});

const fullDate = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

const weekdayShort = new Intl.DateTimeFormat("ru-RU", { weekday: "short" });

function minutes(value: number) {
  const rounded = Math.round(value);
  if (rounded >= 60) {
    const hours = Math.floor(rounded / 60);
    const rest = rounded % 60;
    return rest === 0 ? `${hours} ч` : `${hours} ч ${rest} мин`;
  }

  return `${rounded} мин`;
}

/* ------------------------------------------------------------- chart */

const CHART = {
  width: 720,
  height: 240,
  left: 38,
  right: 18,
  top: 16,
  bottom: 34,
};

function xTicks(count: number): number[] {
  if (count <= 1) return [0];
  if (count <= 5) return Array.from({ length: count }, (_, index) => index);

  const last = count - 1;
  const wanted = [0, Math.round(last / 4), Math.round(last / 2), Math.round((last * 3) / 4), last];

  return Array.from(new Set(wanted));
}

function LineChart({
  points,
  emptyTitle,
}: {
  points: TrajectoryPoint[];
  emptyTitle?: string;
}) {
  // Declared before the empty-state return so switching series never changes
  // the hook order.
  const [activeId, setActiveId] = useState<string | null>(null);
  const currentId =
    activeId && points.some((point) => point.id === activeId)
      ? activeId
      : points[points.length - 1]?.id ?? null;

  if (points.length === 0) {
    return (
      <p className="panel-empty">
        <strong>{emptyTitle ?? "Пока нет проверенных работ"}</strong>
        Точки появятся после первой проверенной попытки — пробника или
        тренировочного раздела.
      </p>
    );
  }

  const innerWidth = CHART.width - CHART.left - CHART.right;
  const innerHeight = CHART.height - CHART.top - CHART.bottom;

  const xAt = (index: number) =>
    points.length === 1
      ? CHART.left + innerWidth / 2
      : CHART.left + (index / (points.length - 1)) * innerWidth;

  const yAt = (value: number) =>
    CHART.top + innerHeight * (1 - Math.min(100, Math.max(0, value)) / 100);

  const line = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"} ${xAt(index).toFixed(1)} ${yAt(
          point.percent
        ).toFixed(1)}`
    )
    .join(" ");

  const active =
    points.find((point) => point.id === currentId) ?? points[points.length - 1];

  const ticks = xTicks(points.length);

  return (
    <div className="traj-chart-wrap">
      <svg
        className="traj-chart-svg"
        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
        role="img"
        aria-label={`Точность по попыткам: ${points.length} ${plural(
          points.length,
          "точка",
          "точки",
          "точек"
        )}, последняя — ${active.percent}%`}
      >
        {[0, 25, 50, 75, 100].map((value) => (
          <g key={value} className="traj-grid">
            <line
              x1={CHART.left}
              x2={CHART.width - CHART.right}
              y1={yAt(value)}
              y2={yAt(value)}
            />
            <text x={CHART.left - 8} y={yAt(value) + 3.5} textAnchor="end">
              {value}
            </text>
          </g>
        ))}

        {points.length > 1 && (
          <path className="traj-line" d={line} pathLength={1} fill="none" />
        )}

        {ticks.map((index) => (
          <text
            key={index}
            className="traj-x-tick"
            x={xAt(index)}
            y={CHART.height - 10}
            textAnchor={
              points.length === 1
                ? "middle"
                : index === 0
                  ? "start"
                  : index === points.length - 1
                    ? "end"
                    : "middle"
            }
          >
            {shortDate.format(points[index].at)}
          </text>
        ))}

        {points.map((point, index) => (
          <g
            key={point.id}
            className={`traj-point${
              point.scope === "practice" ? " is-practice" : ""
            }${active.id === point.id ? " is-active" : ""}`}
            tabIndex={0}
            role="img"
            aria-label={`${SERIES_LABELS[point.scope]}, ${fullDate.format(
              point.at
            )}: ${point.percent}%, ${point.correct} из ${point.graded}`}
            onMouseEnter={() => setActiveId(point.id)}
            onMouseLeave={() => setActiveId(null)}
            onFocus={() => setActiveId(point.id)}
            onBlur={() => setActiveId(null)}
          >
            <title>
              {`${point.label} · ${fullDate.format(point.at)} · ${point.percent}%`}
            </title>
            <circle
              className="traj-point-hit"
              cx={xAt(index)}
              cy={yAt(point.percent)}
              r={13}
            />
            <circle
              className="traj-point-dot"
              cx={xAt(index)}
              cy={yAt(point.percent)}
              r={4.5}
              style={{ animationDelay: `${Math.min(index * 55, 900)}ms` }}
            />
          </g>
        ))}
      </svg>

      <div className="traj-readout" aria-live="polite">
        <span className="traj-readout-date">
          {fullDate.format(active.at)}
        </span>
        <span className="traj-readout-label">
          {active.label}
          <i className="traj-readout-scope">
            {active.scope === "mock" ? "пробник" : "практика"}
          </i>
        </span>
        <span className="traj-readout-score">
          {active.percent}%
          <em>
            {active.correct}/{active.graded}
          </em>
        </span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- activity */

function ActivityChart({ days }: { days: DayBucket[] }) {
  const max = Math.max(
    1,
    ...days.map((day) => day.taskMinutes + day.focusMinutes)
  );

  return (
    <div className="traj-activity">
      <div className="traj-activity-plot" role="list">
        {days.map((day, index) => {
          const total = day.taskMinutes + day.focusMinutes;
          const taskHeight = (day.taskMinutes / max) * 100;
          const focusHeight = (day.focusMinutes / max) * 100;

          return (
            <div
              key={day.key}
              className="traj-day"
              role="listitem"
              aria-label={`${shortDate.format(day.start)}: ${minutes(
                total
              )}, заданий ${minutes(day.taskMinutes)}, фокус ${minutes(
                day.focusMinutes
              )}`}
              title={`${shortDate.format(day.start)} · ${minutes(
                total
              )} (задания ${minutes(day.taskMinutes)}, фокус ${minutes(
                day.focusMinutes
              )})`}
            >
              <div className="traj-day-stack">
                <span
                  className="traj-day-task"
                  style={{
                    height: `${taskHeight}%`,
                    animationDelay: `${index * 28}ms`,
                  }}
                />
                <span
                  className="traj-day-focus"
                  style={{
                    height: `${focusHeight}%`,
                    animationDelay: `${index * 28 + 90}ms`,
                  }}
                />
              </div>

              <span className="traj-day-weekday">
                {weekdayShort.format(day.start)}
              </span>
              <span className="traj-day-number">
                {new Date(day.start).getDate()}
              </span>
            </div>
          );
        })}
      </div>

      <div className="traj-legend">
        <span>
          <i className="traj-swatch traj-swatch--task" /> задания
        </span>
        <span>
          <i className="traj-swatch traj-swatch--focus" /> фокусировка
        </span>
        <span className="traj-legend-note">за 14 дней</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- sections */

function SectionBars({
  sections,
}: {
  sections: ReturnType<typeof buildTrajectory>["sections"];
}) {
  if (sections.length === 0) {
    return (
      <p className="panel-empty">
        <strong>Разделы ещё не измерены</strong>
        Проверьте пробник или раздел — точность по каждому разделу появится
        здесь.
      </p>
    );
  }

  return (
    <ul className="traj-sections">
      {sections.map((section, index) => (
        <li key={section.id} className="traj-section">
          <div className="traj-section-head">
            <span className="traj-section-name">{section.label}</span>
            <span className="traj-section-score">
              {section.percent}%
              <em>
                {section.correct}/{section.graded}
              </em>
            </span>
          </div>

          <div
            className="traj-section-track"
            role="progressbar"
            aria-label={`${section.label}: точность ${section.percent}%`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={section.percent}
          >
            <span
              className="traj-section-fill"
              style={
                {
                  width: `${section.percent}%`,
                  animationDelay: `${index * 70}ms`,
                } as CSSProperties
              }
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* -------------------------------------------------------------- view */

export default function Progress() {
  const attempts = useAllAttempts();
  const { sessions } = useFocus();
  const { progress, solved } = useLevels();

  const [series, setSeries] = useState<Series>("all");
  // One clock reading per visit: "today" is the day the page was opened, so a
  // re-render at midnight cannot silently relabel the window under the bars.
  const [now] = useState(() => Date.now());

  const trajectory = useMemo(
    () => buildTrajectory(attempts, sessions, now, 14),
    [attempts, sessions, now]
  );

  const { summary, days, sections } = trajectory;

  const seriesPoints =
    series === "mock"
      ? trajectory.mockPoints
      : series === "practice"
        ? trajectory.practicePoints
        : trajectory.points;

  const seriesColor = series === "practice" ? "practice" : "mock";

  const totals = useMemo(() => {
    let task = 0;
    let focus = 0;
    for (const day of days) {
      task += day.taskMinutes;
      focus += day.focusMinutes;
    }
    return { task, focus };
  }, [days]);

  const completelyEmpty =
    summary.attempts === 0 &&
    summary.activeDays === 0 &&
    summary.focusMinutes === 0;

  return (
    <div className="app-page traj-page">
      <header className="app-page-head">
        <div>
          <h1>Траектория</h1>
          <p>
            Как меняется точность от попытки к попытке, где уходит время и какие
            разделы проседают. Всё считается по вашим проверенным работам и
            завершённым сессиям фокусировки.
          </p>
        </div>

        <div className="app-page-head-side">
          <div className="app-page-meta">
            уровень {progress.level} · {progress.title}
          </div>
        </div>
      </header>

      {completelyEmpty ? (
        <div className="panel-grid">
          <section className="panel panel--12">
            <div className="panel-head">
              <h2 className="panel-title">Пока пусто</h2>
              <Link className="panel-link" to="/papers">
                К заданиям
              </Link>
            </div>

            <p className="panel-empty">
              <strong>Траектория начнётся с первой проверенной работы</strong>
              Сделайте пробник целиком или пройдите один раздел в режиме
              практики — здесь появятся график точности, активность по дням и
              сильные и слабые разделы.
            </p>

            <div className="traj-empty-actions">
              <Link className="dash-cta" to="/papers">
                Начать
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link className="dash-cta dash-cta--ghost" to="/focus">
                Открыть фокусировку
              </Link>
            </div>
          </section>
        </div>
      ) : (
        <div className="panel-grid">
          {/* SUMMARY -------------------------------------------- */}

          <section className="panel panel--12 traj-summary-panel">
            <div className="panel-head">
              <h2 className="panel-title">Итоги</h2>
              <span className="traj-head-meta">
                освоено {solved.length}{" "}
                {plural(solved.length, "задание", "задания", "заданий")}
              </span>
            </div>

            <div className="traj-stats">
              <div className="traj-stat">
                <span className="traj-stat-value">{summary.attempts}</span>
                <span className="traj-stat-label">
                  {plural(
                    summary.attempts,
                    "проверенная попытка",
                    "проверенные попытки",
                    "проверенных попыток"
                  )}
                </span>
              </div>

              <div className="traj-stat">
                <span className="traj-stat-value traj-stat-value--accent">
                  {summary.averageAccuracy === null
                    ? "—"
                    : `${summary.averageAccuracy}%`}
                </span>
                <span className="traj-stat-label">средняя точность</span>
              </div>

              <div className="traj-stat">
                <span className="traj-stat-value">
                  {summary.bestMock === null ? "—" : `${summary.bestMock}%`}
                </span>
                <span className="traj-stat-label">лучший пробник</span>
              </div>

              <div className="traj-stat">
                <span className="traj-stat-value traj-stat-value--amber">
                  {summary.streak}
                </span>
                <span className="traj-stat-label">
                  {plural(summary.streak, "день", "дня", "дней")} подряд
                </span>
              </div>

              <div className="traj-stat">
                <span className="traj-stat-value">{summary.activeDays}</span>
                <span className="traj-stat-label">
                  {plural(summary.activeDays, "день", "дня", "дней")} с
                  занятиями
                </span>
              </div>
            </div>
          </section>

          {/* ACCURACY ------------------------------------------- */}

          <section className="panel panel--12 traj-chart-panel">
            <div className="panel-head traj-chart-head">
              <h2 className="panel-title">Точность по попыткам</h2>

              <div
                className="traj-series"
                role="group"
                aria-label="Какие попытки показывать"
              >
                {(["all", "mock", "practice"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    className={`traj-series-btn${
                      series === key ? " is-active" : ""
                    }`}
                    aria-pressed={series === key}
                    onClick={() => setSeries(key)}
                  >
                    {SERIES_LABELS[key]}
                  </button>
                ))}
              </div>
            </div>

            <div className={`traj-chart traj-chart--${seriesColor}`}>
              <LineChart
                key={series}
                points={seriesPoints}
                emptyTitle={
                  series === "mock"
                    ? "Пробников пока нет"
                    : series === "practice"
                      ? "Практики пока нет"
                      : undefined
                }
              />
            </div>
          </section>

          {/* ACTIVITY ------------------------------------------- */}

          <section className="panel panel--7">
            <div className="panel-head">
              <h2 className="panel-title">Активность</h2>
              <span className="traj-head-meta">
                {minutes(totals.task)} за заданиями · {minutes(totals.focus)} в
                фокусе
              </span>
            </div>

            {totals.task === 0 && totals.focus === 0 ? (
              <p className="panel-empty">
                <strong>За 14 дней движений нет</strong>
                Минуты за проверенные работы и сессии фокусировки появятся на
                графике.
              </p>
            ) : (
              <ActivityChart days={days} />
            )}
          </section>

          {/* SECTIONS ------------------------------------------- */}

          <section className="panel panel--5">
            <div className="panel-head">
              <h2 className="panel-title">По разделам</h2>
              <span className="traj-head-meta">
                {summary.mockAttempts} пробн. · {summary.practiceAttempts} практ.
              </span>
            </div>

            <SectionBars sections={sections} />
          </section>
        </div>
      )}
    </div>
  );
}
