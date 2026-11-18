import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { SyntheticEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Bookmark, TimerOff } from "lucide-react";

import selectSound from "../assets/sfx/answer select.mp3";
import questionNavSound from "../assets/sfx/switch questions.mp3";
import bookmarkSound from "../assets/sfx/bookmark.mp3";
import reviewSound from "../assets/sfx/review.mp3";
import exitSound from "../assets/sfx/save.mp3";
import opriLogo from "../assets/opri site.svg";

import "./PaperView.css";

import { paperById, papers } from "../content";

import QuestionRenderer from "../components/QuestionRenderer/QuestionRenderer";
import GroupedTask from "../components/QuestionRenderer/TaskGroup";
import TaskContext from "../components/QuestionRenderer/TaskContext";

// Base widget styles. Imported here rather than in `QuestionRenderer.tsx`
// because `PaperView.css` is the file that refines them for the exam page, and
// this is the only page that renders an answer surface.
import "../components/QuestionRenderer/QuestionRenderer.css";

import { isAnswered } from "../lib/questionState";
import { getPrefs } from "../lib/prefs";
import { notify } from "../lib/notify";
import { playCue } from "../lib/uiSound";
import { TIMER_NOTIFICATIONS } from "../content/notifications";
import { loadProgress, saveProgress } from "../lib/storage";
import { loadPaperProgress, practiceStorageId } from "../lib/paperStats";
import { useCopyGuard } from "../lib/useCopyGuard";
import { usePaperShortcuts } from "../lib/usePaperShortcuts";
import { useActiveItem } from "../lib/useActiveItem";
import { setQuiet } from "../lib/quiet";
import { gradeSection } from "../lib/grading";
import { awardRun } from "../lib/levelStore";
import { collectResults } from "../lib/answerReview";
import { recordAttempt, useAllAttempts } from "../lib/attemptStore";
import { announceXp } from "../lib/xpAnnounce";
import { setReview, useReview } from "../lib/reviewStore";
import CheckPanel from "../components/CheckPanel/CheckPanel";
import AnswerKey from "../components/CheckPanel/AnswerKey";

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

  // `/paper/:paperId` is the timed mock; `/practice/:paperId/:sectionId`
  // opens one section with the timer disabled.
  const { paperId, sectionId } = useParams();

  const isPractice = Boolean(sectionId);

  // Unknown id in the URL: fall back to the first paper rather than crashing,
  // and let the effect below send the reader back to the list.
  const resolved = paperById(paperId ?? "");
  const paper = resolved ?? papers[0];

  const missingPaper = !resolved;

  const practiceSection = isPractice
    ? paper.sections.find((section) => section.id === sectionId)
    : undefined;

  // Unknown section in the URL: fall back to the list instead of crashing on
  // an empty section array.
  const missingPracticeSection = isPractice && !practiceSection;

  useEffect(() => {
    if (missingPaper || missingPracticeSection) {
      navigate("/papers", { replace: true });
    }
  }, [missingPaper, missingPracticeSection, navigate]);

  /** Single-section slice of the paper used for practice runs. */
  const activePaper = useMemo(() => {
    if (!practiceSection) return paper;

    return { ...paper, sections: [practiceSection] };
  }, [paper, practiceSection]);

  /** Practice runs keep their own progress slot per section. */
  const storageId = isPractice
    ? practiceStorageId(paper, practiceSection?.id ?? sectionId ?? "")
    : paper.id;

  const saved = isPractice ? loadProgress(storageId) : loadPaperProgress(paper);

  const [paperState, setPaperState] = useState(() => structuredClone(activePaper));
  const [sectionIndex, setSectionIndex] = useState(
    isPractice ? 0 : saved?.sectionIndex ?? 0
  );
  const [questionIndex, setQuestionIndex] = useState(saved?.questionIndex ?? 0);
  const [paused, setPaused] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(saved?.bookmarks ?? []);
  const warningShown = useRef(false);
  const timeUpShown = useRef(false);
  /**
   * Wall clock the run began, used for the "spent" figure in history. Seeded in
   * the run-start effect rather than here: reading the clock during render is
   * impure and React would rightly complain.
   */
  const startedAt = useRef(0);
  const [timeLeft, setTimeLeft] = useState(() => {
    // Practice runs have no clock; keep the stored value neutral.
    if (isPractice) return 0;

    // A saved clock at zero is a spent paper, not a resumable one: keeping it
    // would check the run the instant it opens.
    const stored = saved?.timeLeft ?? 0;

    return stored > 0 ? stored : paper.duration * 60;
  });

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

  /**
   * The final page of the run: last task of the last section.
   *
   * «Проверить» lives only here. It used to sit in the control bar of every
   * task, which put a finish-the-paper button next to «Дальше» while most of the
   * run was still ahead — one misclick ended the attempt early and locked the
   * keys open, since checking is one-way. Hiding it until the end makes the
   * order of operations obvious: read to the end, then check.
   *
   * A clock expiry can still check early from anywhere; that path is not the
   * button and does not depend on this.
   */
  const isLastStep =
    sectionIndex === paperState.sections.length - 1 &&
    stepIndex === steps.length - 1;

  const navScrollRef = useRef<HTMLDivElement | null>(null);
  const activeDotRef = useRef<HTMLButtonElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  /**
   * Whether the mark can pin.
   *
   * A watermark only earns its name on a task taller than the screen — on a
   * short one there is nothing to scroll, so pinning it would just shove it
   * into the card's bottom edge. CSS cannot measure itself without collapsing
   * to a definite height, so the measurement happens here and the card carries
   * the answer as `data-mark`.
   */
  const [markMode, setMarkMode] = useState<"pin" | "center">("center");

  useLayoutEffect(() => {
    const card = cardRef.current;

    if (!card) return;

    const measure = () => {
      setMarkMode(card.offsetHeight > window.innerHeight ? "pin" : "center");
    };

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(card);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stepKey]);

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
   * A checked run is read-only: the keys are on screen, so editing an answer
   * would mean nothing. Declared before the timer effect because the clock
   * stops with the exam.
   */
  const review = useReview();
  const reviewing = review !== null;

  /**
   * Per-question verdicts for the checked run, keyed by question id.
   *
   * `null` until the run is checked: the navigator must not be able to colour
   * a step before the paper stops being an exam. The store already owns these
   * rows, so this is a lookup rather than a second grading pass.
   */
  const attempts = useAllAttempts();

  const verdicts = useMemo(() => {
    if (!review) return null;

    const row = attempts.find((item) => item.id === review.attemptId);

    if (!row) return null;

    /**
     * Keys are scoped by section index, because ids repeat across sections
     * (every section numbers its tasks from 1.1). A plain `id → verdict` map
     * would let Reading 1.1 overwrite Listening 1.1 and colour the wrong dots.
     *
     * The flat result list is partitioned by `layout` in paper order, so it is
     * replayed positionally — the same way `PaperReview` splits it.
     */
    const plan = row.layout?.length
      ? row.layout
      : paperState.sections.map((section) => ({
          id: section.id,
          count: section.questions.filter((question) => question.type !== "none")
            .length,
        }));

    const out = new Map<string, boolean | null>();
    let cursor = 0;

    plan.forEach((step, sectionIdx) => {
      const section = paperState.sections.find((item) => item.id === step.id);

      const gradeable = section
        ? section.questions.filter((question) => question.type !== "none")
        : [];

      for (let index = 0; index < step.count; index += 1) {
        const result = row.results[cursor];

        if (!result) break;

        cursor += 1;

        out.set(`${sectionIdx}:${gradeable[index]?.id ?? result.id}`, result.correct);
      }
    });

    return out;
    // `paperState.sections` only changes identity on an edit, and a checked run
    // is read-only, so the map is built once per checked run.
  }, [attempts, review, paperState.sections]);

  // A paper open is a new run. Answers were never persisted, so re-answering
  // this time is genuinely new work; the run id is what the level store uses to
  // pay once, on check.
  const runId = useRef("");

  useEffect(() => {
    const now = Date.now();

    runId.current = `run-${now}`;
    startedAt.current = now;
    setReview(null);
  }, [storageId]);

  // A timed paper outranks every background cue: no Pomodoro toast, no finish
  // chime while the student is mid-mock. Quiet also mutes the XP award itself,
  // so checking the paper lifts it first — the award is the paper's own
  // message, not background chatter. The flag is restored on unmount.
  useEffect(() => {
    if (isPractice) return;

    const previous = setQuiet(true);

    return () => {
      setQuiet(previous);
    };
  }, [isPractice]);

  // ---------------- TIMER ----------------

  useEffect(() => {
    if (paused || isPractice || reviewing) return;

    const timer = setInterval(() => {
      setTimeLeft((value) => (value <= 0 ? 0 : value - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [paused, isPractice, reviewing]);

  useEffect(() => {
    if (isPractice) return;

    if (timeLeft === 600 && !warningShown.current) {
      warningShown.current = true;

      if (getPrefs().warnBeforeEnd) {
        notify({ ...TIMER_NOTIFICATIONS.tenMinutesLeft, force: true });
      }
    }
  }, [timeLeft, isPractice]);

  // ---------------- ANSWERS ----------------

  /**
   * Which row the digits answer.
   *
   * Every multiple-choice page in this content is a *grouped* task (one audio
   * track, five stems), so `currentQuestion` is only the lead row and answering
   * it from a keypress would be wrong four times out of five. The cursor keeps
   * the "active" row instead: whatever the pointer last touched, or the first
   * unanswered row on a fresh page.
   *
   * Declared before `activateAnswer` because that handler feeds it: touching a
   * row with the pointer moves the keyboard cursor to the same row, so the two
   * inputs never disagree about what "this question" means.
   */
  const { activeId, activate, advance } = useActiveItem(
    currentStep?.questions ?? []
  );

  const activeQuestion =
    currentStep?.questions.find((question) => question.id === activeId) ??
    currentQuestion;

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

    const row = target
      ?.closest("[data-question-id]")
      ?.getAttribute("data-question-id");

    if (row) activate(row);

    const now = performance.now();

    // Same control, still settling: pointerdown → focus → click.
    if (control === lastCueEl.current && now - lastCueAt.current < 1200) return;

    lastCueEl.current = control;
    lastCueAt.current = now;

    playCue(selectRef);
  };

  /**
   * Every input path early-returns while the review is up (see `review` above):
   * a checked run is read-only.
   *
   * Wrapped in `useCallback` because the keyboard-shortcut hook keeps a
   * document-level listener keyed on this function: an unstable identity would
   * unbind and rebind that listener on every keystroke that redraws the paper.
   */
  const setAnswer = useCallback(
    (value: unknown) => {
      if (reviewing) return;

      setPaperState((prev) => {
        const updated = structuredClone(prev);
        const section = updated.sections[sectionIndex];
        const step = buildSteps(section).find((candidate) =>
          candidate.questions.some(
            (question) => question.id === currentQuestion.id
          )
        );

        if (!step) return prev;

        applyStepAnswer(section, step, value);

        return updated;
      });
    },
    [reviewing, sectionIndex, currentQuestion.id]
  );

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

  /**
   * Check the run: grade every section, store the attempt, pay the XP.
   *
   * This is the one place XP is earned from the paper, and it takes a
   * deliberate click. Nothing pays while answers are being made, so there is no
   * bar to watch and no key to infer from it — and the keys appear here, at the
   * moment the paper stops being an exam.
   */
  const checkRun = (reason: "manual" | "time") => {
    if (reviewing) return;

    const sections = paperState.sections;

    const results = sections.flatMap((section) => collectResults(section));
    const graded = sections.flatMap((section) =>
      gradeSection(paper.id, section)
    );

    const gradedCount = results.filter((row) => row.correct !== null).length;
    const correct = results.filter((row) => row.correct === true).length;
    const answered = sections
      .flatMap((section) => section.questions)
      .filter((question) => isAnswered(question)).length;

    // Nothing answered means nothing to report: an empty run should not take a
    // row in the history, and the manual button is disabled for exactly this
    // case. The clock path is the one that can still reach here, so guard both.
    if (answered === 0) {
      if (reason === "time") notify({ ...TIMER_NOTIFICATIONS.timeUp, force: true });

      setReview(null);
      return;
    }

    const now = Date.now();

    const spentSec = isPractice
      ? Math.max(0, Math.round((now - startedAt.current) / 1000))
      : Math.max(0, paper.duration * 60 - timeLeft);

    const attemptId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `a-${now}`;

    const award = awardRun(runId.current, graded);

    recordAttempt({
      id: attemptId,
      paperId: paper.id,
      scope: isPractice ? "practice" : "mock",
      ...(isPractice && practiceSection ? { sectionId: practiceSection.id } : {}),
      label: isPractice ? practiceSection?.title ?? "Раздел" : paperState.title,
      startedAt: startedAt.current || now,
      finishedAt: now,
      spentSec,
      graded: gradedCount,
      correct,
      answered,
      total: results.length,
      xp: award.gained,
      results,
      layout: sections.map((section) => ({
        id: section.id,
        count: section.questions.filter(
          (question) => question.type !== "none"
        ).length,
      })),
    });

    setReview({ attemptId });

    // The keys are now on screen: this is the paper's own "review" cue, and the
    // one moment the exam is over. It plays here rather than on the panel so it
    // fires for both the manual check and the clock running out.
    playCue(reviewRef);

    // A finished mock hands the clock back: the paper is no longer being sat.
    setPaused(false);

    announceXp(award, { force: true });

    if (reason === "time") notify({ ...TIMER_NOTIFICATIONS.timeUp, force: true });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /**
   * Start over with a clean paper.
   *
   * Checking is final for a run — keys are on screen — so "ещё раз" has to be a
   * genuinely new run: fresh state, fresh clock, fresh run id for the XP guard.
   */
  const restartRun = () => {
    const now = Date.now();
    const fresh = isPractice ? 0 : paper.duration * 60;

    setPaperState(structuredClone(activePaper));
    setSectionIndex(0);
    setQuestionIndex(0);
    setPaused(false);
    setBookmarks([]);
    setTimeLeft(fresh);
    warningShown.current = false;
    timeUpShown.current = false;
    runId.current = `run-${now}`;
    startedAt.current = now;
    setReview(null);

    saveProgress(storageId, {
      sectionIndex: 0,
      questionIndex: 0,
      timeLeft: fresh,
      bookmarks: [],
      answered: 0,
      total: activePaper.sections.reduce(
        (sum, section) =>
          sum +
          section.questions.filter((question) => question.type !== "none").length,
        0
      ),
      sectionAnswered: [],
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /**
   * The clock running out ends the mock: it checks the run and reveals the
   * keys. Declared after `checkRun` so the effect closes over a function that
   * already exists — the previous order meant a lint-level temporal dead zone.
   */
  useEffect(() => {
    if (isPractice || timeLeft !== 0 || timeUpShown.current) return;

    timeUpShown.current = true;
    checkRun("time");
    // `checkRun` is deliberately not a dependency: it closes over the paper at
    // the moment of checking, and re-running the effect would re-check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, isPractice]);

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
    const previous = isPractice ? loadProgress(storageId) : loadPaperProgress(paper);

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

    setSectionIndex(section);
    setQuestionIndex(question);
  }

  function goNext() {
    playCue(navRef);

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

    // The last page has no "next" — its control bar offers «Проверить»
    // instead, so reaching the end never scores a run by accident.
  }

  function goBack() {
    playCue(navRef);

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

  /**
   * Write one answer of a grouped task from the keyboard.
   *
   * The task renderers own their `commit` helpers, but those are internal to
   * each widget. A keypress arrives at the view, so it has to build the same
   * `id → answer` map the widget would have built: carry over what the step
   * already holds, then set this one. `setAnswer` clones and applies, exactly
   * as it does for a pointer click.
   *
   * A page with one question is *not* grouped, and `applyStepAnswer` assigns the
   * raw value to it — handing it a map would store the map as the answer. So the
   * shape has to follow the step, not the pointer.
   *
   * Advancing the cursor is left to the caller: a single-value answer is done
   * after one keypress, but a checkbox row is not — moving on after the first
   * toggle would make "tick two of these" impossible from the keyboard.
   */
  const commitAnswer = useCallback(
    (id: string, value: unknown) => {
      if (reviewing) return;

      const step = currentStep;
      if (!step) return;

      if (!grouped) {
        setAnswer(value);
        return;
      }

      const answers: Record<string, unknown> = {};

      step.questions.forEach((question) => {
        answers[question.id] = question.id === id ? value : question.userAnswer;
      });

      setAnswer(answers);
    },
    [reviewing, grouped, currentStep, setAnswer]
  );

  /**
   * Keyboard shortcuts.
   *
   * Digits answer the active row and then move down to the next unanswered one,
   * so a five-item listening task is `1`, `3`, `2`, `1`, `3` and no mouse. A
   * row type a digit cannot express (a typed blank, a drag highlight) simply
   * declines the key and stays put. Arrow keys always change page.
   */
  const pickOption = useCallback(
    (index: number) => {
      if (reviewing) return false;

      const question = activeQuestion;

      if (question.type === "mcq") {
        if (index >= question.options.length) return false;

        commitAnswer(question.id, index);
        advance(question.id);
        return true;
      }

      if (question.type === "multi") {
        if (index >= question.options.length) return false;

        const pickedAnswers = Array.isArray(question.userAnswer)
          ? (question.userAnswer as number[])
          : [];

        // No `advance`: see `commitAnswer`.
        commitAnswer(
          question.id,
          pickedAnswers.includes(index)
            ? pickedAnswers.filter((value) => value !== index).sort((a, b) => a - b)
            : [...pickedAnswers, index].sort((a, b) => a - b)
        );

        return true;
      }

      if (question.type === "truefalse" && index < 2) {
        commitAnswer(question.id, index === 0);
        advance(question.id);
        return true;
      }

      return false;
    },
    // `commitAnswer` closes over the step and the review state.
    [reviewing, activeQuestion, commitAnswer, advance]
  );

  usePaperShortcuts({
    onOption: pickOption,
    onPrevious: goBack,
    onNext: goNext,
    // A checked run is read-only; expiry has no next page to move to.
    disabled: reviewing || paused,
  });

  function saveAndExit() {
    playCue(exitRef);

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

                    const stepQuestions = step.questions.filter(
                      (question) => question.type !== "none"
                    );

                    const stepTotal = stepQuestions.length;

                    /**
                     * Before the check the dot only knows how much of the task
                     * is filled in. After the check it knows the verdict — and
                     * that is the only time it is allowed to: a green/red dot
                     * during a timed paper would be an answer key in the
                     * sidebar.
                     */
                    const verdictState = (() => {
                      if (!verdicts || stepTotal === 0) return null;

                      const graded = stepQuestions
                        .map((question) => verdicts.get(`${sectionIdx}:${question.id}`))
                        .filter((value): value is boolean => typeof value === "boolean");

                      if (graded.length === 0) return "is-empty";

                      const right = graded.filter(Boolean).length;

                      if (right === graded.length) return "is-correct";
                      if (right === 0) return "is-wrong";

                      return "is-half";
                    })();

                    const answeredInStep = stepQuestions.filter((question) =>
                      isAnswered(question)
                    ).length;

                    const progressState =
                      verdictState ??
                      (stepTotal === 0 || answeredInStep === 0
                        ? "is-empty"
                        : answeredInStep >= stepTotal
                          ? "is-done"
                          : "is-partial");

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
                          progressState,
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
          {verdicts ? (
            <>
              <span>
                <i className="legend-dot legend-dot--correct" /> верно
              </span>
              <span>
                <i className="legend-dot legend-dot--half" /> частично
              </span>
              <span>
                <i className="legend-dot legend-dot--wrong" /> неверно
              </span>
            </>
          ) : (
            <>
              <span>
                <i className="legend-dot legend-dot--empty" /> пусто
              </span>
              <span>
                <i className="legend-dot legend-dot--filled" /> отвечено
              </span>
            </>
          )}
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
        {/* STICKY TOP — the checked result and the test header ride together,
            so the score stays on screen while the student walks the keys. */}

        <div className="paper-top">
          {reviewing && <CheckPanel onRestart={restartRun} />}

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
        </div>

        {/* QUESTION */}

        <div key={stepKey} className="question-fade">
          <div className="glass question-card" ref={cardRef} data-mark={markMode}>
            {/* Watermark overlay: between the rounded rectangles and the text.
                `data-mark` above decides whether it pins to the screen or sits
                centred in the card. */}
            <span className="question-mark" aria-hidden="true" />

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
              inert={reviewing}
            >
              {grouped ? (
                <GroupedTask
                  questions={currentStep.questions}
                  setAnswer={setAnswer}
                />
              ) : (
                <>
                  {/* A single question can still carry shared material (a
                      reading passage several items refer to), which prints
                      above the inputs exactly as it does in a grouped task. */}
                  <TaskContext question={currentQuestion} />

                  <QuestionRenderer
                    question={currentQuestion}
                    setAnswer={setAnswer}
                  />
                </>
              )}
            </div>

            {reviewing && <AnswerKey questions={currentStep.questions} />}
          </div>
        </div>

        {/* CONTROLS */}

        <div className="paper-controls">
          <button type="button" className="control-btn" onClick={goBack}>
            ← Назад
          </button>

          {!isPractice && !reviewing && (
            <button
              type="button"
              className="control-btn secondary"
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? "Продолжить" : "Пауза"}
            </button>
          )}

          {!reviewing && (
            <>
              <button
                type="button"
                className="control-btn secondary"
                onClick={saveAndExit}
              >
                {isPractice ? "К списку" : "Сохранить и выйти"}
              </button>

              {/* The last page has no "next": the check button is the only
                  forward action there. */}
              {!isLastStep && (
                <button
                  type="button"
                  className="control-btn primary"
                  onClick={goNext}
                >
                  Дальше →
                </button>
              )}

              {isLastStep && (
                <button
                  type="button"
                  className="control-btn control-btn--check"
                  onClick={() => checkRun("manual")}
                  disabled={answeredCount === 0}
                  title={
                    answeredCount === 0
                      ? "Сначала ответьте хотя бы на одно задание"
                      : "Проверить работу и открыть ключи"
                  }
                >
                  Проверить
                </button>
              )}
            </>
          )}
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
