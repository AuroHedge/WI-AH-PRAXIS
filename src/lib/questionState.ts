import type { Question } from "../types/paper";
import { highlightList } from "./userAnswer";

export function isAnswered(q: Question) {
  const a = q.userAnswer;

  switch (q.type) {
    case "mcq":
      return a !== null && a !== undefined;

    case "multi":
      return Array.isArray(a) && a.length > 0;

    case "truefalse":
      return a === true || a === false;

    case "short":
      return typeof a === "string" && a.trim().length > 0;

    case "long":
      return typeof a === "string" && a.trim().length > 5;

    case "error-highlight":
      return (highlightList(a)?.length ?? 0) > 0;

    default:
      return false;
  }
}