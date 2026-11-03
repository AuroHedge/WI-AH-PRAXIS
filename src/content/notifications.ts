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
 * `duration` is milliseconds on screen. Omit it to use the 5 s default.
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
    duration: 6000,
  },

  /** Fires once, when the mock's clock reaches zero. */
  timeUp: {
    title: "Время вышло",
    description: "Вы можете продолжить работу.",
    type: "danger",
    duration: 7000,
  },
} as const satisfies Record<string, NotificationCopy>;

/* ------------------------------------------------------------- focus mode */

export const FOCUS_NOTIFICATIONS = {
  /** Plain timer: the single session ran out. */
  sessionFinished: (minutes: number): NotificationCopy => ({
    title: `Сессия на ${minutes} минут закрыта`,
    description: "Можно сделать короткий перерыв.",
    type: "success",
  }),

  /** Pomodoro: a work round ran out and a break is starting. The description
   *  leads with how long the break lasts, so the reader knows the deal before
   *  the instruction. */
  workFinished: (minutes: number, longBreak: boolean): NotificationCopy => ({
    title: `Работа на ${minutes} минут закрыта`,
    description: longBreak
      ? "15 мин до следующего · Встаньте и разомнитесь."
      : "5 мин до следующего · Встаньте и разомнитесь.",
    type: "success",
  }),

  /** Pomodoro: a break ran out; the work clock is waiting to be started. */
  breakFinished: {
    title: "Перерыв закончился",
    description: "Возвращаемся к работе. Можно продолжать.",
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
