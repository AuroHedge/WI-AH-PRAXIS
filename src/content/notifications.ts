import type { NotifyType } from "../lib/notify";

/**
 * Every toast the app can raise, in one place.
 *
 * Editing copy means editing this file only — no call site carries its own
 * string. Entries that interpolate runtime values are functions; entries that
 * do not are plain objects, so the whole catalogue is readable at a glance.
 *
 * `type` drives the icon and the accent colour:
 *   success — green tick     warning — amber triangle
 *   danger  — red cross      info    — neutral dot
 *
 * `duration` is milliseconds on screen. Omit it to use the 6.5 s default.
 *
 * Per-notification durations override the default when a card genuinely needs
 * more or less reading time; they were raised with the default so the whole
 * system got longer, rather than only the cards that never set one.
 */

export type NotificationCopy = {
  title: string;
  description?: string;
  type: NotifyType;
  duration?: number;
};

/* ------------------------------------------------------------ exam timer */

export const TIMER_NOTIFICATIONS = {
  /** Fires once, at ten minutes left, if «Напоминание за 10 минут» is on. */
  tenMinutesLeft: {
    title: "Остаётся 10 минут. Тестирование не закроется.",
    type: "warning",
    duration: 7500,
  },

  /** Fires once, when the mock's clock reaches zero. The run is checked. */
  timeUp: {
    title: "Время вышло",
    description: "Вариант проверен, ключи открыты.",
    type: "danger",
    duration: 8500,
  },
} as const satisfies Record<string, NotificationCopy>;

/* ------------------------------------------------------------- focus mode */

export const FOCUS_NOTIFICATIONS = {
  /** Plain timer: the single session ran out. */
  sessionFinished: (minutes: number): NotificationCopy => ({
    title: `Сессия на ${minutes} минут закрыта`,
    description: "Сессия записана в историю.",
    type: "success",
  }),

  /** Pomodoro: a work round ran out and a break is starting. The description
   *  states only the fact — how long the break is — and gives no advice. */
  workFinished: (minutes: number, longBreak: boolean): NotificationCopy => ({
    title: `Работа на ${minutes} минут закрыта`,
    description: longBreak ? "Перерыв 15 мин." : "Перерыв 5 мин.",
    type: "success",
  }),

  /** Pomodoro: a break ran out; the work clock is waiting to be started. */
  breakFinished: {
    title: "Перерыв закончился",
    description: "Рабочий таймер ждёт запуска.",
    type: "info",
  },
} as const;

/* --------------------------------------------------------------- account */

export const ACCOUNT_NOTIFICATIONS = {
  passwordChanged: {
    title: "Пароль изменён",
    description: "Остальные устройства вышли из аккаунта.",
    type: "success",
  },
} as const satisfies Record<string, NotificationCopy>;

/* --------------------------------------------------------------------- XP */

export const XP_NOTIFICATIONS = {
  /**
   * Every award is announced, because XP no longer trickles in per answer: it
   * is paid once, when a run is checked. `key` keeps a run's award to a single
   * card even if two awards land in the same tick.
   */
  awarded: (gained: number, total: number, title: string): NotificationCopy => ({
    title: `+${gained} XP · Praxis EduXP`,
    description: `Всего ${total} XP · ${title}`,
    type: "success",
    duration: 4200,
  }),

  /** A finished run that added no new XP (a repeat of an already-paid run). */
  unchanged: (total: number, title: string): NotificationCopy => ({
    title: "XP не изменился",
    description: `Всего ${total} XP · ${title}`,
    type: "info",
    duration: 4000,
  }),
} as const;

