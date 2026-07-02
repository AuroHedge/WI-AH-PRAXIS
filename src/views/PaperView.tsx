import { useEffect, useState } from "react";
import "./PaperView.css";

import logo from "../assets/opri site.svg";

import municipal2024 from "../content/papers/municipal2024";
import { loadProgress, saveProgress } from "../lib/storage";
import { isAnswered } from "../lib/questionState";
import QuestionRenderer from "../components/QuestionRenderer/QuestionRenderer";

export default function PaperView() {
  const paper = municipal2024;
  const saved = loadProgress(paper.id);

  const [paperState, setPaperState] = useState(paper);

  const [sectionIndex, setSectionIndex] = useState(saved?.sectionIndex ?? 0);
  const [questionIndex, setQuestionIndex] = useState(saved?.questionIndex ?? 0);

const [selectedHighlights, setSelectedHighlights] = useState<number[]>([]);

useEffect(() => {
  const interval = setInterval(() => {
    setTimeLeft((t) => Math.max(0, t - 1));
  }, 1000);

  return () => clearInterval(interval);
}, []);

  // optional future use
  const [completed, setCompleted] = useState<Record<string, boolean>>(
    saved?.completed ?? {}
  );

  const currentSection = paperState.sections[sectionIndex];
  const currentQuestion = currentSection.questions[questionIndex];

const sectionDuration =
  currentSection.duration ?? paper.duration * 60;

const [timeLeft, setTimeLeft] = useState(sectionDuration);

useEffect(() => {
  const sectionDuration =
    currentSection.duration ?? paper.duration * 60;

  setTimeLeft(sectionDuration);
}, [sectionIndex]);

  // ---------------- ANSWERS ----------------
  const setAnswer = (value: any) => {
    setPaperState((prev) => {
      const updated = structuredClone(prev);
      updated.sections[sectionIndex].questions[questionIndex].userAnswer = value;
      return updated;
    });
  };

  function calculateScore(paperState: any) {
  let score = 0;
  let total = 0;

  for (const section of paperState.sections) {
    for (const q of section.questions) {
      if (!q.correctAnswer) continue;

      total++;

      if (q.type === "mcq" || q.type === "truefalse") {
        if (q.userAnswer === q.correctAnswer) score++;
      }

      if (q.type === "short") {
        if (
          q.userAnswer?.toString().trim().toLowerCase() ===
          q.correctAnswer.toString().trim().toLowerCase()
        ) {
          score++;
        }
      }

      if (q.type === "error-highlight") {
        const correct =
          JSON.stringify(q.userAnswer?.sort?.()) ===
          JSON.stringify(q.correctHighlights?.sort?.());

        if (correct) score++;
      }
    }
  }

  return { score, total };
}

const finishPaper = () => {
  const result = calculateScore(paperState);

  saveProgress(paper.id, {
    sectionIndex,
    questionIndex,
    timeLeft,
    result,
  });

  alert(`Score: ${result.score}/${result.total}`);

  window.location.href = "/papers";
};

  // ---------------- TIMER ----------------
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // ---------------- PROGRESS ----------------
  const totalQuestions = paperState.sections.reduce(
    (acc, s) => acc + s.questions.length,
    0
  );

  const currentFlatIndex =
    paperState.sections
      .slice(0, sectionIndex)
      .reduce((acc, s) => acc + s.questions.length, 0) +
    questionIndex +
    1;

  const progress = (currentFlatIndex / totalQuestions) * 100;

  // ---------------- AUTO SAVE ----------------
  useEffect(() => {
    saveProgress(paper.id, {
      sectionIndex,
      questionIndex,
      completed,
      timeLeft,
    });
  }, [sectionIndex, questionIndex, completed, timeLeft]);

  // ---------------- NAV ----------------
  const goNext = () => {
    const isLastQ = questionIndex === currentSection.questions.length - 1;

    if (!isLastQ) {
      setQuestionIndex((q) => q + 1);
    } else if (sectionIndex < paperState.sections.length - 1) {
      setSectionIndex((s) => s + 1);
      setQuestionIndex(0);
    }
  };

  const goBack = () => {
    if (questionIndex > 0) {
      setQuestionIndex((q) => q - 1);
    } else if (sectionIndex > 0) {
      const prev = paperState.sections[sectionIndex - 1];
      setSectionIndex((s) => s - 1);
      setQuestionIndex(prev.questions.length - 1);
    }
  };

  const saveAndExit = () => {
    saveProgress(paper.id, {
      sectionIndex,
      questionIndex,
      completed,
      timeLeft,
    });

    window.location.href = "/papers";
  };

  // ---------------- RENDER ----------------
  return (
    <div className="paper-view">

      {/* SIDEBAR */}
      <aside className="question-sidebar glass">
        <h2 className="paper-title">{paperState.title}</h2>

        {paperState.sections.map((section, sIdx) => (
          <div key={section.id} className="section-block">
            <div className="section-label">{section.title}</div>

            <div className="question-timeline">
              {section.questions.map((q, qIdx) => {
                const isActive =
                  sIdx === sectionIndex && qIdx === questionIndex;

                const isDone = isAnswered(q);

                const state = isDone
                  ? "done"
                  : isActive
                  ? "active"
                  : "todo";

                return (
                  <div
                    key={q.id}
                    className={`q-dot ${state}`}
                    onClick={() => {
                      setSectionIndex(sIdx);
                      setQuestionIndex(qIdx);
                    }}
                  >
                    {q.id}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </aside>

      {/* MAIN */}
      <main className="paper-content">

        {/* HEADER */}
        <div className="paper-header-bar">
          <div className="paper-counter">
            QUESTION {currentQuestion.id} —{" "}
            {currentSection.title.toUpperCase()}
          </div>

          

          <div className="paper-brand">
            <div className="opri-slot">
              <img src={logo} alt="OPRI" />
            </div>
          </div>
        </div>

        <div className="timer">
            {Math.floor(timeLeft / 60)}:
            {(timeLeft % 60).toString().padStart(2, "0")}
          </div>
        
        <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

        {/* QUESTION */}
        <div key={currentQuestion.id} className="question-fade">
            <div className="glass problem-card question-card">
            <h1 className="question-title">
                {currentQuestion.title}
            </h1>

            <QuestionRenderer
                question={currentQuestion}
                setAnswer={setAnswer}
            />
            </div>
        </div>
        {/* CONTROLS */}
        <div className="paper-controls">
          <button onClick={goBack} className="control-btn">
            ← Back
          </button>

          <button
            onClick={saveAndExit}
            className="control-btn secondary"
          >
            Save & Exit
          </button>

          <button onClick={goNext} className="control-btn primary">
            Next →
          </button>
        </div>

      </main>
    </div>
  );
}