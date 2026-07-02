import { papers } from "../content";

import PaperCard from "../components/PaperCard/PaperCard";

import "./Papers.css";

export default function Papers() {
  return (
    <div className="papers-page">

      <header className="page-header">

        <div>

          <h1>Papers</h1>

          <p>
            Practice olympiad papers and track your progress.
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