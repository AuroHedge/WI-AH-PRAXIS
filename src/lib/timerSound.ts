/**
 * Timer cues.
 *
 * Synthesised with WebAudio instead of shipping more audio files: the three
 * events need distinct but related timbres, and tones this short are cheaper
 * to generate than to decode.
 *
 * The context is created lazily on the first cue so nothing is allocated for
 * users who never start a session, and every failure is swallowed — a browser
 * that blocks autoplay must not break the timer.
 */

import { getPrefs } from "./prefs";
import { isQuiet } from "./quiet";

let context: AudioContext | null = null;

type Note = {
  /** Hz */
  frequency: number;
  /** Seconds from the start of the cue. */
  at: number;
  /** Seconds. */
  length: number;
  gain?: number;
};

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;

  if (!context) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (!Ctor) return null;

    try {
      context = new Ctor();
    } catch {
      return null;
    }
  }

  if (context.state === "suspended") void context.resume();

  return context;
}

function play(notes: Note[]) {
  if (!getPrefs().timerSounds) return;

  // Silent while a timed paper is open — a finish cue over an exam is noise.
  if (isQuiet()) return;

  const ctx = audio();
  if (!ctx) return;

  const now = ctx.currentTime;

  for (const note of notes) {
    const start = now + note.at;
    const end = start + note.length;
    const peak = note.gain ?? 0.09;

    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    // A triangle keeps the cue soft and woody rather than a phone beep.
    osc.type = "triangle";
    osc.frequency.setValueAtTime(note.frequency, start);

    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  }
}

/** Rising pair — the session is running. */
export function playStart() {
  play([
    { frequency: 523.25, at: 0, length: 0.14 },
    { frequency: 783.99, at: 0.1, length: 0.22 },
  ]);
}

/** Falling single note — the clock is held. */
export function playPause() {
  play([{ frequency: 392, at: 0, length: 0.16, gain: 0.07 }]);
}

/** Three-step chime — the session is done. */
export function playFinish() {
  play([
    { frequency: 523.25, at: 0, length: 0.18 },
    { frequency: 659.25, at: 0.16, length: 0.18 },
    { frequency: 783.99, at: 0.32, length: 0.4, gain: 0.1 },
  ]);
}
