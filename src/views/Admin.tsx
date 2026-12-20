import { useEffect, useMemo, useState } from "react";

import { api } from "../lib/api";
import type { AdminAccount, AdminMetrics } from "../lib/api";
import { papers } from "../content";
import { levelProgress, xpFrom } from "../lib/levels";
import { plural, taskWordGenitive } from "../lib/plural";
import PollAdmin from "../components/Polls/PollAdmin";
import ModelStatus from "../components/ModelStatus/ModelStatus";

import "./Admin.css";

/** Analytics for the closed beta: product metrics, then the roster. */
function dayTime(timestamp: number) {
  if (!timestamp) return "—";

  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function ago(timestamp: number) {
  if (!timestamp) return "ни разу";

  const days = Math.floor((Date.now() - timestamp) / 86_400_000);

  if (days <= 0) return "сегодня";
  if (days === 1) return "вчера";

  return `${days} дн. назад`;
}

function lastSeen(row: AdminAccount) {
  return Math.max(row.lastActiveAt, row.lastLoginAt);
}

/** XP is the sortable form of "level": the whole ladder is one number. */
function xpOf(row: AdminAccount) {
  return xpFrom({
    answered: row.level.answered,
    correct: row.level.solved,
    focusMinutes: row.level.focusMinutes,
  });
}

type SortKey = "name" | "role" | "level" | "answered" | "papers" | "focus" | "seen";

const SORT_VALUE: Record<SortKey, (row: AdminAccount) => number | string> = {
  name: (row) => row.username.toLowerCase(),
  role: (row) => row.role,
  level: xpOf,
  answered: (row) => row.answered,
  papers: (row) => row.papersStarted,
  focus: (row) => row.level.focusMinutes,
  seen: lastSeen,
};

/** Numeric columns are read "biggest first"; names and roles read A–Z. */
const SORT_DEFAULT_DIR: Record<SortKey, "asc" | "desc"> = {
  name: "asc",
  role: "asc",
  level: "desc",
  answered: "desc",
  papers: "desc",
  focus: "desc",
  seen: "desc",
};

/**
 * A column header that sorts.
 *
 * Clicking the active column flips it; clicking another starts from that
 * column's natural direction, so the first click on "Задания" gives the busiest
 * account rather than the quietest one. `aria-sort` is the only state a screen
 * reader needs.
 */
function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: SortKey;
  sort: { key: SortKey; dir: "asc" | "desc" };
  onSort: (key: SortKey) => void;
}) {
  const active = sort.key === sortKey;

  return (
    <th scope="col" aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        className="admin-sort"
        data-active={active || undefined}
        onClick={() => onSort(sortKey)}
      >
        {label}
        <span className="admin-sort-arrow" aria-hidden="true">
          {active ? (sort.dir === "asc" ? "↑" : "↓") : ""}
        </span>
      </button>
    </th>
  );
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
 * The last row compares a finished week against the current, partial one, so
 * mid-week it reads as a collapse or a miracle depending on nothing.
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
 * «9 класс · Reading». All three papers share a title, so the grade is what
 * tells them apart.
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

/** Recommendation kinds, in the words the student sees on the card. */
const KIND_LABELS: Record<string, string> = {
  start: "первый шаг",
  resume: "незаконченное",
  drill: "слабое место",
  unseen: "не открыто",
  stretch: "полный вариант",
};

function kindLabel(kind: string) {
  return KIND_LABELS[kind] ?? kind;
}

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

  /* Bars scale to the tallest week; a fixed axis would be flat at beta size. */
  const tallest = useMemo(
    () => Math.max(1, ...(metrics?.weekly.map((week) => week.runs) ?? [])),
    [metrics]
  );

  const opens = metrics?.materials.opens ?? [];
  const checks = metrics?.materials.checks ?? [];

  const feedback = metrics?.recommendations ?? {
    totals: {
      events: 0,
      accounts: 0,
      useful: 0,
      notUseful: 0,
      dismissed: 0,
      usefulRate: null,
    },
    byKind: [],
  };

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

            {/* The one number here that counts anonymous traffic: the accounts
                above only see people who registered, and the login screen is
                where most arrivals stop. */}
            <div className="admin-kpi">
              <span className="admin-kpi-label">Заходов</span>
              <span className="admin-kpi-value">{metrics.traffic.visits}</span>
              <span className="admin-kpi-note">
                у {metrics.traffic.visitors} браузеров
              </span>
            </div>
          </div>

          <div className="admin-block">
            <h3 className="admin-block-title">Посещения</h3>

            {metrics.traffic.visits === 0 ? (
              <p className="admin-empty admin-empty--tight">
                Заходов пока нет. Счётчик начал работать вместе с этой версией.
              </p>
            ) : (
              <>
                <div className="admin-traffic-summary">
                  <div>
                    <span className="admin-traffic-value">
                      {metrics.traffic.visits}
                    </span>
                    <span className="admin-traffic-label">заходов</span>
                  </div>
                  <div>
                    <span className="admin-traffic-value">
                      {metrics.traffic.visitors}
                    </span>
                    <span className="admin-traffic-label">браузеров</span>
                  </div>
                </div>

                <ul className="admin-list">
                  {metrics.traffic.weekly.map((week, index) => (
                    <li key={week.weekStart}>
                      <span className="admin-list-name">
                        {weekLabel(week.weekStart)}
                        {index === metrics.traffic.weekly.length - 1
                          ? " · идёт"
                          : ""}
                      </span>
                      <span className="admin-list-num">
                        {week.visits} · {week.visitors}
                      </span>
                    </li>
                  ))}
                </ul>

                <p className="admin-traffic-legend">
                  заходов · браузеров. Заход — это визит; повторные открытия
                  в течение 30 минут считаются одним.
                </p>
              </>
            )}
          </div>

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
          </div>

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
          </div>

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
          </div>

          <div className="admin-block">
            <h3 className="admin-block-title">Советы</h3>

            <p className="admin-todo">
              советов оценено: {feedback.totals.events}
              {feedback.totals.useful > 0
                ? ` · полезно ${feedback.totals.useful}`
                : ""}
              {feedback.totals.notUseful > 0
                ? ` · не полезно ${feedback.totals.notUseful}`
                : ""}
              {feedback.totals.dismissed > 0
                ? ` · скрыто ${feedback.totals.dismissed}`
                : ""}
              {feedback.totals.usefulRate === null
                ? ""
                : ` · доля полезных ${percent(feedback.totals.usefulRate)}`}
            </p>

            {feedback.byKind.length > 0 ? (
              <ul className="admin-list">
                {feedback.byKind.map((row) => (
                  <li key={row.kind}>
                    <span className="admin-list-name">
                      {kindLabel(row.kind)}
                      <span className="admin-list-sub">
                        {row.useful + row.notUseful}{" "}
                        {plural(
                          row.useful + row.notUseful,
                          "оценка",
                          "оценки",
                          "оценок"
                        )}
                      </span>
                    </span>
                    <span className="admin-list-num">
                      {percent(
                        row.useful + row.notUseful > 0
                          ? row.useful / (row.useful + row.notUseful)
                          : null
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <p className="admin-todo">TODO: NPS</p>
        </>
      )}
    </section>
  );
}

export default function Admin() {
  const [accounts, setAccounts] = useState<AdminAccount[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "seen",
    dir: "desc",
  });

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

    const read = SORT_VALUE[sort.key];
    const sign = sort.dir === "asc" ? 1 : -1;

    // Username breaks every tie, so equal values keep a stable, predictable
    // order instead of shuffling between renders.
    return [...filtered].sort((a, b) => {
      const left = read(a);
      const right = read(b);

      if (left < right) return -sign;
      if (left > right) return sign;

      return a.username.localeCompare(b.username);
    });
  }, [accounts, query, sort]);

  const started = accounts?.filter((row) => row.papersStarted > 0).length ?? 0;

  const handleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: SORT_DEFAULT_DIR[key] }
    );
  };

  return (
    <div className="app-page admin-page">
      <header className="app-page-head">
        <h1>Аналитика</h1>
        <div className="app-page-meta">
          {accounts === null
            ? "загрузка"
            : `${accounts.length} аккаунтов · ${started} начали вариант`}
        </div>
      </header>

      <div className="admin-stack">
        <MetricsPanel />

        <PollAdmin accounts={(accounts ?? []).map((row) => row.username)} />

        <ModelStatus />

        <section className="panel admin-panel">
        <div className="panel-head">
          <h2 className="panel-title">Аккаунты</h2>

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
                  <SortHeader label="Аккаунт" sortKey="name" sort={sort} onSort={handleSort} />
                  <SortHeader label="Роль" sortKey="role" sort={sort} onSort={handleSort} />
                  <SortHeader label="Уровень" sortKey="level" sort={sort} onSort={handleSort} />
                  <SortHeader label="Задания" sortKey="answered" sort={sort} onSort={handleSort} />
                  <SortHeader label="Варианты" sortKey="papers" sort={sort} onSort={handleSort} />
                  <SortHeader label="Фокус" sortKey="focus" sort={sort} onSort={handleSort} />
                  <SortHeader label="Был(а)" sortKey="seen" sort={sort} onSort={handleSort} />
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => {
                  const ladder = levelProgress(xpOf(row));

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
    </div>
  );
}
