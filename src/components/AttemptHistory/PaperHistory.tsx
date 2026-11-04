import type { Paper } from "../../types/paper";

import { useAttempts } from "../../lib/attemptStore";
import { paperStorageIds } from "../../content";
import { plural } from "../../lib/plural";

import AttemptHistory from "../AttemptHistory/AttemptHistory";

import "./PaperHistory.css";

type Props = {
  paper: Paper;
};

/**
 * History for one test.
 *
 * Two tables, never merged: the timed mock and the untimed sections answer
 * different questions. Sections are grouped so "how is my Reading" does not
 * get lost under "how is my Listening".
 *
 * Everything here is conditional. A block with nothing in it is not a table
 * with a "nothing yet" line in it — it is simply not drawn, because a page of
 * "ещё не проходили" under every paper is noise, not information. The caller
 * drops the whole section when the paper has no rows at all.
 */
export default function PaperHistory({ paper }: Props) {
  const { mock, all } = useAttempts(paperStorageIds(paper));

  const sections = paper.sections
    .filter((section) =>
      section.questions.some((question) => question.type !== "none")
    )
    .map((section) => ({
      section,
      attempts: all.filter(
        (row) =>
          row.scope === "practice" && row.sectionId === section.id
      ),
    }))
    // A section that was never drilled is left out rather than labelled empty.
    .filter(({ attempts }) => attempts.length > 0);

  // Nothing was ever checked for this paper: the caller should not render the
  // block, and this guard keeps the component honest if it ever does.
  if (mock.length === 0 && sections.length === 0) return null;

  return (
    <section className="paper-history">
      {mock.length > 0 ? (
        <div className="paper-history-block">
          <div className="paper-history-head">
            <h3>Весь тест</h3>
            <span className="paper-history-count">
              {`${mock.length} ${plural(
                mock.length,
                "попытка",
                "попытки",
                "попыток"
              )}`}
            </span>
          </div>

          <AttemptHistory attempts={mock} />
        </div>
      ) : null}

      {sections.length > 0 ? (
        <div className="paper-history-block">
          <div className="paper-history-head">
            <h3>Разделы</h3>
            <span className="paper-history-count">без таймера</span>
          </div>

          {sections.map(({ section, attempts }) => (
            <div key={section.id} className="paper-history-section">
              <span className="paper-history-section-name">
                {section.title.replace(/\s*\(.*?\)\s*$/, "")}
              </span>

              <AttemptHistory attempts={attempts} />
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
