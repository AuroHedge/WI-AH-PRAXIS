import { useSyncExternalStore } from "react";

/**
 * Theme store.
 *
 * The resolved value lives on `<html data-theme>` so plain CSS can key off it,
 * and the *choice* is mirrored to localStorage so the inline bootstrap script
 * in `index.html` can paint the right theme before React mounts.
 *
 * There are two distinct concepts here and conflating them is what causes the
 * classic dark-mode bug:
 *
 *   - the **choice** — what the student picked: `system`, `light` or `dark`;
 *   - the **theme** — what is actually painted right now. With `system` the two
 *     differ, and they can differ *again* the moment the OS flips.
 *
 * Only the choice is persisted. A student who picks `system` expects the app to
 * follow their machine later, so storing the resolved value would freeze it.
 *
 * The default choice is **light**, not `system`: this is a study tool used in
 * classrooms and on projectors, where a dark page is the odd one out. `system`
 * is still offered in Settings. `public/theme-boot.js` defaults to light too and
 * must keep agreeing with this file, or first paint and first render disagree.
 */

const KEY = "praxis-theme";
const THEME_COLOR = { dark: "#111114", light: "#f5f4f7" } as const;

export type Theme = keyof typeof THEME_COLOR;
export type ThemeChoice = Theme | "system";

const listeners = new Set<() => void>();

/** Same query the pre-paint script uses, so the two cannot disagree. */
const QUERY = "(prefers-color-scheme: light)";

function media(): MediaQueryList | null {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(QUERY)
    : null;
}

function systemTheme(): Theme {
  return media()?.matches ? "light" : "dark";
}

function readChoice(): ThemeChoice {
  try {
    const raw = localStorage.getItem(KEY);

    // Anything else — including the pre-"system" builds, which only ever wrote
    // "light" or "dark" — is honoured as an explicit choice. Nothing stored
    // means a new visitor, who gets the product default: light.
    if (raw === "light" || raw === "dark" || raw === "system") return raw;

    return "light";
  } catch {
    return "light";
  }
}

let choice: ThemeChoice = readChoice();
let theme: Theme = choice === "system" ? systemTheme() : choice;

function apply() {
  const root = document.documentElement;

  root.dataset.theme = theme;

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLOR[theme]);
}

apply();

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function setTheme(next: ThemeChoice) {
  if (next === choice) return;

  choice = next;
  theme = next === "system" ? systemTheme() : next;

  apply();

  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Private mode: the choice still applies for this page view.
  }

  emit();
}

/**
 * React to the OS flipping while the choice is `system`.
 *
 * Bound once at module level rather than from the hook: the store is the single
 * owner of the resolved theme, and several components read it. A per-component
 * listener would repaint on every mount and leak one per unmount.
 */
media()?.addEventListener("change", () => {
  if (choice !== "system") return;

  const next = systemTheme();

  if (next === theme) return;

  theme = next;
  apply();
  emit();
});

export function useTheme() {
  useSyncExternalStore(subscribe, () => theme, () => theme);
  useSyncExternalStore(subscribe, () => choice, () => choice);

  return {
    /** What is painted right now — `"light"` or `"dark"`. */
    theme,
    /** What the student picked — `"system"`, `"light"` or `"dark"`. */
    choice,
    setTheme,
    toggle() {
      // Flipping always makes the choice explicit: "follow the OS, but
      // inverted" is not a state anyone asked for, and it would flip back the
      // next time the OS changes.
      setTheme(theme === "dark" ? "light" : "dark");
    },
  };
}
