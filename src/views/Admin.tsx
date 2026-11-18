import { useEffect, useMemo, useState } from "react";

import { api } from "../lib/api";
import type { AdminAccount } from "../lib/api";
import { levelProgress, xpFrom } from "../lib/levels";
import { taskWordGenitive } from "../lib/plural";

import "./Admin.css";

/**
 * The closed-beta roster.
 *
 * This page exists to answer one question — *is anyone stuck?* — so every
 * column is a count, a badge or a timestamp. It deliberately does not open a
 * student's answers: the trainer ships its keys to the browser, which makes
 * "admin can read answers" a pointless power to grant and a real one to lose.
 *
 * The server enforces `role === "admin"`; this component only decides whether
 * to render a link. A student who types `/admin` gets the same empty answer as
 * any other unauthorised route.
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
