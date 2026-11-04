import { isQuiet } from "./quiet";

/**
 * Toast helper.
 *
 * The notification centre listens for a `notify` CustomEvent. Everything used
 * to build that event inline; this keeps the shape in one place.
 *
 * While a timed paper is open (`lib/quiet.ts`) background chatter is dropped:
 * the exam owns the screen, and a Pomodoro break ending is not news the student
 * needs mid-mock. Paper-level messages opt back in with `force`, because those
 * are the ones the exam itself raises.
 */

export type NotifyType = "success" | "warning" | "danger" | "info";

export function notify(detail: {
  title: string;
  description?: string;
  type?: NotifyType;
  duration?: number;
  /** Deliver even in quiet mode. Only the paper's own messages set this. */
  force?: boolean;
  /** Burst of confetti over the card — reserved for an XP award. */
  confetti?: boolean;
  /**
   * Stable key. Re-notifying the same key replaces the card already on screen
   * instead of stacking a second one; a run of awards should read as one
   * rising number, not as a pile of toasts.
   */
  key?: string;
}) {
  if (!detail.force && isQuiet()) return;

  window.dispatchEvent(
    new CustomEvent("notify", {
      detail: {
        title: detail.title,
        description: detail.description,
        type: detail.type,
        duration: detail.duration,
        confetti: detail.confetti,
        key: detail.key,
      },
    })
  );
}
