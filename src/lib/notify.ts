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
}) {
  if (!detail.force && isQuiet()) return;

  window.dispatchEvent(
    new CustomEvent("notify", {
      detail: {
        title: detail.title,
        description: detail.description,
        type: detail.type,
        duration: detail.duration,
      },
    })
  );
}
