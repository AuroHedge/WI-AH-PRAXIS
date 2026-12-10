import { useRef } from "react";

import { useNavigate } from "react-router-dom";

import enterSound from "../../assets/sfx/jump in.mp3";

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
import { ArrowRight, Clock, Download } from "@phosphor-icons/react";
import type { Paper } from "../../types/paper";
import { getCombinedStats, loadPaperProgress } from "../../lib/paperStats";
import { playCue } from "../../lib/uiSound";
import { paperFileUrl, paperFileName } from "../../lib/api";

type Props = {
  paper: Paper;
};

export default function PaperCard({ paper }: Props) {

  const enterRef = useRef<HTMLAudioElement | null>(null);

  const navigate = useNavigate();

  const handleResumeClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    playCue(enterRef);
    setTimeout(() => {
      navigate(`/paper/${paper.id}`);
    }, 120);
  };
  
  // Answers are not persisted, so the card reads the counters written on the
  // last save; once the paper is open the live state takes over.
  const saved = loadPaperProgress(paper);
  const stats = getCombinedStats(paper);

  const {
    total: totalQuestions,
    answered: solvedQuestions,
    progress,
  } = stats;

  return (
    <div className="paper-card">

      <div className="paper-header">
        <div>
          <h2>{paper.title}</h2>
          <p>
            {paper.level} • {paper.year}
          </p>
        </div>

        <div className="paper-duration">
          <Clock size={16} />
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

        <div className="paper-actions">
          {paper.taskPdf && (
            <a
              className="paper-pdf-button"
              href={paperFileUrl(paper.id)}
              download={paperFileName(paper)}
              title="Скачать задания (PDF)"
              aria-label="Скачать задания в формате PDF"
            >
              <Download size={15} aria-hidden="true" />
              PDF
            </a>
          )}

          <Link
            onClick={handleResumeClick}
            to={`/paper/${paper.id}`}
            className="resume-button"
          >
            {saved ? "Продолжить" : "Начать"}
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <audio ref={enterRef} src={enterSound} preload="auto" />

    </div>
  );
}
