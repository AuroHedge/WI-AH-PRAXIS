import { Volume2 } from "lucide-react";

import type { ReactNode } from "react";

import { parsePrompt } from "../../lib/questionPrompt";

type Props = {
  text?: string;
  /** Remove a trailing A)–K) block (the options are rendered as buttons). */
  stripOptions?: boolean;
  /** Remove every A)–K) bank (the bank renders as selectable cards). */
  stripBank?: boolean;
  /** Remove a specific line, e.g. the sentence handled by another widget. */
  omitText?: string;
  /** Remove "Enter the capital letter…" instructions (widget conveys it). */
  stripLetterPrompt?: boolean;
  className?: string;
};

/** Content uses *word* for emphasis — render it instead of showing asterisks. */
function renderInline(text: string): ReactNode {
  const parts = text.split(/(\*[^*]+\*)/g);

  return parts.map((part, index) =>
    part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
      <em key={index}>{part.slice(1, -1)}</em>
    ) : (
      part
    )
  );
}

export default function QuestionPrompt({
  text,
  stripOptions,
  stripBank,
  omitText,
  stripLetterPrompt,
  className,
}: Props) {
  const blocks = parsePrompt(text, {
    stripOptions,
    stripBank,
    omitText,
    stripLetterPrompt,
  });

  if (blocks.length === 0) {
    return null;
  }

  return (
    <div className={`question-prompt${className ? ` ${className}` : ""}`}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "instruction":
            return (
              <p className="qp-instruction" key={index}>
                {renderInline(block.text)}
              </p>
            );

          case "heading":
            return block.sub ? (
              <h3 className="qp-subheading" key={index}>
                {renderInline(block.text)}
              </h3>
            ) : (
              <h2 className="qp-heading" key={index}>
                {renderInline(block.text)}
              </h2>
            );

          case "audio":
            return (
              <div className="qp-audio" role="note" key={index}>
                <Volume2 size={16} aria-hidden="true" />
                <div>
                  <strong>Аудиозапись</strong>
                  <span>Файл к этому заданию пока не добавлен.</span>
                </div>
              </div>
            );

          case "note":
            return (
              <p className="qp-note" key={index}>
                {renderInline(block.text)}
              </p>
            );

          case "list":
            return (
              <ul className="qp-list" key={index}>
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInline(item)}</li>
                ))}
              </ul>
            );

          case "bank":
            return (
              <div className="qp-bank" key={index}>
                {block.items.map((item) => (
                  <div className="qp-bank-item" key={item.letter}>
                    <span className="qp-bank-letter">{item.letter}</span>
                    <span>{renderInline(item.text)}</span>
                  </div>
                ))}
              </div>
            );

          case "rule":
            return <hr className="qp-rule" key={index} />;

          case "item":
            return (
              <p className="qp-item" key={index}>
                {renderInline(block.text)}
              </p>
            );

          default:
            return (
              <p className="qp-paragraph" key={index}>
                {renderInline(block.text)}
              </p>
            );
        }
      })}
    </div>
  );
}
