import type { RefObject } from "react";

import { getPrefs } from "./prefs";

/**
 * Play a short interface cue through an `<audio>` element.
 *
 * Every call site used to reimplement the same three lines; keeping it in one
 * place means the "interface sounds" preference has a single check to make, and
 * a blocked `play()` cannot throw into a click handler.
 */
export function playCue(ref: RefObject<HTMLAudioElement | null>) {
  if (!getPrefs().uiSounds) return;

  const audio = ref.current;
  if (!audio) return;

  audio.currentTime = 0;
  void audio.play().catch(() => {
    // Autoplay policy or a missing file: silence is the right failure mode.
  });
}
