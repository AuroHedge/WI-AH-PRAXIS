export type PaperProgress = {
  sectionIndex: number;
  questionIndex: number;
};

export function loadProgress(paperId: string): PaperProgress | null {
  const raw = localStorage.getItem(`paper-${paperId}`);
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveProgress(
  paperId: string,
  data: PaperProgress
) {
  localStorage.setItem(
    `paper-${paperId}`,
    JSON.stringify(data)
  );
}