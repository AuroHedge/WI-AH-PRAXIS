import { useEffect, useMemo, useRef, useState } from "react";
import type { SyntheticEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Bookmark, TimerOff } from "lucide-react";

import selectSound from "../assets/sfx/answer select.ogg";
import questionNavSound from "../assets/sfx/switch questions.ogg";
import bookmarkSound from "../assets/sfx/bookmark.ogg";
import reviewSound from "../assets/sfx/review.ogg";
import exitSound from "../assets/sfx/save.ogg";
import opriLogo from "../assets/opri site.svg";

import "./PaperView.css";

import municipal2025 from "../content/papers/municipal2025";

import QuestionRenderer from "../components/QuestionRenderer/QuestionRenderer";
import GroupedTask from "../components/QuestionRenderer/TaskGroup";

import { isAnswered } from "../lib/questionState";
import { getPrefs } from "../lib/prefs";
import { notify } from "../lib/notify";
import { playCue } from "../lib/uiSound";
import { TIMER_NOTIFICATIONS } from "../content/notifications";
import { loadProgress, saveProgress } from "../lib/storage";
import { useCopyGuard } from "../lib/useCopyGuard";
import { setQuiet } from "../lib/quiet";
import { gradeSection, gradeStep, isTextEntry } from "../lib/grading";
import type { GradedAnswer } from "../lib/grading";
import { awardAnswers, pauseLevelDisplay, resetRunCounters, resumeLevelDisplay } from "../lib/levelStore";
import {
  applyStepAnswer,
  buildSteps,
  isGrouped,
  stepIndexFor,
} from "../lib/taskSteps";

function formatTime(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/** "Task 1 - Item 1" → "Task 1" for a grouped task page. */
function taskTitle(step: { lead: { title: string } } | undefined) {
  const title = step?.lead.title ?? "";

  return title.replace(/\s*-\s*Item\s*\d+\s*$/i, "").trim() || title;
}

export default function PaperView() {
  const selectRef = useRef<HTMLAudioElement | null>(null);
  const navRef = useRef<HTMLAudioElement | null>(null);
  const bookmarkRef = useRef<HTMLAudioElement | null>(null);
  const exitRef = useRef<HTMLAudioElement | null>(null);
  const reviewRef = useRef<HTMLAudioElement | null>(null);

  const navigate = useNavigate();

  // `/paper/:attemptId` is the timed mock; `/practice/:paperId/:sectionId`
  // opens one section with the timer disabled.
  const { sectionId } = useParams();

  const isPractice = Boolean(sectionId);
  const paper = municipal2025;

  const practiceSection = isPractice
    ? paper.sections.find((section) => section.id === sectionId)
    : undefined;

  // Unknown section in the URL: fall back to the list instead of crashing on
  // an empty section array.
  const missingPracticeSection = isPractice && !practiceSection;

  useEffect(() => {
    if (missingPracticeSection) navigate("/papers", { replace: true });
  }, [missingPracticeSection, navigate]);

  /** Single-section slice of the paper used for practice runs. */
  const activePaper = useMemo(() => {
    if (!practiceSection) return paper;

    return { ...paper, sections: [practiceSection] };
  }, [paper, practiceSection]);

  /** Practice runs keep their own progress slot per section. */
  const storageId = isPractice
    ? `practice-${paper.id}-${practiceSection?.id ?? sectionId}`
    : paper.id;

  const saved = loadProgress(storageId);

  const [paperState, setPaperState] = useState(() => structuredClone(activePaper));
  const [sectionIndex, setSectionIndex] = useState(
    isPractice ? 0 : saved?.sectionIndex ?? 0
  );
  const [questionIndex, setQuestionIndex] = useState(saved?.questionIndex ?? 0);
  const [paused, setPaused] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(saved?.bookmarks ?? []);
  const warningShown = useRef(false);
  const timeUpShown = useRef(false);
  const [timeLeft, setTimeLeft] = useState(
    // Practice runs have no clock; keep the stored value neutral.
    isPractice ? 0 : saved?.timeLeft ?? paper.duration * 60
  );

  const currentSection = paperState.sections[sectionIndex];
  const currentQuestion = currentSection.questions[questionIndex];

  // One page per numbered exam task: questions sharing a `task` id collapse
  // into a single step.
  const steps = useMemo(() => buildSteps(currentSection), [currentSection]);
  const stepIndex = stepIndexFor(steps, questionIndex);
  const currentStep = steps[stepIndex] ?? steps[0];
  const grouped = currentStep ? isGrouped(currentStep) : false;

  const questionKey = `${sectionIndex}-${currentStep?.key ?? questionIndex}`;
  const stepKey = `${sectionIndex}-${currentStep?.startIndex ?? questionIndex}`;

  const navScrollRef = useRef<HTMLDivElement | null>(null);
  const activeDotRef = useRef<HTMLButtonElement | null>(null);

  // Keep the current question visible in the navigator.
  useEffect(() => {
    const container = navScrollRef.current;
    const dot = activeDotRef.current;

    if (!container || !dot) return;

    const containerBox = container.getBoundingClientRect();
    const dotBox = dot.getBoundingClientRect();

    const outsideY = dotBox.top < containerBox.top || dotBox.bottom > containerBox.bottom;
    const outsideX = dotBox.left < containerBox.left || dotBox.right > containerBox.right;

    if (outsideY) {
      container.scrollTop +=
        dotBox.top - containerBox.top - containerBox.height / 2 + dotBox.height / 2;
    }

    if (outsideX) {
      container.scrollLeft +=
        dotBox.left - containerBox.left - containerBox.width / 2 + dotBox.width / 2;
    }
  }, [sectionIndex, questionIndex]);

  useCopyGuard();

  /**
   * Latest verdict for each text field whose edits have not been settled yet.
   * Declared up here because the run-reset effect below clears it.
   */
  const pendingText = useRef<GradedAnswer[]>([]);

  // A paper open is a new run: answers were never persisted, so re-answering
  // this time is genuinely new work. Without this, a second practice run in the
  // same tab would earn nothing.
  useEffect(() => {
    resetRunCounters();
    pendingText.current = [];
  }, [storageId]);

  // A timed paper outranks every background cue: no Pomodoro toast, no finish
  // chime while the student is mid-mock. The flag is cleared on unmount, so
  // leaving the paper restores normal behaviour. The level badge is frozen on
  // the same lifecycle, because a bar that moves on a right answer is a key.
  useEffect(() => {
    if (isPractice) return;

    const previous = setQuiet(true);
    pauseLevelDisplay();

    return () => {
      setQuiet(previous);
      resumeLevelDisplay();
    };
  }, [isPractice]);

  // ---------------- TIMER ----------------

  useEffect(() => {
    if (paused || isPractice) return;

    const timer = setInterval(() => {
      setTimeLeft((value) => (value <= 0 ? 0 : value - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [paused, isPractice]);

  useEffect(() => {
    if (isPractice) return;

    if (timeLeft === 600 && !warningShown.current) {
      warningShown.current = true;

      if (getPrefs().warnBeforeEnd) {
        notify({ ...TIMER_NOTIFICATIONS.tenMinutesLeft, force: true });
      }
    }

    if (timeLeft === 0 && !timeUpShown.current) {
      timeUpShown.current = true;

      notify({ ...TIMER_NOTIFICATIONS.timeUp, force: true });
    }
  }, [timeLeft, isPractice]);

  // ---------------- ANSWERS ----------------

  /**
   * Answer controls are noisy if every keystroke clicks, so the cue fires on
   * the act of activating a control — entering a field, picking an option —
   * and never on typing inside one.
   *
   * One physical click on a field reports three times (pointerdown, focus,
   * click), so the cue is deduped **per element**, not by a time window. A time
   * window alone was the bug behind the double cue: a slow pointer or a touch
   * tap spreads the three events far enough apart to slip past it. Keying on
   * the element means the follow-ups are always swallowed, while clicking a
   * different option right afterwards still clicks.
   */
  const lastCueAt = useRef(0);
  const lastCueEl = useRef<Element | null>(null);

  const activateAnswer = (event: SyntheticEvent) => {
    const target = event.target as HTMLElement | null;

    const control = target?.closest(
      "input, textarea, button, [role='radio'], [role='checkbox']"
    );

    if (!control) return;

    const now = performance.now();

    // Same control, still settling: pointerdown → focus → click.
    if (control === lastCueEl.current && now - lastCueAt.current < 1200) return;

    lastCueEl.current = control;
    lastCueAt.current = now;

    playCue(selectRef);
  };

  /**
   * Answers arrive one keystroke at a time for text fields, so grading on every
   * change would be a disaster: typing "something" passes through "so" and
   * would mark a `so` key solved. Text-entry answers are graded on blur
   * instead; anything committed by a click is already settled.
   *
   * The graded result is stashed at input time rather than re-read from state
   * on blur: a blur can land in the same tick as the last keystroke, before
   * React has committed the new answer, and re-reading state would then grade
   * the previous value.
   */
  const settleTextAnswers = () => {
    if (pendingText.current.length === 0) return;

    const graded = pendingText.current;
    pendingText.current = [];

    awardAnswers(graded);
  };

  const setAnswer = (value: unknown) => {
    const currentStepForAnswer = currentStep;

    setPaperState((prev) => {
      const updated = structuredClone(prev);
      const section = updated.sections[sectionIndex];
      const step = buildSteps(section).find((candidate) =>
        candidate.questions.some((question) => question.id === currentQuestion.id)
      );

      if (!step) return prev;

      applyStepAnswer(section, step, value);

      return updated;
    });

    // Grading happens here, not inside the updater: React may run an updater
    // twice, and awarding XP twice would drift the ladder.
    if (!currentStepForAnswer) return;

    const graded = gradeStep(paper.id, currentStepForAnswer, value);
    const textEntry = currentStepForAnswer.questions.every(isTextEntry);

    if (textEntry) {
      // Keep only the latest verdict per question; see the note above.
      const latest = new Map(pendingText.current.map((a) => [a.key, a]));
      graded.forEach((answer) => latest.set(answer.key, answer));

      pendingText.current = Array.from(latest.values());
      return;
    }

    awardAnswers(graded);
  };

  // ---------------- BOOKMARKS ----------------

  const toggleBookmark = () => {
    playCue(bookmarkRef);

    setBookmarks((prev) => {
      if (prev.includes(questionKey)) {
        return prev.filter((key) => key !== questionKey);
      }

      return [...prev, questionKey];
    });
  };

  // ---------------- PROGRESS ----------------

  /** Live copy of the paper, so the unmount award sees the final answers. */
  const latestPaper = useRef(paperState);

  useEffect(() => {
    latestPaper.current = paperState;
  }, [paperState]);

  /**
   * Credit whatever is on the page when the run ends.
   *
   * Answers committed before this point already paid as they were made; this
   * catches anything left unsettled (a text field edited and then abandoned by
   * closing the tab) and any step restored from a saved position.
   * `awardAnswers` dedupes, so nothing is credited twice.
   */
  useEffect(() => {
    return () => {
      awardAnswers(
        latestPaper.current.sections.flatMap((section) =>
          gradeSection(paper.id, section)
        )
      );
    };
  }, [paper.id]);

  const totalQuestions = useMemo(
    () =>
      paperState.sections.reduce(
        (sum, section) =>
          sum + section.questions.filter((question) => question.type !== "none").length,
        0
      ),
    [paperState.sections]
  );

  const answeredCount = useMemo(
    () =>
      paperState.sections.reduce(
        (count, section) =>
          count + section.questions.filter((question) => isAnswered(question)).length,
        0
      ),
    [paperState.sections]
  );

  const progress = totalQuestions === 0 ? 0 : (answeredCount / totalQuestions) * 100;

  /** Per-section answered counts, saved so the dashboard survives a reload. */
  const sectionAnsweredCounts = useMemo(
    () =>
      paperState.sections.map(
        (section) =>
          section.questions.filter((question) => isAnswered(question)).length
      ),
    [paperState.sections]
  );

  // Header bar shows progress inside the current section only.
  const sectionTotal = useMemo(
    () =>
      currentSection.questions.filter((question) => question.type !== "none").length,
    [currentSection]
  );

  const sectionAnswered = useMemo(
    () =>
      currentSection.questions.filter((question) => isAnswered(question)).length,
    [currentSection]
  );

  const sectionProgress =
    sectionTotal === 0 ? 0 : (sectionAnswered / sectionTotal) * 100;

  // ---------------- AUTO SAVE ----------------

  /**
   * Answers live only in memory, so opening a paper again legitimately starts
   * empty. Keeping the high-water mark means that does not wipe the dashboard
   * back to zero — the snapshot tracks the furthest the user has reached.
   */
  function snapshotCounts() {
    const previous = loadProgress(storageId);

    const perSection = sectionAnsweredCounts.map((count, index) =>
      Math.max(count, previous?.sectionAnswered?.[index] ?? 0)
    );

    return {
      answered: Math.max(
        answeredCount,
        previous?.answered ?? 0,
        perSection.reduce((sum, count) => sum + count, 0)
      ),
      sectionAnswered: perSection,
    };
  }

  useEffect(() => {
    // An unknown section redirects away; do not create a junk progress row for
    // the id that was in the bad URL.
    if (missingPracticeSection) return;

    const counts = snapshotCounts();

    saveProgress(storageId, {
      sectionIndex,
      questionIndex,
      timeLeft,
      bookmarks,
      answered: counts.answered,
      total: totalQuestions,
      sectionAnswered: counts.sectionAnswered,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    sectionIndex,
    questionIndex,
    bookmarks,
    timeLeft,
    storageId,
    answeredCount,
    totalQuestions,
    sectionAnsweredCounts,
    missingPracticeSection,
  ]);

  // ---------------- NAVIGATION ----------------

  function goTo(section: number, question: number) {
    playCue(navRef);

    settleTextAnswers();

    setSectionIndex(section);
    setQuestionIndex(question);
  }

  function goNext() {
    playCue(navRef);

    settleTextAnswers();

    if (stepIndex < steps.length - 1) {
      const next = steps[stepIndex + 1];
      setQuestionIndex(next.startIndex);
      return;
    }

    if (sectionIndex < paperState.sections.length - 1) {
      setSectionIndex((value) => value + 1);
      setQuestionIndex(0);
      return;
    }

    navigate("/papers");
  }

  function goBack() {
    playCue(navRef);

    settleTextAnswers();

    if (stepIndex > 0) {
      const previous = steps[stepIndex - 1];
      setQuestionIndex(previous.startIndex);
      return;
    }

    if (sectionIndex > 0) {
      const previous = paperState.sections[sectionIndex - 1];
      const previousSteps = buildSteps(previous);

      setSectionIndex((value) => value - 1);
      setQuestionIndex(
        previousSteps[previousSteps.length - 1]?.startIndex ?? 0
      );
    }
  }

  function saveAndExit() {
    playCue(exitRef);

    settleTextAnswers();

    const counts = snapshotCounts();

    saveProgress(storageId, {
      sectionIndex,
      questionIndex,
      timeLeft,
      bookmarks,
      answered: counts.answered,
      total: totalQuestions,
      sectionAnswered: counts.sectionAnswered,
    });

    setTimeout(() => navigate("/papers"), 120);
  }

  const isLastQuestion =
    sectionIndex === paperState.sections.length - 1 &&
    stepIndex === steps.length - 1;

  const timeColour =
    timeLeft === 0
      ? "var(--danger)"
      : timeLeft <= 600
      ? "var(--warn)"
      : "var(--text)";

  return (
    <div className="paper-view">
      {/* SIDEBAR */}

      <aside className="question-sidebar glass">
        <div className="q-nav-head">
          <h2 className="paper-title">{paperState.title}</h2>

          <div className="q-nav-meta">
            <span className="q-nav-meta-label">
              {isPractice ? "раздел" : "весь тест"}
            </span>
            <span>
              {answeredCount} / {totalQuestions}
            </span>
            <span>{Math.round(progress)}%</span>
          </div>

          <div
            className="q-nav-bar"
            role="progressbar"
            aria-label="Прогресс по всему тесту"
            aria-valuemin={0}
            aria-valuemax={totalQuestions}
            aria-valuenow={answeredCount}
          >
            <div
              className="q-nav-bar-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="q-nav-scroll" ref={navScrollRef}>
          {paperState.sections.map((section, sectionIdx) => {
            const sectionQuestions = section.questions.filter(
              (question) => question.type !== "none"
            );

            const sectionDone = sectionQuestions.filter((question) =>
              isAnswered(question)
            ).length;

            const sectionSteps = buildSteps(section);

            return (
              <div
                key={section.id}
                className={`section-block${
                  sectionIdx === sectionIndex ? " is-current" : ""
                }`}
              >
                <div className="section-head">
                  <span className="section-label">{section.title}</span>
                  <span className="section-count">
                    {sectionDone}/{sectionQuestions.length}
                  </span>
                </div>

                <div className="question-grid">
                  {sectionSteps.map((step) => {
                    const active =
                      sectionIdx === sectionIndex && step.key === currentStep.key;

                    const answeredInStep = step.questions.filter((question) =>
                      isAnswered(question)
                    ).length;

                    const done =
                      step.lead.type !== "none" && answeredInStep > 0;

                    const bookmarked = bookmarks.includes(
                      `${sectionIdx}-${step.key}`
                    );

                    const label = step.rangeLabel;

                    return (
                      <button
                        key={step.key}
                        type="button"
                        ref={active ? activeDotRef : undefined}
                        className={[
                          "q-dot",
                          step.questions.length > 1 ? "is-group" : "",
                          active ? "is-active" : "",
                          done ? "is-done" : "",
                          bookmarked ? "is-bookmarked" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        title={`${section.title} — ${label}`}
                        aria-label={`${section.title}, задание ${label}`}
                        aria-current={active ? "step" : undefined}
                        onClick={() => goTo(sectionIdx, step.startIndex)}
                      >
                        <span className="q-dot-label">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="q-nav-legend">
          <span>
            <i className="legend-dot legend-dot--done" /> отвечено
          </span>
          <span>
            <i className="legend-dot legend-dot--active" /> текущий
          </span>
          <span>
            <i className="legend-mark" aria-hidden="true" /> закладка
          </span>
        </div>
      </aside>

      {/* MAIN */}

      <main className="paper-content">
        {/* HEADER */}

        <div className="paper-header-bar">
          <div className="paper-counter">
            <span className="paper-counter-section">
              {currentSection.title}
            </span>
            <span className="paper-counter-id">
              Задание {currentStep?.rangeLabel ?? currentQuestion.id}
            </span>
          </div>

          <div className="paper-progress">
            <div
              className="progress-bar"
              role="progressbar"
              aria-label="Прогресс по разделу"
              aria-valuemin={0}
              aria-valuemax={sectionTotal}
              aria-valuenow={sectionAnswered}
            >
              <div
                className="progress-fill"
                style={{ width: `${sectionProgress}%` }}
              />
            </div>

            <span className="progress-text">
              {sectionAnswered}/{sectionTotal}
            </span>
          </div>

          <div className="paper-brand">
            <img
              className="paper-opri"
              src={opriLogo}
              alt="OPRI"
              aria-hidden="true"
            />

            {isPractice ? (
              <div className="timer timer--off" title="Таймер отключён">
                <TimerOff size={14} aria-hidden="true" />
                без таймера
              </div>
            ) : (
              <div className="timer" style={{ color: timeColour }}>
                {formatTime(timeLeft)}
              </div>
            )}
          </div>
        </div>

        {/* QUESTION */}

        <div key={stepKey} className="question-fade">
          <div className="glass question-card">
            {/* Watermark: a very low-contrast OPRI mark behind the task, so a
                screenshot of the paper still carries the source. Purely
                decorative — hidden from assistive tech. */}
            <img
              className="question-watermark"
              src={opriLogo}
              alt=""
              aria-hidden="true"
            />

            <div className="question-header">
              <div className="question-heading">
                <h1 className="question-title">
                  {grouped ? taskTitle(currentStep) : currentQuestion.title}
                </h1>
              </div>

              <button
                type="button"
                className={`bookmark-btn ${
                  bookmarks.includes(questionKey) ? "is-active" : ""
                }`}
                onClick={toggleBookmark}
                aria-label={
                  bookmarks.includes(questionKey)
                    ? "Убрать из закладок"
                    : "Добавить задание в закладки"
                }
                aria-pressed={bookmarks.includes(questionKey)}
                title={
                  bookmarks.includes(questionKey)
                    ? "В закладках"
                    : "В закладки"
                }
                hidden={currentQuestion.type === "none"}
              >
                <Bookmark
                  size={18}
                  fill={bookmarks.includes(questionKey) ? "currentColor" : "none"}
                />
              </button>
            </div>

            <div
              className="answer-surface"
              onFocusCapture={activateAnswer}
              onClickCapture={activateAnswer}
              onPointerDownCapture={activateAnswer}
              onBlurCapture={settleTextAnswers}
            >
              {grouped ? (
                <GroupedTask
                  questions={currentStep.questions}
                  setAnswer={setAnswer}
                />
              ) : (
                <QuestionRenderer
                  question={currentQuestion}
                  setAnswer={setAnswer}
                />
              )}
            </div>
          </div>
        </div>

        {/* CONTROLS */}

        <div className="paper-controls">
          <button type="button" className="control-btn" onClick={goBack}>
            ← Назад
          </button>

          {!isPractice && (
            <button
              type="button"
              className="control-btn secondary"
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? "Продолжить" : "Пауза"}
            </button>
          )}

          <button
            type="button"
            className="control-btn secondary"
            onClick={saveAndExit}
          >
            {isPractice ? "К списку" : "Сохранить и выйти"}
          </button>

          <button type="button" className="control-btn primary" onClick={goNext}>
            {isLastQuestion
              ? isPractice
                ? "Закончить раздел"
                : "Закончить"
              : "Дальше →"}
          </button>
        </div>
      </main>

      {paused && !isPractice && (
        <div className="pause-overlay">
          <div className="pause-card glass">
            <h1>Тестирование приостановлено.</h1>
            <p>Таймер заморожен.</p>

            <button
              type="button"
              className="control-btn primary"
              onClick={() => setPaused(false)}
            >
              Вернуться
            </button>
          </div>
        </div>
      )}

      <audio ref={navRef} src={questionNavSound} preload="auto" />
      <audio ref={selectRef} src={selectSound} preload="auto" />
      <audio ref={bookmarkRef} src={bookmarkSound} preload="auto" />
      <audio ref={reviewRef} src={reviewSound} preload="auto" />
      <audio ref={exitRef} src={exitSound} preload="auto" />
    </div>
  );
}
