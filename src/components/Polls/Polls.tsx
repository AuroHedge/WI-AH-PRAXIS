import { useEffect, useMemo, useState } from "react";
import { Check } from "@phosphor-icons/react";

import { api, ApiError } from "../../lib/api";
import type { PollAnswers, PollQuestion, Poll } from "../../lib/polls/types";

import "./Polls.css";

/**
 * The student's side of an authored poll.
 *
 * A poll is an *invitation*, not a gate: the dashboard still works if it is
 * never opened, and answering is one click per question with no submit button
 * that can fail. Answers save as they are given, so a half-finished poll is
 * still a half-finished poll when the tab closes — which is the only behaviour
 * that survives a beta tester's actual attention span.
 *
 * Everything about the poll comes from the server. This component decides what
 * each answer *looks* like, never whether it is allowed; the server re-validates
 * every value against the stored questions on save.
 */

const QUESTION_LABEL: Record<string, string> = {
  scale: "шкала",
  boolean: "да / нет",
  text: "текст",
  single: "один вариант",
  multi: "несколько вариантов",
};

function PollAnswer({
  question,
  value,
  onChange,
  disabled,
}: {
  question: PollQuestion;
  value: PollAnswers[string] | undefined;
  onChange: (next: PollAnswers[string]) => void;
  disabled: boolean;
}) {
  if (question.type === "scale") {
    const points = [];

    for (let point = question.min; point <= question.max; point += 1) {
      points.push(point);
    }

    return (
      <div className="poll-scale" role="group" aria-label={question.prompt}>
        {points.map((point) => (
          <button
            key={point}
            type="button"
            className="poll-scale-btn"
            data-on={value === point ? "true" : undefined}
            aria-pressed={value === point}
            disabled={disabled}
            onClick={() => onChange(point)}
          >
            {point}
          </button>
        ))}
      </div>
    );
  }

  if (question.type === "boolean") {
    return (
      <div className="poll-choices" role="group" aria-label={question.prompt}>
        {[
          { flag: true, label: question.trueLabel },
          { flag: false, label: question.falseLabel },
        ].map(({ flag, label }) => (
          <button
            key={String(flag)}
            type="button"
            className="poll-choice"
            data-on={value === flag ? "true" : undefined}
            aria-pressed={value === flag}
            disabled={disabled}
            onClick={() => onChange(flag)}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }

  if (question.type === "text") {
    return (
      <textarea
        className="poll-text"
        rows={3}
        maxLength={question.maxLength}
        placeholder="Необязательно"
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        aria-label={question.prompt}
      />
    );
  }

  if (question.type === "single") {
    return (
      <div className="poll-choices" role="radiogroup" aria-label={question.prompt}>
        {question.options.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            className="poll-choice"
            data-on={value === option ? "true" : undefined}
            disabled={disabled}
            onClick={() => onChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    );
  }

  // multi
  const picked = Array.isArray(value) ? value : [];
  const atLimit = picked.length >= question.maxChoices;

  return (
    <div className="poll-choices" role="group" aria-label={question.prompt}>
      {question.options.map((option) => {
        const on = picked.includes(option);

        return (
          <button
            key={option}
            type="button"
            className="poll-choice"
            data-on={on ? "true" : undefined}
            aria-pressed={on}
            // A choice already made can always be undone; only *adding* is
            // blocked at the limit, so the student is never trapped.
            disabled={disabled || (!on && atLimit)}
            onClick={() =>
              onChange(
                on
                  ? picked.filter((item) => item !== option)
                  : [...picked, option]
              )
            }
          >
            {on ? <Check size={12} aria-hidden="true" /> : null}
            {option}
          </button>
        );
      })}
      <span className="poll-hint">
        не больше {question.maxChoices}
      </span>
    </div>
  );
}

export default function Polls() {
  const [poll, setPoll] = useState<Poll | null>(null);
  const [answers, setAnswers] = useState<PollAnswers>({});
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  /** Stay on the finished card after the last answer rather than vanishing. */
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;

    api
      .polls()
      .then(async (payload) => {
        const first = payload.polls.find(
          (item) => item.answered < item.questions
        );

        if (!first || cancelled) return;

        const full = await api.poll(first.id);

        if (cancelled) return;

        setPoll(full.poll);
        setAnswers(full.answers);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;

        // A poll is optional furniture: a failure to load one must not put an
        // error on the dashboard. Silent is correct here.
        if (cause instanceof ApiError && cause.status === 401) return;

        setError(
          cause instanceof Error ? cause.message : "Не удалось загрузить опрос"
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const answered = useMemo(() => {
    if (!poll) return 0;

    return poll.questions.filter((question) => question.id in answers).length;
  }, [poll, answers]);

  if (!poll) return null;

  if (poll.closedAt && !done) return null;

  const complete = answered === poll.questions.length;

  const setAnswer = (question: PollQuestion, value: PollAnswers[string]) => {
    const next = { ...answers, [question.id]: value };

    setAnswers(next);
    setState("saving");
    setError(null);

    api
      .savePollAnswers(poll.id, next)
      .then(() => {
        setState("saved");

        const total = poll.questions.filter((item) => item.id in next).length;

        if (total === poll.questions.length) setDone(true);
      })
      .catch((cause: unknown) => {
        setState("error");
        setError(
          cause instanceof Error ? cause.message : "Не удалось сохранить ответ"
        );

        // Roll back so the UI does not claim an answer the server rejected.
        setAnswers(answers);
      });
  };

  return (
    <section className="panel poll-panel">
      <div className="panel-head">
        <h2 className="panel-title">{poll.title}</h2>

        <span className="poll-progress">
          {answered} из {poll.questions.length}
        </span>
      </div>

      {poll.intro ? <p className="poll-intro">{poll.intro}</p> : null}

      {done || complete ? (
        <p className="poll-thanks">
          <Check size={14} aria-hidden="true" />
          Готово — спасибо. Ответы можно изменить, пока опрос открыт.
        </p>
      ) : null}

      <ol className="poll-questions">
        {poll.questions.map((question, index) => (
          <li className="poll-question" key={question.id}>
            <div className="poll-question-head">
              <span className="poll-question-num">{index + 1}</span>
              <p className="poll-question-prompt">{question.prompt}</p>
              <span className="poll-question-type">
                {QUESTION_LABEL[question.type] ?? question.type}
              </span>
            </div>

            <PollAnswer
              question={question}
              value={answers[question.id]}
              onChange={(value) => setAnswer(question, value)}
              disabled={Boolean(poll.closedAt)}
            />
          </li>
        ))}
      </ol>

      {error ? <p className="poll-error">{error}</p> : null}

      <p className="poll-saved" aria-live="polite">
        {state === "saving"
          ? "Сохраняем…"
          : state === "saved"
            ? "Сохранено"
            : ""}
      </p>
    </section>
  );
}
