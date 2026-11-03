import type { Paper, PaperSection } from "../types/paper";
import type { PaperProgress } from "./storage";
import { isAnswered } from "./questionState";
import { loadProgress } from "./storage";

export type SectionStat = {
  id: string;
  /** "Listening (15 min)" → "Listening" */
  title: string;
  /** Duration taken out of the title, in minutes (0 when absent). */
  minutes: number;
  total: number;
  answered: number;
};

export type PaperStat = {
  total: number;
  answered: number;
  progress: number;
  minutes: number;
  sections: SectionStat[];
};

/** Sections carry their duration in the title, e.g. "Reading (45 min)". */
function minutesOf(section: PaperSection) {
  if (typeof section.duration === "number") return section.duration;

  const match = /\((\d+)\s*min\)/i.exec(section.title);

  return match ? Number(match[1]) : 0;
}

function titleOf(section: PaperSection) {
  return section.title.replace(/\s*\(.*?\)\s*$/, "").trim();
}

/**
 * Per-section counts either from the live paper state (when it carries
 * `userAnswer`s) or from the last saved snapshot — answers themselves are not
 * persisted, only these counters.
 */
export function getPaperStats(
  paper: Paper,
  saved?: PaperProgress | null
): PaperStat {
  const sections: SectionStat[] = paper.sections.map((section, index) => {
    const questions = section.questions.filter(
      (question) => question.type !== "none"
    );

    const live = questions.filter((question) => isAnswered(question)).length;

    const snapshot = saved?.sectionAnswered?.[index];
    const answered =
      typeof snapshot === "number"
        ? Math.min(snapshot, questions.length)
        : live;

    return {
      id: section.id,
      title: titleOf(section),
      minutes: minutesOf(section),
      total: questions.length,
      answered,
    };
  });

  const total = sections.reduce((sum, section) => sum + section.total, 0);
  const answered = sections.reduce((sum, section) => sum + section.answered, 0);

  return {
    total,
    answered,
    progress: total === 0 ? 0 : Math.round((answered / total) * 100),
    minutes: sections.reduce((sum, section) => sum + section.minutes, 0),
    sections,
  };
}

/** Counts for a single-section practice run (no timer, no other sections). */
export function getPracticeStats(
  paper: Paper,
  section: PaperSection
): SectionStat & { progress: number } {
  const saved = loadProgress(`practice-${paper.id}-${section.id}`);
  const questions = section.questions.filter(
    (question) => question.type !== "none"
  );

  const snapshot = saved?.sectionAnswered?.[0];
  const answered =
    typeof snapshot === "number"
      ? Math.min(snapshot, questions.length)
      : questions.filter((question) => isAnswered(question)).length;

  return {
    id: section.id,
    title: titleOf(section),
    minutes: minutesOf(section),
    total: questions.length,
    answered,
    progress:
      questions.length === 0
        ? 0
        : Math.round((answered / questions.length) * 100),
  };
}

/**
 * Merged view of both modes: the timed mock and every untimed section slot.
 * A section counts as answered up to the furthest the user has got in either
 * mode, so the dashboard reflects practice runs too.
 */
export function getCombinedStats(paper: Paper): PaperStat {
  const mock = getPaperStats(paper, loadProgress(paper.id));

  const sections = mock.sections.map((section) => {
    const source = paper.sections.find((entry) => entry.id === section.id);

    if (!source) return section;

    const practice = getPracticeStats(paper, source);

    return {
      ...section,
      answered: Math.max(section.answered, practice.answered),
    };
  });

  const answered = sections.reduce((sum, section) => sum + section.answered, 0);

  return {
    ...mock,
    sections,
    answered,
    progress: mock.total === 0 ? 0 : Math.round((answered / mock.total) * 100),
  };
}
