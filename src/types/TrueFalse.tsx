import { Check, X } from "@phosphor-icons/react";

import type { TrueFalseQuestion } from "../types/paper.ts";

type Props = {
  question: TrueFalseQuestion;
  setAnswer: (value: boolean) => void;
};

export default function TrueFalse({ question, setAnswer }: Props) {
  return (
    <div className="tf-block" role="radiogroup" aria-label="True or false">
      <button
        type="button"
        role="radio"
        aria-checked={question.userAnswer === true}
        className={`tf-btn tf-btn--true${
          question.userAnswer === true ? " is-selected" : ""
        }`}
        onClick={() => setAnswer(true)}
      >
        <Check size={16} aria-hidden="true" />
        TRUE
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={question.userAnswer === false}
        className={`tf-btn tf-btn--false${
          question.userAnswer === false ? " is-selected" : ""
        }`}
        onClick={() => setAnswer(false)}
      >
        <X size={16} aria-hidden="true" />
        FALSE
      </button>
    </div>
  );
}
