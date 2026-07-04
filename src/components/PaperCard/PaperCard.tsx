import { useRef } from "react";

import { useNavigate } from "react-router-dom";

import enterSound from "../../assets/sfx/jump in.ogg";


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

import "./PaperCard.css";
import { Link } from "react-router-dom"; 
import { ArrowRight, Clock3 } from "lucide-react";
import type { Paper, Question } from "../../types/paper"; // Imported Question type if needed

type Props = {
  paper: Paper;
  // 1. Add userAnswers to props to derive completion status
  userAnswers?: Record<string, any>; 
};

export default function PaperCard({ paper, userAnswers = {} }: Props) {

  const enterRef = useRef<HTMLAudioElement | null>(null);

  const playSound = (ref: React.RefObject<HTMLAudioElement | null>) => {
    const audio = ref.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play();
  };

  const navigate = useNavigate();

  const handleResumeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    playSound(enterRef);
    setTimeout(() => {
      navigate('/paper/${paper.id}');
    }, 120);
  };
  
  // 2. Helper function to check if a question is answered
  const isAnswered = (question: Question) => {

    const answer = userAnswers[question.id];

    // Returns true if an answer exists and isn't empty/null
    return answer !== undefined && answer !== null && answer !== "";

  };

  const totalQuestions = paper.sections.reduce(

    (sum, section) => sum + section.questions.length,
    0
  );

  // 3. Derived calculation based on the new architecture rule
  const solvedQuestions = paper.sections.reduce(

    (sum, section) =>

      sum + section.questions.filter((q) => isAnswered(q)).length,
    0
  );

  const progress =

    totalQuestions === 0
      ? 0
      : Math.round((solvedQuestions / totalQuestions) * 100);

  return (
    <div className="paper-card glass">

      <div className="paper-header">
        <div>
          <h2>{paper.title}</h2>
          <p>
            {paper.level} • {paper.year}
          </p>
        </div>

        <div className="paper-duration">
          <Clock3 size={16} />
          {paper.duration} мин
        </div>
      </div>

      <div className="paper-progress">
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
        <span>{progress}%</span>
      </div>

      <div className="paper-footer">
        <span>
          {solvedQuestions} / {totalQuestions} решено
        </span>

        <Link
          onClick={handleResumeClick}
          to={`/paper/${paper.id}`}
          className="resume-button"
        >
          Продолжить
          <ArrowRight size={16} />
        </Link>
      </div>

      <audio ref={enterRef} src={enterSound} preload="auto" />

    </div>
  );
}
