import type { Paper } from "../../types/paper";

import { useAttempts } from "../../lib/attemptStore";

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
 */
export default function PaperHistory({ paper }: Props) {
  const { mock, all } = useAttempts(paper.id);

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
    }));

  return (
    <section className="paper-history">
      <div className="paper-history-block">
        <div className="paper-history-head">
          <h3>Весь тест</h3>
          <span className="paper-history-count">
            {mock.length === 0
              ? "ещё не проходили"
              : `${mock.length} ${plural(mock.length, "попытка", "попытки", "попыток")}`}
          </span>
        </div>

        <AttemptHistory
          attempts={mock}
          empty="Здесь появятся проверенные варианты на время."
        />
      </div>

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

            <AttemptHistory
              attempts={attempts}
              empty="Нет проверенных попыток."
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function plural(count: number, one: string, few: string, many: string) {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;

  return many;
}
