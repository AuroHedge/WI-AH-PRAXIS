import { useSyncExternalStore } from "react";

/**
 * Interface preferences.
 *
 * Same shape as the theme store: the value lives in localStorage, `data-*`
 * attributes on `<html>` let plain CSS key off it, and React subscribes so a
 * toggle repaints immediately.
 *
 * These are device preferences, not account settings — they deliberately do
 * not travel with the account.
 */

const KEY = {
  reading: "praxis-reading",
  uiSound: "praxis-ui-sound",
  timerSound: "praxis-timer-sound",
  warn: "praxis-warn-10",
} as const;

export type ReadingSize = "normal" | "large";

export type Prefs = {
  /** Text size for passages and prompts. */
  readingSize: ReadingSize;

  /** Clicks, answer selection, bookmarks, notifications. */
  uiSounds: boolean;

  /** Focus-timer and session cues. */
  timerSounds: boolean;

  /** Warn ten minutes before a timed mock runs out. */
  warnBeforeEnd: boolean;
};

const DEFAULTS: Prefs = {
  readingSize: "normal",
  uiSounds: true,
  timerSounds: true,
  warnBeforeEnd: true,
};

function read(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode: the preference lasts for this page view.
  }
}

function readPrefs(): Prefs {
  return {
    readingSize: read(KEY.reading, DEFAULTS.readingSize) === "large" ? "large" : "normal",
    // Older builds stored "on" / "off"; anything but "off" means enabled.
    uiSounds: read(KEY.uiSound, "on") !== "off",
    timerSounds: read(KEY.timerSound, "on") !== "off",
    warnBeforeEnd: read(KEY.warn, "on") !== "off",
  };
}

let prefs: Prefs = readPrefs();

function apply() {
  document.documentElement.dataset.reading = prefs.readingSize;
}

apply();

const listeners = new Set<() => void>();

export function getPrefs() {
  return prefs;
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  if (prefs[key] === value) return;

  prefs = { ...prefs, [key]: value };

  if (key === "readingSize") write(KEY.reading, value as string);
  if (key === "uiSounds") write(KEY.uiSound, value ? "on" : "off");
  if (key === "timerSounds") write(KEY.timerSound, value ? "on" : "off");
  if (key === "warnBeforeEnd") write(KEY.warn, value ? "on" : "off");

  apply();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return prefs;
}

export function usePrefs() {
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return prefs;
}
