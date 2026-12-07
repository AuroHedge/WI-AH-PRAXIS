/**
 * Outbound links that belong to the product, not to the resource library.
 *
 * One place, because the login screen, the sidebar rail and the resource list
 * all point at the same channel and a typo in one of them is a dead link the
 * course author cannot see. Anything a student reads *for study* lives in
 * `resources.ts` instead; this file is for links that go somewhere that is not
 * a learning material.
 */

/** The OPRI Telegram channel — release notes and beta announcements. */
export const OPRI_CHANNEL = "https://t.me/opri_start";

/** How the channel is named in the interface. Never the `opri_start` slug. */
export const OPRI_CHANNEL_LABEL = "Telegram-канал OPRI";
