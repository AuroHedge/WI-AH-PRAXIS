import { useEffect, useRef } from "react";

/**
 * Paper keyboard shortcuts.
 *
 * An exam paper is a deceptively easy place to add shortcuts and get them
 * wrong. Three kinds of keypress must be left completely alone:
 *
 *   1. **Anything typed into a field.** A student writing "3" in a short answer
 *      must not also select option C, and arrow keys must still move the caret.
 *   2. **Anything with a modifier.** Ctrl+C has to stay copy (the copy guard
 *      decides what happens there, not this hook), Cmd+Tab belongs to the OS.
 *   3. **Anything while a checked run is on screen.** That view is read-only —
 *      its controls are `inert` — so letting keys move through a paper whose
 *      answers can no longer change would mislead.
 *
 * Digits vs arrows:
 *
 *   - `←` / `→` always move one *task* back or forward.
 *   - `1`–`9` answer the **active item** — the row most recently touched with
 *     the pointer, or the first unanswered one when nothing has been touched.
 *     Almost every multiple-choice page in this product is a grouped task (one
 *     audio track, five stems), so "the current question" is not a well-defined
 *     thing on its own; a cursor is what makes the digits usable there.
 */

/** Fields and widgets that own their own key handling. */
function ownsKeys(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  if (target.isContentEditable) return true;

  const tag = target.tagName;

  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;

  // Role-based widgets (the PDF reader is a dialog, sliders are inputs in
  // disguise) also keep their keys.
  const role = target.getAttribute("role");

  return role === "slider" || role === "textbox" || role === "dialog";
}

export type PaperShortcuts = {
  /** `1`–`9`: answer the active item. Return `true` if handled. */
  onOption: (index: number) => boolean;
  /** `←` / `→`: move one step back or forward. */
  onPrevious: () => void;
  onNext: () => void;
  /** Whether the paper is read-only (a checked run is on screen, or paused). */
  disabled: boolean;
};

/**
 * Keys are matched on `event.key`, not `event.code`: the digit row, the numpad
 * and a non-QWERTY layout all produce the character the student meant, while
 * `code` is the physical key and would move under an AZERTY keyboard.
 */
export function usePaperShortcuts({
  onOption,
  onPrevious,
  onNext,
  disabled,
}: PaperShortcuts) {
  /**
   * The callbacks are read through a ref so the document listener can be bound
   * exactly once. Nav handlers are plain functions in the paper's body, so a new
   * identity every render is unavoidable — and rebinding a document listener on
   * every keystroke that redraws an answer is exactly the kind of churn that
   * shows up later as a drag on a long timed paper.
   */
  const latest = useRef({ onOption, onPrevious, onNext, disabled });

  // Written in an effect, not during render: React 19's lint rules forbid
  // mutating a ref while rendering, and the values only need to be current by
  // the time a key event can actually fire.
  useEffect(() => {
    latest.current = { onOption, onPrevious, onNext, disabled };
  });

  useEffect(() => {
    function handler(event: KeyboardEvent) {
      const current = latest.current;

      if (current.disabled) return;

      // Modifier chords belong to the browser, the OS, or the copy guard.
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      if (ownsKeys(event.target)) return;

      // A digit answers the active item.
      if (/^[1-9]$/.test(event.key)) {
        if (current.onOption(Number(event.key) - 1)) event.preventDefault();
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        current.onPrevious();
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        current.onNext();
      }
    }

    // Listen on the document rather than a container: the paper has several
    // focusable regions (navigator, controls, answer rows) and the shortcut
    // should not depend on which of them happens to hold focus.
    document.addEventListener("keydown", handler);

    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, []);
}
