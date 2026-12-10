import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, CaretRight, X } from "@phosphor-icons/react";

import { paperById } from "../content";
import { useAllAttempts } from "../lib/attemptStore";
import type { Attempt, AttemptResult } from "../lib/attemptStore";
import type { Paper, PaperSection, Question } from "../types/paper";

import QuestionPrompt from "../components/QuestionRenderer/QuestionPrompt";

import "./PaperReview.css";

/**
 * Re-reading a finished attempt.
 *
 * The attempt store has always kept the per-question `given` and `key` strings;
 * what was missing was a door back to them. This page is that door: a history
 * row links here and every question is shown with what was committed beside
 * what the key wanted.
 *
 * It reads the stored strings rather than re-grading the paper. Re-grading would
 * compare today's answers against today's key, but the point of the page is what
 * the student actually typed on the day, and the store is the only witness to
 * that. Questions are matched back to content by id for their prompt, so the
 * task text can be re-read; when content has moved on, the row still renders
 * from the stored strings alone.
 *
 * The prompt sits behind a disclosure rather than open. A mock has 74 tasks and
 * several of them repeat a long passage — rendering every passage up front would
 * bury the answers, which are the reason the page exists.
 */

type Row = { result: AttemptResult; question: Question | null };

type SectionView = {
  section: PaperSection;
  rows: Row[];
};

/**
 * Split a run's flat result list back into its sections.
 *
 * Question ids are **not** unique across a paper — every section numbers its own
 * tasks from `1.1` — so a plain id lookup would file the Listening `1.1` under
 * whichever section happened to be indexed last.
 *
 * Newer rows carry `layout`, the `[sectionId, count]` partition recorded at
 * check time. That is exact, and it keeps a review readable even after the
 * content gains or loses a task. Rows written before `layout` existed fall back
 * to a positional replay against today's paper: walk the sections and take as
 * many results as each one has gradeable questions. That is correct as long as
 * the content has not changed since the run, which is the best that can be done
 * for a row that predates the field.
 *
 * Results left over either way still belong to the record. They are appended to
 * the last section rather than dropped, and their question is resolved against
 * the whole paper as a fallback.
 */
function buildSections(paper: Paper, attempt: Attempt): SectionView[] {
  const targetSections =
    attempt.scope === "practice" && attempt.sectionId
      ? paper.sections.filter((section) => section.id === attempt.sectionId)
      : paper.sections;

  const out: SectionView[] = [];
  let cursor = 0;

  // `layout` is authoritative when present; otherwise every section present in
  // the run is counted from content.
  const plan = attempt.layout?.length
    ? attempt.layout.map((entry) => ({
        id: entry.id,
        count: entry.count,
      }))
    : targetSections.map((section) => ({
        id: section.id,
        count: section.questions.filter(
          (question) => question.type !== "none"
        ).length,
      }));

  for (const step of plan) {
    const section = paper.sections.find((item) => item.id === step.id);

    if (!section) {
      // The section was renamed or removed from the content: keep its results in
      // the record under a synthetic heading rather than losing them.
      const rows = attempt.results
        .slice(cursor, cursor + step.count)
        .map((result) => ({ result, question: null }));

      cursor += rows.length;

      if (rows.length > 0) {
        out.push({
          section: { ...paper.sections[0], id: step.id, title: step.id },
          rows,
        });
      }

      continue;
    }

    const gradeable = section.questions.filter(
      (question) => question.type !== "none"
    );

    const rows: Row[] = [];

    for (let index = 0; index < step.count; index += 1) {
      const result = attempt.results[cursor];

      if (!result) break;

      cursor += 1;

      // Content may have shifted since the run; fall back to a positional
      // question so the row keeps a title.
      rows.push({ result, question: gradeable[index] ?? null });
    }

    if (rows.length > 0) out.push({ section, rows });
  }

  if (cursor < attempt.results.length) {
    const anywhere = new Map<string, Question>();

    for (const section of paper.sections) {
      for (const question of section.questions) {
        if (!anywhere.has(question.id)) anywhere.set(question.id, question);
      }
    }

    const leftovers = attempt.results.slice(cursor).map((result) => ({
      result,
      question: anywhere.get(result.id) ?? null,
    }));

    const last = out[out.length - 1];

    if (last) last.rows.push(...leftovers);
    else if (targetSections[0]) {
      out.push({ section: targetSections[0], rows: leftovers });
    }
  }

  return out;
}

export default function PaperReview() {
  const { attemptId } = useParams();
  const attempts = useAllAttempts();

  const attempt = useMemo(
    () => attempts.find((row) => row.id === attemptId) ?? null,
    [attempts, attemptId]
  );

  const paper = useMemo(
    () => (attempt ? paperById(attempt.paperId) ?? null : null),
    [attempt]
  );

  const sections = useMemo(
    () => (paper && attempt ? buildSections(paper, attempt) : []),
    [paper, attempt]
  );

  /** Only the mistakes, when toggled — the reason most people open this page. */
  const [wrongOnly, setWrongOnly] = useState(false);

  if (!attempt) {
    return (
      <div className="app-page review-page">
        <p className="review-missing">
          Эта попытка не найдена — возможно, её удалили.
        </p>

        <Link className="review-back" to="/papers">
          <ArrowLeft size={14} aria-hidden="true" />
          К заданиям
        </Link>
      </div>
    );
  }

  const percent =
    attempt.graded === 0
      ? 0
      : Math.round((attempt.correct / attempt.graded) * 100);

  const wrongCount = attempt.results.filter(
    (row) => row.correct === false
  ).length;

  return (
    <div className="app-page review-page">
      <header className="app-page-head review-head">
        <div className="review-head-main">
          <Link className="review-back" to="/papers">
            <ArrowLeft size={14} aria-hidden="true" />
            К заданиям
          </Link>

          <h1>{attempt.label}</h1>

          <p className="review-sub">
            {when(attempt.finishedAt)} · {spent(attempt.spentSec)} ·{" "}
            {attempt.scope === "mock" ? "полный вариант" : "раздел"} · +
            {attempt.xp} XP
          </p>
        </div>

        <div className="review-score">
          <span className="review-percent">{percent}%</span>
          <span className="review-fraction">
            {attempt.correct} из {attempt.graded}
          </span>
        </div>
      </header>

      <div className="review-toolbar">
        <button
          type="button"
          className={`review-toggle${wrongOnly ? " is-on" : ""}`}
          onClick={() => setWrongOnly((value) => !value)}
          aria-pressed={wrongOnly}
        >
          <X size={13} aria-hidden="true" />
          Только ошибки
          <span className="review-toggle-count">{wrongCount}</span>
        </button>
      </div>

      {sections.map(({ section, rows }) => {
        const visible = wrongOnly
          ? rows.filter(({ result }) => result.correct !== true)
          : rows;

        if (visible.length === 0) return null;

        return (
          <section className="review-section" key={section.id}>
            <h2 className="review-section-head">{section.title}</h2>

            <ul className="review-list">
              {visible.map(({ result, question }) => {
                const verdict =
                  result.correct === true
                    ? "is-correct"
                    : result.correct === false
                      ? "is-wrong"
                      : "is-unmarked";

                return (
                  <li key={result.id} className={`review-row ${verdict}`}>
                    <div className="review-row-head">
                      <span className="review-id">{result.id}</span>

                      <span className="review-verdict" aria-hidden="true">
                        {result.correct === true ? (
                          <Check size={13} />
                        ) : result.correct === false ? (
                          <X size={13} />
                        ) : (
                          <span className="review-verdict-none">—</span>
                        )}
                      </span>

                      <span className="review-title">
                        {question?.title ?? "Задание"}
                      </span>
                    </div>

                    <div className="review-answers">
                      <div className="review-answer">
                        <span className="review-answer-label">Ваш ответ</span>
                        <span className="review-answer-given">
                          {result.given || "—"}
                        </span>
                      </div>

                      <CaretRight
                        className="review-answer-arrow"
                        size={14}
                        aria-hidden="true"
                      />

                      <div className="review-answer">
                        <span className="review-answer-label">Ключ</span>
                        <span className="review-answer-key">
                          {result.key ?? "проверяется вручную"}
                        </span>
                      </div>
                    </div>

                    {question?.context || question?.prompt ? (
                      <details className="review-task">
                        <summary className="review-task-toggle">
                          Показать задание
                        </summary>

                        {question.context ? (
                          <QuestionPrompt
                            text={question.context}
                            className="review-context"
                          />
                        ) : null}

                        {question.prompt ? (
                          <QuestionPrompt
                            text={question.prompt}
                            className="review-prompt"
                          />
                        ) : null}
                      </details>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function when(timestamp: number) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function spent(seconds: number) {
  if (seconds < 60) return `${seconds} с`;

  return `${Math.round(seconds / 60)} мин`;
}
