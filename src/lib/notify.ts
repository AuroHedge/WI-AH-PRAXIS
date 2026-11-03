/**
 * Toast helper.
 *
 * The notification centre listens for a `notify` CustomEvent. Everything used
 * to build that event inline; this keeps the shape in one place.
 */

export type NotifyType = "success" | "warning" | "danger" | "info";

export function notify(detail: {
  title: string;
  description?: string;
  type?: NotifyType;
  duration?: number;
}) {
  window.dispatchEvent(new CustomEvent("notify", { detail }));
}
