import type { Question } from "../types/paper";

export function isAnswered(q: Question) {
  const a = q.userAnswer;

  switch (q.type) {
    case "mcq":
      return a !== null && a !== undefined;

    case "truefalse":
      return a === true || a === false;

    case "short":
      return typeof a === "string" && a.trim().length > 0;

    case "long":
      return typeof a === "string" && a.trim().length > 5;

    case "table":
      return a && Object.keys(a).length > 0;

    case "error-highlight":
      return Array.isArray(a?.highlights) && a.highlights.length > 0;

    default:
      return false;
  }
}