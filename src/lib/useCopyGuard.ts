import { useEffect } from "react";

/**
 * Deterrents against lifting task text into an AI chatbot.
 *
 * This is a speed bump, not security: the text is in the DOM and in the
 * bundle, and a determined student can read it from devtools. What it stops is
 * the ordinary path — select, Ctrl+C, paste — plus drag-to-copy and the
 * right-click "Copy" menu.
 *
 * Deliberately not blocked:
 *   - typing in inputs and textareas (native copy/paste inside a field still
 *     works, which matters for editing your own answer);
 *   - anything outside the paper view;
 *   - anything a screen reader does.
 */

/** The region of the page whose text is protected. */
const PROTECTED = ".paper-view";

/** Fields where selecting and copying is legitimate (the student's own text). */
const EDITABLE = "input, textarea, [contenteditable='true']";

function covered(target: EventTarget | null): boolean {
  if (target instanceof Element) {
    if (target.closest(EDITABLE)) return false;
    return Boolean(target.closest(PROTECTED));
  }

  // A selection can exist without a useful event target (keyboard copy).
  const selection = document.getSelection();
  const anchor = selection?.anchorNode;

  if (anchor) {
    const node =
      anchor.nodeType === Node.ELEMENT_NODE
        ? (anchor as Element)
        : anchor.parentElement;

    if (node?.closest(EDITABLE)) return false;
    return Boolean(node?.closest(PROTECTED));
  }

  return false;
}

/**
 * Attach copy/cut/drag/contextmenu guards for the paper view. Call once, from
 * `PaperView`; the handlers are removed on unmount.
 */
export function useCopyGuard(enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    function guard(event: Event) {
      if (covered(event.target)) event.preventDefault();
    }

    // `copy` and `cut` also fire for keyboard shortcuts.
    document.addEventListener("copy", guard);
    document.addEventListener("cut", guard);

    // Dragging selected text out of the page is another copy route.
    document.addEventListener("dragstart", guard);

    // Right-click → "Copy" on the task body.
    document.addEventListener("contextmenu", guard);

    return () => {
      document.removeEventListener("copy", guard);
      document.removeEventListener("cut", guard);
      document.removeEventListener("dragstart", guard);
      document.removeEventListener("contextmenu", guard);
    };
  }, [enabled]);
}
