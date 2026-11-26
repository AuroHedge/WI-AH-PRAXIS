import { useEffect, useMemo, useState } from "react";

import { api } from "../lib/api";
import type { AdminAccount, AdminMetrics } from "../lib/api";
import { papers } from "../content";
import { levelProgress, xpFrom } from "../lib/levels";
import { taskWordGenitive } from "../lib/plural";

import "./Admin.css";

/**
 * The admin area: product metrics, then the closed-beta roster.
 *
 * Two screens' worth of question, one page:
 *
 *   - *Is the product working?* — reach, the open → check funnel, weekly
 *     return, the North Star. Aggregates only, computed by one shared module
 *     (`server/metrics.js`) so the SQLite and Vercel deployments cannot drift.
 *   - *Is anyone stuck?* — the roster: counts, badges, timestamps.
 *
 * Neither opens a student's answers. The trainer ships its keys to the
 * browser, which makes "admin can read answers" a pointless power to grant and
 * a real one to lose. The server enforces `role === "admin"`; this component
 * only decides whether to render a link.
 */

function dayTime(timestamp: number) {
  if (!timestamp) return "—";

  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

/** "сегодня" / "3 дня назад" — the column is a nudge, not an audit log. */
function ago(timestamp: number) {
  if (!timestamp) return "ни разу";

  const days = Math.floor((Date.now() - timestamp) / 86_400_000);

  if (days <= 0) return "сегодня";
  if (days === 1) return "вчера";

  return `${days} дн. назад`;
}

/**
 * Last time the account did *anything*: a saved position or a login.
 *
 * They are two different writes, and a student who logs in and reads the task
 * list has no progress row yet — reporting only the progress write would call
 * them "ни разу" on the same line as their login date, which reads as a
 * contradiction rather than as two facts.
 */
function lastSeen(row: AdminAccount) {
  return Math.max(row.lastActiveAt, row.lastLoginAt);
}

/** "12–18 ноя" — the week a bucket covers, from its Monday. */
function weekLabel(start: number) {
  const from = new Date(start);
  const to = new Date(start + 6 * 86_400_000);

  const sameMonth = from.getUTCMonth() === to.getUTCMonth();

  const day = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    timeZone: "UTC",
  });

  const month = new Intl.DateTimeFormat("ru-RU", {
    month: "short",
    timeZone: "UTC",
  });

  return sameMonth
    ? `${day.format(from)}–${day.format(to)} ${month.format(to)}`
    : `${day.format(from)} ${month.format(from)} – ${day.format(to)} ${month.format(to)}`;
}

function percent(value: number | null) {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

/**
 * The latest retention pair that is already fully observed.
 *
 * The last row compares a finished week against the *current, partial* one, so
 * on a Tuesday it reads as a collapse or a miracle depending on nothing. The
 * headline must use a pair whose second week is over; when there is none yet,
 * the metric is honestly unavailable.
 */
function latestCompleteRetention(metrics: AdminMetrics) {
  const currentWeek = metrics.weekly[metrics.weekly.length - 1]?.weekStart;

  if (currentWeek === undefined) return null;

  for (let index = metrics.retention.length - 1; index >= 0; index -= 1) {
    const row = metrics.retention[index];

    if (row.weekStart + 7 * 86_400_000 < currentWeek) return row;
  }

  return null;
}

/**
 * A storage slot in words: `practice-municipal-2025-9-reading` is
 * «9 класс · Reading». All three papers share their title, so the grade is what
 * actually tells them apart.
 */
function paperLabel(paper: (typeof papers)[number]) {
  return paper.level || paper.title;
}

function slotLabel(slot: string) {
  if (!slot.startsWith("practice-")) {
    const paper = papers.find((entry) => entry.id === slot);

    return paper ? paperLabel(paper) : slot;
  }

  const rest = slot.slice("practice-".length);

  const paper = papers.find((entry) => rest.startsWith(`${entry.id}-`));

  if (!paper) return rest;

  const sectionId = rest.slice(paper.id.length + 1);
  const section = paper.sections.find((entry) => entry.id === sectionId);

  return `${paperLabel(paper)} · ${
    section?.title.replace(/\s*\(.*?\)\s*$/, "") ?? sectionId
  }`;
}

/* ------------------------------------------------------------------ panel */

function MetricsPanel() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    api
      .adminMetrics()
      .then((payload) => {
        if (!cancelled) setMetrics(payload);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : "Не удалось загрузить метрики"
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /**
   * Bars are scaled to the tallest week, not to an absolute ceiling: with a
   * dozen testers a fixed axis would draw four flat lines and say nothing.
   */
  const tallest = useMemo(
    () => Math.max(1, ...(metrics?.weekly.map((week) => week.runs) ?? [])),
    [metrics]
  );

  const opens = metrics?.materials.opens ?? [];
  const checks = metrics?.materials.checks ?? [];

  return (
    <section className="panel admin-metrics">
      <div className="panel-head">
        <h2 className="panel-title">Метрики продукта</h2>

        <div className="admin-metrics-meta">
          {metrics === null
            ? "загрузка"
            : `сформировано ${dayTime(metrics.generatedAt)}`}
        </div>
      </div>

      {error && <p className="admin-empty">{error}</p>}

      {!error && metrics === null && (
        <p className="admin-empty">Считаем метрики…</p>
      )}

      {metrics && (
        <>
          <div className="admin-kpis">
            <div className="admin-kpi">
              <span className="admin-kpi-label">North Star</span>
              <span className="admin-kpi-value">
                {metrics.northStar.value === null
                  ? "—"
                  : metrics.northStar.value.toFixed(1)}
              </span>
              <span className="admin-kpi-note">
                проверок на активного ученика в неделю
              </span>
            </div>

            <div className="admin-kpi">
              <span className="admin-kpi-label">Активация</span>
              <span className="admin-kpi-value">
                {percent(metrics.funnel.activation)}
              </span>
              <span className="admin-kpi-note">
                {metrics.funnel.checked} из {metrics.funnel.accounts} дошли до
                проверки
              </span>
            </div>

            <div className="admin-kpi">
              <span className="admin-kpi-label">Возврат за неделю</span>
              <span className="admin-kpi-value">
                {percent(latestCompleteRetention(metrics)?.rate ?? null)}
              </span>
              <span className="admin-kpi-note">
                {(() => {
                  const row = latestCompleteRetention(metrics);

                  if (!row) return "нужны две полные недели";

                  return `${row.returned} из ${row.activeAccounts} вернулись после недели с проверкой`;
                })()}
              </span>
            </div>

            <div className="admin-kpi">
              <span className="admin-kpi-label">Проверок всего</span>
              <span className="admin-kpi-value">{metrics.totals.runs}</span>
              <span className="admin-kpi-note">
                у {metrics.totals.withRun} аккаунтов
              </span>
            </div>
          </div>

          <p className="admin-metrics-lead">
            Единица работы — <strong>проверенная работа</strong>: вариант или
            раздел, дошедший до ключей. Ориентация — продуктивность, а не
            удержание внимания, поэтому время на странице, глубина скролла и
            длина сессии не собираются вовсе.
          </p>

          {/* ---- weekly series ---- */}
          <div className="admin-block">
            <h3 className="admin-block-title">По неделям</h3>

            <div className="admin-weeks">
              {metrics.weekly.map((week, index) => {
                const isCurrent = index === metrics.weekly.length - 1;

                return (
                  <div className="admin-week" key={week.weekStart}>
                    <div className="admin-week-head">
                      <span className="admin-week-label">
                        {weekLabel(week.weekStart)}
                        {isCurrent ? " · идёт" : ""}
                      </span>
                      <span className="admin-week-nums">
                        {week.runs} пров. · {week.activeAccounts} акт.
                      </span>
                    </div>

                    <div
                      className="admin-week-bar"
                      role="img"
                      aria-label={`${week.runs} проверок за неделю`}
                    >
                      <span
                        style={{
                          width: `${Math.max(
                            week.runs === 0 ? 0 : 4,
                            (week.runs / tallest) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="admin-block-note">
              Проверок на активного ученика:{" "}
              {metrics.weekly
                .map((week, index) =>
                  `${weekLabel(week.weekStart)}${
                    index === metrics.weekly.length - 1 ? " (идёт)" : ""
                  } — ${week.activeAccounts ? week.perAccount.toFixed(1) : "—"}`
                )
                .join("; ")}
              .
            </p>

            <h3 className="admin-block-title admin-block-title--sub">
              Возврат по неделям
            </h3>

            <ul className="admin-list">
              {metrics.retention.map((row, index) => {
                const partial = index === metrics.retention.length - 1;

                return (
                  <li key={row.weekStart}>
                    <span className="admin-list-name">
                      {weekLabel(row.weekStart)}
                      <span className="admin-list-sub">
                        {row.returned} из {row.activeAccounts}
                      </span>
                    </span>
                    <span className="admin-list-num">
                      {partial ? "…" : percent(row.rate)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <p className="admin-block-note">
              Последняя пара неполная: вторая неделя ещё идёт, поэтому в шапке
              берётся последняя завершённая.
            </p>
          </div>

          {/* ---- funnel ---- */}
          <div className="admin-block">
            <h3 className="admin-block-title">Воронка</h3>

            <div className="admin-funnel">
              {[
                { label: "аккаунты", value: metrics.funnel.accounts },
                { label: "открыли материал", value: metrics.funnel.opened },
                { label: "дошли до проверки", value: metrics.funnel.checked },
              ].map((step) => (
                <div className="admin-funnel-step" key={step.label}>
                  <span className="admin-funnel-value">{step.value}</span>
                  <span className="admin-funnel-label">{step.label}</span>
                  <span className="admin-funnel-share">
                    {percent(
                      metrics.funnel.accounts
                        ? step.value / metrics.funnel.accounts
                        : null
                    )}
                  </span>
                </div>
              ))}
            </div>

            <p className="admin-block-note">
              «Открыли материал» — сохранили прогресс в варианте или разделе. Это
              не то же самое, что проверили работу: открыть и уйти — обычное
              поведение, и именно этот разрыв показывает воронка.
            </p>
          </div>

          {/* ---- per material ---- */}
          <div className="admin-block">
            <h3 className="admin-block-title">Материалы</h3>

            <div className="admin-materials">
              <div>
                <h4 className="admin-subtitle">Открыли</h4>

                {opens.length === 0 ? (
                  <p className="admin-empty admin-empty--tight">Пока никто.</p>
                ) : (
                  <ul className="admin-list">
                    {opens.slice(0, 12).map((row) => (
                      <li key={row.slot}>
                        <span className="admin-list-name">
                          {slotLabel(row.slot)}
                        </span>
                        <span className="admin-list-num">{row.accounts}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h4 className="admin-subtitle">Проверили</h4>

                {checks.length === 0 ? (
                  <p className="admin-empty admin-empty--tight">Пока никто.</p>
                ) : (
                  <ul className="admin-list">
                    {checks.slice(0, 12).map((row) => (
                      <li
                        key={`${row.paperId}|${row.scope}|${row.sectionId ?? ""}`}
                      >
                        <span className="admin-list-name">
                          {slotLabel(
                            row.scope === "practice"
                              ? `practice-${row.paperId}-${row.sectionId ?? ""}`
                              : row.paperId
                          )}
                          <span className="admin-list-sub">
                            {row.runs} пров.
                          </span>
                        </span>
                        <span className="admin-list-num">{row.accounts}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <p className="admin-block-note">
              Число — сколько разных аккаунтов, а не сколько раз открывали:
              повторные заходы одного человека ничего не говорят о материале.
              Внешние ссылки из подборки ресурсов намеренно не считаются — это
              не наши материалы.
            </p>
          </div>

          {/* ---- deferred ---- */}
          <div className="admin-block">
            <h3 className="admin-block-title">Ждут опроса</h3>

            <ul className="admin-deferred">
              <li>
                <strong>NPS</strong> — готовность порекомендовать другу. Нужен
                один вопрос после проверки; без него любая цифра была бы
                выдумкой, поэтому её здесь нет.
              </li>
              <li>
                <strong>Обратная связь</strong> — регулярный опрос клиентов. Та
                же причина: пока не спрашиваем, показывать нечего.
              </li>
            </ul>
          </div>
        </>
      )}
    </section>
  );
}

/* ----------------------------------------------------------------- roster */

export default function Admin() {
  const [accounts, setAccounts] = useState<AdminAccount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;

    api
      .adminAccounts()
      .then((payload) => {
        if (!cancelled) setAccounts(payload.accounts);
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : "Не удалось загрузить список"
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const rows = useMemo(() => {
    if (!accounts) return [];

    const needle = query.trim().toLowerCase();

    const filtered = needle
      ? accounts.filter((row) => row.username.toLowerCase().includes(needle))
      : accounts;

    // Most recently active first: the interesting accounts are at the top, and
    // the ones that have gone quiet sink, which is where an admin looks next.
    return [...filtered].sort((a, b) => b.lastActiveAt - a.lastActiveAt);
  }, [accounts, query]);

  const started = accounts?.filter((row) => row.papersStarted > 0).length ?? 0;

  return (
    <div className="app-page admin-page">
      <header className="app-page-head">
        <h1>Аккаунты</h1>
        <div className="app-page-meta">
          {accounts === null
            ? "загрузка"
            : `${accounts.length} аккаунтов · ${started} начали вариант`}
        </div>
      </header>

      <MetricsPanel />

      <section className="panel admin-panel">
        <div className="panel-head">
          <h2 className="panel-title">Прогресс бета-теста</h2>

          <input
            className="admin-search"
            type="search"
            placeholder="Поиск по имени"
            aria-label="Поиск по имени"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        {error && <p className="admin-empty">{error}</p>}

        {!error && accounts === null && (
          <p className="admin-empty">Загружаем аккаунты…</p>
        )}

        {!error && accounts !== null && rows.length === 0 && (
          <p className="admin-empty">Ничего не найдено.</p>
        )}

        {rows.length > 0 && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Аккаунт</th>
                  <th scope="col">Роль</th>
                  <th scope="col">Уровень</th>
                  <th scope="col">Задания</th>
                  <th scope="col">Варианты</th>
                  <th scope="col">Фокус</th>
                  <th scope="col">Был(а)</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => {
                  const xp = xpFrom({
                    answered: row.level.answered,
                    correct: row.level.solved,
                    focusMinutes: row.level.focusMinutes,
                  });

                  const ladder = levelProgress(xp);

                  return (
                    <tr key={row.username}>
                      <td className="admin-cell-name">{row.username}</td>

                      <td>
                        <span
                          className={`admin-role${
                            row.role === "admin" ? " is-admin" : ""
                          }`}
                        >
                          {row.role === "admin" ? "админ" : "студент"}
                        </span>
                      </td>

                      <td className="admin-cell-level">
                        <span className="admin-level-num">{ladder.level}</span>
                        <span className="admin-level-title">{ladder.title}</span>
                      </td>

                      <td className="admin-cell-num">
                        {row.answered}
                        <span className="admin-cell-sub">
                          {" "}
                          {taskWordGenitive(row.answered)}
                        </span>
                      </td>

                      <td className="admin-cell-num">{row.papersStarted}</td>

                      <td className="admin-cell-num">
                        {row.level.focusMinutes}
                        <span className="admin-cell-sub"> мин</span>
                      </td>

                      <td
                        className="admin-cell-when"
                        title={dayTime(lastSeen(row))}
                      >
                        {ago(lastSeen(row))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
