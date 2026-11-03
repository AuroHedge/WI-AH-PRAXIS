import { useEffect } from "react";

import { formatClock, useFocus } from "./focusStore";

/**
 * Puts the focus countdown in the browser tab title.
 *
 * This is the only place the timer surfaces outside `/focus`: there is no
 * floating dock any more, so nothing competes with the toast stack in the
 * bottom-right corner. The tab title is also what the OS taskbar shows, so the
 * clock stays visible while the student is in another window.
 */

/** Captured once at import, before any code can rewrite it. */
const BASE_TITLE = typeof document === "undefined" ? "Praxis" : document.title;

export function useFocusTitle() {
  const { running, remaining, minutes } = useFocus();

  useEffect(() => {
    const clock = formatClock(remaining);
    const untouched = remaining === minutes * 60;

    if (running) {
      document.title = `${clock} · фокус`;
    } else if (!untouched && remaining > 0) {
      document.title = `${clock} · фокус (пауза)`;
    } else {
      document.title = BASE_TITLE;
    }
  }, [running, remaining, minutes]);
}
