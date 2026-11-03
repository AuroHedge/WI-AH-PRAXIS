import { useSyncExternalStore } from "react";

/**
 * Theme store.
 *
 * The value lives on `<html data-theme>` so plain CSS can key off it, and it is
 * mirrored to localStorage so the inline bootstrap script in index.html can
 * paint the right theme before React mounts.
 */

const KEY = "praxis-theme";
const THEME_COLOR = { dark: "#111114", light: "#f5f4f7" } as const;

export type Theme = keyof typeof THEME_COLOR;

const listeners = new Set<() => void>();

function read(): Theme {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

let theme: Theme = read();

function apply(next: Theme) {
  const root = document.documentElement;

  root.dataset.theme = next;

  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_COLOR[next]);
}

apply(theme);

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return theme;
}

export function setTheme(next: Theme) {
  if (next === theme) return;

  theme = next;
  apply(theme);

  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private mode: the theme still applies for this page view.
  }

  listeners.forEach((listener) => listener());
}

export function useTheme() {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return {
    theme,
    setTheme,
    toggle() {
      setTheme(theme === "dark" ? "light" : "dark");
    },
  };
}
