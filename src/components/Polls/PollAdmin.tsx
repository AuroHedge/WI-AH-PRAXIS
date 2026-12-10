import { useEffect, useMemo, useState } from "react";
import {
  CaretDown,
  Plus,
  Trash,
  PaperPlaneTilt,
  ChartBar,
  Lock,
  LockOpen,
} from "@phosphor-icons/react";

import { api, ApiError } from "../../lib/api";
import type {
  AdminPollSummary,
  DraftQuestion,
  PollQuestionResult,
  PollResults,
  QuestionType,
} from "../../lib/polls/types";

import "./PollAdmin.css";

/**
 * Authoring and reading polls, on the admin page.
 *
 * Two screens in one panel, switched by `view`:
 *
 *   - **list**   every poll with its response count, plus "new poll"
 *   - **compose** the question builder
 *   - **results** the aggregate for one poll
 *
 * The composer stores a draft in local state only. Nothing is sent until
 * «Отправить», because a half-built poll is not a poll and an admin who
 * abandons the form should not leave a broken one behind.
 */

const TYPE_LABELS: Record<QuestionType, string> = {
  scale: "Шкала 0–5",
  boolean: "Да / нет",
  text: "Короткий текст",
  single: "Один вариант",
  multi: "Несколько вариантов",
};

function emptyQuestion(type: QuestionType): DraftQuestion {
  const base: DraftQuestion = { type, prompt: "" };

  if (type === "scale") return { ...base, min: 0, max: 5 };
  if (type === "boolean") return { ...base, trueLabel: "Да", falseLabel: "Нет" };
  if (type === "text") return { ...base, maxLength: 300 };
  if (type === "single") return { ...base, options: ["", ""] };

  return { ...base, options: ["", ""], maxChoices: 2 };
}

/**
 * Build the request body from the draft.
 *
 * Blank option rows are dropped rather than rejected: an admin who typed two
 * options and left a third row empty meant two. The server still enforces the
 * minimum of two, so this can only be permissive where it is safe.
 */
function toPayload(draft: {
  title: string;
  intro: string;
  audienceMode: "all" | "some";
  audience: string[];
  questions: DraftQuestion[];
}) {
  const questions = draft.questions.map((question) => {
    const clean = { ...question };

    if (Array.isArray(clean.options)) {
      clean.options = clean.options
        .map((option) => option.trim())
        .filter((option) => option.length > 0);
    }

    return clean;
  });

  return {
    title: draft.title.trim(),
    intro: draft.intro.trim(),
    audience: draft.audienceMode === "all" ? null : draft.audience,
    questions,
  };
}

function QuestionEditor({
  question,
  index,
  onChange,
  onRemove,
  canRemove,
}: {
  question: DraftQuestion;
  index: number;
  onChange: (next: DraftQuestion) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const patch = (next: Partial<DraftQuestion>) => onChange({ ...question, ...next });

  const setOption = (at: number, value: string) => {
    const options = [...(question.options ?? [])];
    options[at] = value;
    patch({ options });
  };

  return (
    <li className="pa-question">
      <div className="pa-question-head">
        <span className="pa-question-num">{index + 1}</span>

        <select
          className="pa-select"
          value={question.type}
          onChange={(event) =>
            onChange(emptyQuestion(event.target.value as QuestionType))
          }
          aria-label="Тип вопроса"
        >
          {(Object.keys(TYPE_LABELS) as QuestionType[]).map((type) => (
            <option key={type} value={type}>
              {TYPE_LABELS[type]}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="pa-icon-btn"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label="Удалить вопрос"
          title="Удалить вопрос"
        >
          <Trash size={13} aria-hidden="true" />
        </button>
      </div>

      <input
        className="pa-input"
        value={question.prompt}
        placeholder="Текст вопроса"
        onChange={(event) => patch({ prompt: event.target.value })}
        aria-label="Текст вопроса"
      />

      {question.type === "scale" ? (
        <div className="pa-row">
          <label className="pa-field">
            <span>От</span>
            <input
              className="pa-number"
              type="number"
              min={0}
              max={10}
              value={question.min ?? 0}
              onChange={(event) => patch({ min: Number(event.target.value) })}
            />
          </label>

          <label className="pa-field">
            <span>До</span>
            <input
              className="pa-number"
              type="number"
              min={1}
              max={10}
              value={question.max ?? 5}
              onChange={(event) => patch({ max: Number(event.target.value) })}
            />
          </label>
        </div>
      ) : null}

      {question.type === "boolean" ? (
        <div className="pa-row">
          <label className="pa-field">
            <span>Да — подпись</span>
            <input
              className="pa-input"
              value={question.trueLabel ?? "Да"}
              onChange={(event) => patch({ trueLabel: event.target.value })}
            />
          </label>

          <label className="pa-field">
            <span>Нет — подпись</span>
            <input
              className="pa-input"
              value={question.falseLabel ?? "Нет"}
              onChange={(event) => patch({ falseLabel: event.target.value })}
            />
          </label>
        </div>
      ) : null}

      {question.type === "text" ? (
        <label className="pa-field">
          <span>Максимум символов</span>
          <input
            className="pa-number"
            type="number"
            min={1}
            max={500}
            value={question.maxLength ?? 300}
            onChange={(event) => patch({ maxLength: Number(event.target.value) })}
          />
        </label>
      ) : null}

      {question.type === "single" || question.type === "multi" ? (
        <div className="pa-options">
          {(question.options ?? []).map((option, at) => (
            <div className="pa-option-row" key={at}>
              <input
                className="pa-input"
                value={option}
                placeholder={`Вариант ${at + 1}`}
                onChange={(event) => setOption(at, event.target.value)}
                aria-label={`Вариант ${at + 1}`}
              />

              <button
                type="button"
                className="pa-icon-btn"
                onClick={() =>
                  patch({
                    options: (question.options ?? []).filter((_, i) => i !== at),
                  })
                }
                disabled={(question.options ?? []).length <= 2}
                aria-label="Удалить вариант"
              >
                <Trash size={12} aria-hidden="true" />
              </button>
            </div>
          ))}

          <div className="pa-options-foot">
            <button
              type="button"
              className="pa-add"
              onClick={() =>
                patch({ options: [...(question.options ?? []), ""] })
              }
            >
              <Plus size={12} aria-hidden="true" />
              вариант
            </button>

            {question.type === "multi" ? (
              <label className="pa-field">
                <span>Можно выбрать</span>
                <input
                  className="pa-number"
                  type="number"
                  min={1}
                  max={(question.options ?? []).length}
                  value={question.maxChoices ?? 2}
                  onChange={(event) =>
                    patch({ maxChoices: Number(event.target.value) })
                  }
                />
              </label>
            ) : null}
          </div>
        </div>
      ) : null}
    </li>
  );
}

/** One question's aggregate. Each type has one honest chart and no more. */
function ResultBlock({ result }: { result: PollQuestionResult }) {
  if (result.type === "scale") {
    const width = (result.max - result.min) || 1;
    const peak = Math.max(...Object.values(result.counts), 1);

    return (
      <div className="pa-result">
        <p className="pa-result-prompt">{result.prompt}</p>

        <div className="pa-scale-chart">
          {Object.entries(result.counts).map(([point, count]) => (
            <div className="pa-scale-col" key={point}>
              <div
                className="pa-scale-bar"
                style={{ height: `${(count / peak) * 100}%` }}
                title={`${count}`}
              />
              <span className="pa-scale-label">{point}</span>
              <span className="pa-scale-count">{count}</span>
            </div>
          ))}
        </div>

        <p className="pa-result-meta">
          ответов: {result.answered} · среднее:{" "}
          {result.mean === null ? "—" : result.mean} · диапазон {result.min}–
          {result.max} ({width + 1} пунктов)
        </p>
      </div>
    );
  }

  if (result.type === "boolean") {
    const total = result.answered || 1;

    return (
      <div className="pa-result">
        <p className="pa-result-prompt">{result.prompt}</p>

        <div className="pa-split">
          <div
            className="pa-split-yes"
            style={{ width: `${(result.yes / total) * 100}%` }}
          />
        </div>

        <p className="pa-result-meta">
          {result.trueLabel}: {result.yes} · {result.falseLabel}: {result.no} ·
          ответов: {result.answered}
        </p>
      </div>
    );
  }

  if (result.type === "text") {
    return (
      <div className="pa-result">
        <p className="pa-result-prompt">{result.prompt}</p>

        {result.items.length === 0 ? (
          <p className="pa-result-meta">пока нет ответов</p>
        ) : (
          <ul className="pa-texts">
            {result.items.map((item, at) => (
              <li className="pa-text-item" key={at}>
                {item.text}
              </li>
            ))}
          </ul>
        )}

        <p className="pa-result-meta">ответов: {result.answered}</p>
      </div>
    );
  }

  const peak = Math.max(...result.options.map((option) => option.count), 1);
  const total = result.answered || 1;

  return (
    <div className="pa-result">
      <p className="pa-result-prompt">{result.prompt}</p>

      <ul className="pa-option-chart">
        {result.options.map((option) => (
          <li className="pa-option-row" key={option.option}>
            <span className="pa-option-name">{option.option}</span>

            <span className="pa-option-bar-wrap">
              <span
                className="pa-option-bar"
                style={{ width: `${(option.count / peak) * 100}%` }}
              />
            </span>

            <span className="pa-option-count">
              {option.count}
              <span className="pa-option-share">
                {Math.round((option.count / total) * 100)}%
              </span>
            </span>
          </li>
        ))}
      </ul>

      <p className="pa-result-meta">
        ответов: {result.answered}
        {result.type === "multi" ? ` · можно выбрать до ${result.maxChoices}` : ""}
      </p>
    </div>
  );
}

export default function PollAdmin({ accounts }: { accounts: string[] }) {
  const [view, setView] = useState<"list" | "compose" | "results">("list");

  const [polls, setPolls] = useState<AdminPollSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [draft, setDraft] = useState({
    title: "",
    intro: "",
    audienceMode: "all" as "all" | "some",
    audience: [] as string[],
    questions: [emptyQuestion("scale")] as DraftQuestion[],
  });

  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const [results, setResults] = useState<PollResults | null>(null);
  const [resultsId, setResultsId] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);

  const loadList = () => {
    setError(null);

    api
      .adminPolls()
      .then((payload) => setPolls(payload.polls))
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error ? cause.message : "Не удалось загрузить опросы"
        );
        setPolls([]);
      });
  };

  useEffect(() => {
    let cancelled = false;

    api
      .adminPolls()
      .then((payload) => {
        if (!cancelled) setPolls(payload.polls);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;

        setError(
          cause instanceof Error ? cause.message : "Не удалось загрузить опросы"
        );
        setPolls([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadResults = (id: string, withNames: boolean) => {
    setResultsId(id);
    setResults(null);
    setView("results");

    api
      .adminPollResults(id, withNames)
      .then(setResults)
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error ? cause.message : "Не удалось открыть ответы"
        );
      });
  };

  const send = () => {
    setSending(true);
    setSendError(null);

    api
      .createPoll(toPayload(draft))
      .then(() => {
        setDraft({
          title: "",
          intro: "",
          audienceMode: "all",
          audience: [],
          questions: [emptyQuestion("scale")],
        });
        setView("list");
        loadList();
      })
      .catch((cause: unknown) => {
        setSendError(
          cause instanceof ApiError || cause instanceof Error
            ? cause.message
            : "Не удалось отправить опрос"
        );
      })
      .finally(() => setSending(false));
  };

  const toggleClosed = (poll: AdminPollSummary) => {
    api
      .setPollClosed(poll.id, poll.closedAt === null)
      .then(() => loadList())
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : "Не удалось изменить")
      );
  };

  const removePoll = (poll: AdminPollSummary) => {
    if (!window.confirm(`Удалить «${poll.title}» вместе с ответами?`)) return;

    api
      .deletePoll(poll.id)
      .then(() => loadList())
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : "Не удалось удалить")
      );
  };

  const audienceCount = useMemo(() => draft.audience.length, [draft.audience]);

  /* ---- list ---- */

  if (view === "list") {
    return (
      <section className="panel pa-panel">
        <div className="panel-head">
          <h2 className="panel-title">Опросы</h2>

          <button
            type="button"
            className="pa-primary"
            onClick={() => setView("compose")}
          >
            <Plus size={13} aria-hidden="true" />
            новый
          </button>
        </div>

        {error ? <p className="pa-error">{error}</p> : null}

        {polls === null ? (
          <p className="pa-empty">Загружаем…</p>
        ) : polls.length === 0 ? (
          <p className="pa-empty">Опросов пока нет.</p>
        ) : (
          <ul className="pa-list">
            {polls.map((poll) => (
              <li className="pa-item" key={poll.id}>
                <button
                  type="button"
                  className="pa-item-main"
                  onClick={() => loadResults(poll.id, reveal)}
                >
                  <span className="pa-item-title">{poll.title}</span>
                  <span className="pa-item-meta">
                    {poll.questions} вопр. · ответов: {poll.responses}
                    {poll.audienceSize === null
                      ? " · все"
                      : ` · выбрано: ${poll.audienceSize}`}
                    {poll.closedAt !== null ? " · закрыт" : ""}
                  </span>
                </button>

                <div className="pa-item-actions">
                  <button
                    type="button"
                    className="pa-icon-btn"
                    onClick={() => loadResults(poll.id, reveal)}
                    aria-label="Ответы"
                    title="Ответы"
                  >
                    <ChartBar size={13} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="pa-icon-btn"
                    onClick={() => toggleClosed(poll)}
                    aria-label={poll.closedAt === null ? "Закрыть" : "Открыть"}
                    title={poll.closedAt === null ? "Закрыть" : "Открыть"}
                  >
                    {poll.closedAt === null ? (
                      <Lock size={13} aria-hidden="true" />
                    ) : (
                      <LockOpen size={13} aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    className="pa-icon-btn"
                    onClick={() => removePoll(poll)}
                    aria-label="Удалить"
                    title="Удалить"
                  >
                    <Trash size={13} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  /* ---- results ---- */

  if (view === "results") {
    return (
      <section className="panel pa-panel">
        <div className="panel-head">
          <h2 className="panel-title">{results?.title ?? "Ответы"}</h2>

          <button type="button" className="pa-link" onClick={() => setView("list")}>
            к списку
          </button>
        </div>

        {error ? <p className="pa-error">{error}</p> : null}

        {!results ? (
          <p className="pa-empty">Загружаем…</p>
        ) : (
          <>
            <p className="pa-summary">
              ответили: {results.respondents} · полностью: {results.finished} ·
              вопросов: {results.questions.length}
              {results.closedAt !== null ? " · опрос закрыт" : ""}
            </p>

            <label className="pa-toggle">
              <input
                type="checkbox"
                checked={reveal}
                onChange={(event) => {
                  const next = event.target.checked;
                  setReveal(next);
                  if (resultsId) loadResults(resultsId, next);
                }}
              />
              показывать имена
            </label>

            <div className="pa-results">
              {results.questions.map((question) => (
                <ResultBlock key={question.id} result={question} />
              ))}
            </div>

            {results.who ? (
              <ul className="pa-who">
                {results.who.map((row) => (
                  <li key={row.username}>
                    {row.username} — {row.answered} из {row.total}
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        )}
      </section>
    );
  }

  /* ---- compose ---- */

  return (
    <section className="panel pa-panel">
      <div className="panel-head">
        <h2 className="panel-title">Новый опрос</h2>

        <button type="button" className="pa-link" onClick={() => setView("list")}>
          отмена
        </button>
      </div>

      <label className="pa-field">
        <span>Название</span>
        <input
          className="pa-input"
          value={draft.title}
          placeholder="Например: как прошла неделя"
          onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        />
      </label>

      <label className="pa-field">
        <span>Вступление</span>
        <textarea
          className="pa-text"
          rows={2}
          value={draft.intro}
          placeholder="Необязательно"
          onChange={(event) => setDraft({ ...draft, intro: event.target.value })}
        />
      </label>

      <div className="pa-audience">
        <div className="pa-row">
          <button
            type="button"
            className="pa-choice"
            data-on={draft.audienceMode === "all" ? "true" : undefined}
            onClick={() => setDraft({ ...draft, audienceMode: "all" })}
          >
            все аккаунты
          </button>

          <button
            type="button"
            className="pa-choice"
            data-on={draft.audienceMode === "some" ? "true" : undefined}
            onClick={() => setDraft({ ...draft, audienceMode: "some" })}
          >
            выбранные
          </button>
        </div>

        {draft.audienceMode === "some" ? (
          <div className="pa-picker">
            {accounts.map((name) => {
              const on = draft.audience.includes(name);

              return (
                <button
                  type="button"
                  key={name}
                  className="pa-chip"
                  data-on={on ? "true" : undefined}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      audience: on
                        ? draft.audience.filter((item) => item !== name)
                        : [...draft.audience, name],
                    })
                  }
                >
                  {name}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="pa-hint">
            Опрос увидят все, включая аккаунты, созданные позже.
          </p>
        )}

        {draft.audienceMode === "some" ? (
          <p className="pa-hint">выбрано: {audienceCount}</p>
        ) : null}
      </div>

      <ol className="pa-questions">
        {draft.questions.map((question, index) => (
          <QuestionEditor
            key={index}
            question={question}
            index={index}
            canRemove={draft.questions.length > 1}
            onChange={(next) =>
              setDraft({
                ...draft,
                questions: draft.questions.map((item, at) =>
                  at === index ? next : item
                ),
              })
            }
            onRemove={() =>
              setDraft({
                ...draft,
                questions: draft.questions.filter((_, at) => at !== index),
              })
            }
          />
        ))}
      </ol>

      <div className="pa-compose-foot">
        <button
          type="button"
          className="pa-add"
          onClick={() =>
            setDraft({
              ...draft,
              questions: [...draft.questions, emptyQuestion("scale")],
            })
          }
        >
          <Plus size={12} aria-hidden="true" />
          вопрос
        </button>

        <button
          type="button"
          className="pa-primary"
          onClick={send}
          disabled={sending || draft.title.trim().length === 0}
        >
          <PaperPlaneTilt size={13} aria-hidden="true" />
          {sending ? "отправляем…" : "отправить"}
        </button>
      </div>

      {sendError ? <p className="pa-error">{sendError}</p> : null}

      <details className="pa-help">
        <summary>
          <CaretDown size={12} aria-hidden="true" />
          как это работает
        </summary>
        <p>
          Ответы сохраняются на сервере и видны только админам. Текстовые ответы
          показываются как есть, без обработки. Опрос можно закрыть — ответы
          останутся.
        </p>
      </details>
    </section>
  );
}
