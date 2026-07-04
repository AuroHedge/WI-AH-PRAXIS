

import { papers } from "../content";

import PaperCard from "../components/PaperCard/PaperCard";

import "./Papers.css";

export default function Papers() {
  return (
    <div className="papers-page">

      <header className="page-header">

        <div>

          <h1>Задания</h1>

          <p>
            Практикуйся на онлайн-тренажёрах и заданиях прошлых лет, отслеживай прогресс.
          </p>

        </div>

      </header>

      <div className="papers-grid">

        {papers.map((paper) => (

          <PaperCard
            key={paper.id}
            paper={paper}
          />

        ))}

      </div>

    </div>
  );
}