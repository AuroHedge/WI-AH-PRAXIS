import { useRef } from "react";

import selectSound from "../assets/sfx/answer select.ogg";
import questionNavSound from "../assets/sfx/switch questions.ogg";
import bookmarkSound from "../assets/sfx/bookmark.ogg";
import reviewSound from "../assets/sfx/review.ogg"
import exitSound from "../assets/sfx/save.ogg"


/*
export default function PaperView() {
  const clickRef = useRef<HTMLAudioElement | null>(null);
  const nextRef = useRef<HTMLAudioElement | null>(null);
  const bookmarkRef = useRef<HTMLAudioElement | null>(null);

  const playSound = (ref: React.RefObject<HTMLAudioElement | null>) => {
    const audio = ref.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play();
  };

  const setAnswer = (value: any) => {
    playSound(clickRef);
    setPaperState((prev) => {
      const updated = structuredClone(prev);
      updated.sections[sectionIndex].questions[questionIndex].userAnswer = value;
      return updated;
    });
  };

  function goNext() {
    playSound(nextRef);
    // your existing goNext logic...
  }

  const toggleBookmark = () => {
    playSound(bookmarkRef);
    setBookmarks((prev) => {
      if (prev.includes(questionKey)) {
        return prev.filter((k) => k !== questionKey);
      }
      return [...prev, questionKey];
    });
  };

  return (
    <>
      <audio ref={clickRef} src={clickSound} preload="auto" />
      <audio ref={nextRef} src={nextSound} preload="auto" />
      <audio ref={bookmarkRef} src={bookmarkSound} preload="auto" />
    </>
  );
}
*/











import { Bookmark } from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import "./PaperView.css";

import logo from "../assets/opri site.svg";

import municipal2025 from "../content/papers/municipal2025";

import QuestionRenderer from "../components/QuestionRenderer/QuestionRenderer";

import { isAnswered } from "../lib/questionState";
import { loadProgress, saveProgress } from "../lib/storage";

export default function PaperView() {

  const selectRef = useRef<HTMLAudioElement | null>(null);

  const navRef = useRef<HTMLAudioElement | null>(null);

  const bookmarkRef = useRef<HTMLAudioElement | null>(null);

  const exitRef = useRef<HTMLAudioElement | null>(null);

  const reviewRef = useRef<HTMLAudioElement | null>(null);

  const playSound = (ref: React.RefObject<HTMLAudioElement | null>) => {
      const audio = ref.current;
      if (!audio) return;
      audio.currentTime = 0;
      audio.play();
    };

  const navigate = useNavigate();

  const paper = municipal2025;

  const saved = loadProgress(paper.id);

  const [paperState, setPaperState] = useState(
    structuredClone(paper)
  );

  const [sectionIndex, setSectionIndex] = useState(
    saved?.sectionIndex ?? 0
  );

  const [questionIndex, setQuestionIndex] = useState(
    saved?.questionIndex ?? 0
  );

  const [paused, setPaused] = useState(false);

  const [bookmarks, setBookmarks] = useState<string[]>([]);

  const questionKey = `${sectionIndex}-${questionIndex}`;

  const [warningShown, setWarningShown] = useState(false);

  const [timeLeft, setTimeLeft] = useState(
    saved?.timeLeft ?? paper.duration * 60
  );

  const currentSection =
    paperState.sections[sectionIndex];

  const currentQuestion =
    currentSection.questions[questionIndex];

  const currentKey =
    `${sectionIndex}-${questionIndex}`;

  // ---------------- TIMER ----------------

  useEffect(() => {

    if (paused) return;

    const timer = setInterval(() => {

      setTimeLeft((t) => {

        if (t <= 0) return 0;

        return t - 1;

      });

    }, 1000);

    return () => clearInterval(timer);

  }, [paused]);

  useEffect(() => {

    if (
      timeLeft === 600 &&
      !warningShown
    ) {

      setWarningShown(true);

      window.dispatchEvent(
        new CustomEvent("notify", {
          detail: {
            title: "Остаётся 10 минут. Тестирование не закроектся.",
            type: "warning",
          },
        })
      );

    }

    if (timeLeft === 0) {

      window.dispatchEvent(
        new CustomEvent("notify", {
          detail: {
            title: "Время вышло",
            description:
              "Вы можете продолжить работу.",
            type: "danger",
          },
        })
      );

    }

  }, [timeLeft]);
  

  // ---------------- ANSWERS ----------------

  const setAnswer = (value: any) => {

    playSound(selectRef);

    setPaperState((prev) => {

      const updated =
        structuredClone(prev);

      updated.sections
        [sectionIndex]
        .questions
        [questionIndex]
        .userAnswer = value;

      return updated;

    });

  };

  // ---------------- BOOKMARKS ----------------

  const bookmarked =

    bookmarks.includes(currentKey);

  const toggleBookmark = () => {

    playSound(bookmarkRef);

  setBookmarks((prev) => {

    if (prev.includes(questionKey)) {

      return prev.filter((k) => k !== questionKey);

    }

    return [...prev, questionKey];

  });

};

  // ---------------- PROGRESS ----------------

  
  const answered =
    useMemo(() => {

      let count = 0;

      paperState.sections.forEach((section) =>

        section.questions.forEach((q) => {

          if (isAnswered(q))
            count++;

        })

      );

      return count;

    }, [paperState]);

  const totalQuestions =
    paperState.sections.reduce(

      (acc, s) =>
        acc + s.questions.length,

      0

    );

  const progress =
    answered / totalQuestions * 100;

  const answeredCount = paperState.sections.reduce(
    (count, section) =>
        count +
        section.questions.filter(q => isAnswered(q)).length,
    0
);

  // ---------------- AUTO SAVE ----------------

  useEffect(() => {

    saveProgress(

      paper.id,

      {

        sectionIndex,

        questionIndex,

        timeLeft,

        bookmarks,

      }

    );

  }, [

    sectionIndex,

    questionIndex,

    bookmarks,

    timeLeft,

    paper.id,

  ]);

  // ---------------- NAVIGATION ----------------

  function goNext() {

    playSound(navRef);

    if (
      questionIndex <
      currentSection.questions.length - 1
    ) {

      setQuestionIndex((q) => q + 1);

      return;

    }

    if (
      sectionIndex <
      paperState.sections.length - 1
    ) {

      setSectionIndex((s) => s + 1);

      setQuestionIndex(0);

      return;

    }

    navigate("/review");

  }

  function goBack() {

    playSound(navRef);

    if (questionIndex > 0) {

      setQuestionIndex((q) => q - 1);

      return;

    }

    if (sectionIndex > 0) {

      const previous =
        paperState.sections[
          sectionIndex - 1
        ];

      setSectionIndex((s) => s - 1);

      setQuestionIndex(
        previous.questions.length - 1
      );

    }

  }

  function saveAndExit() {

    playSound(exitRef);

    saveProgress(

      paper.id,

      {

        sectionIndex,

        questionIndex,

        timeLeft,

        bookmarks,

      }

    );

    setTimeout(() => {

    navigate("/papers");

    }, 120);
  }

  const timeColour =
    timeLeft === 0
      ? "#ff5959"
      : "white";
return (
  <div className="paper-view">

    {/* SIDEBAR */}

    <aside className="question-sidebar glass">

      <h2 className="paper-title">
        {paperState.title}
      </h2>

      {paperState.sections.map((section, sIdx) => (

        <div
          key={section.id}
          className="section-block"
        >

          <div className="section-label">
            {section.title}
          </div>

          <div className="question-timeline">

            {section.questions.map((q, qIdx) => {

              const active =
                sIdx === sectionIndex &&
                qIdx === questionIndex;

              const done =
                isAnswered(q);

              const bookmarked =
                bookmarks.includes(
                  `${sIdx}-${qIdx}`
                );

              return (

                <button

                  key={q.id}

                  className={
                    `q-dot ${
                      active
                        ? "active"
                        : done
                        ? "done"
                        : ""
                    } ${
                      bookmarked
                        ? "bookmarked"
                        : ""
                    }`
                  }

                  onClick={() => {

                    playSound(navRef)

                    setSectionIndex(sIdx);

                    setQuestionIndex(qIdx);

                  }}

                >

                  {q.id}

                </button>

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
              QUESTION {currentQuestion.id}
              {" — "}
              {currentSection.title.toUpperCase()}
          </div>

          <div className="paper-progress">

              <div className="progress-bar">
                  <div
                      className="progress-fill"
                      style={{
                          width: `${progress}%`
                      }}
                 />
              </div>

            <span className="progress-text">
            {answeredCount}/{totalQuestions}
            </span>

          </div>

      <div className="paper-brand">

          <div
              className="timer"
              style={{ color: timeColour }}
          >
              {Math.floor(timeLeft / 60)}:
              {(timeLeft % 60)
                  .toString()
                  .padStart(2, "0")}
          </div>

          <div className="opri-slot">
              <img src={logo} alt="OPRI" />
          </div>

      </div>

    </div>

      {/* QUESTION */}

      <div
        key={currentKey}
        className="question-fade"
      >

        <div className="glass problem-card question-card">

          <div className="question-header">

            <h1 className="question-title">

              {currentQuestion.title}

            </h1>

            <button
              className={`bookmark-btn ${

                bookmarks.includes(questionKey) ? "active" : ""

              }`}

              onClick={toggleBookmark}

              aria-label="Bookmark question"

            >

              <Bookmark

                size={18}

                fill={bookmarks.includes(questionKey) ? "currentColor" : "none"}
              
              />
            
            </button>

          </div>

          <QuestionRenderer

            question={currentQuestion}

            setAnswer={setAnswer}

          />

        </div>

      </div>

      {/* CONTROLS */}

      <div className="paper-controls">

        <button

          className="control-btn"

          onClick={goBack}

        >

          ← Назад

        </button>

        <button

          className="control-btn secondary"

          onClick={() =>
            setPaused(!paused)
          }

        >

          {paused
            ? "Resume"
            : "Пауза"}

        </button>

        <button

          className="control-btn secondary"

          onClick={saveAndExit}

        >

          Сохранить & выйти

        </button>

        <button

          className="control-btn primary"

          onClick={goNext}

        >

          {sectionIndex ===
            paperState.sections.length - 1 &&
           questionIndex ===
            currentSection.questions.length - 1

            ? "Закончить"

            : "Дальше →"}

        </button>

      </div>

    </main>

    {paused && (

      <div className="pause-overlay">

        <div className="pause-card glass">

          <h1>

            Тестирование приостановлено.

          </h1>

          <p>

            Таймер заморожен.

          </p>

          <button

            className="control-btn primary"

            onClick={() =>
              setPaused(false)
            }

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
);}