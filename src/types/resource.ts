/**
 * Resource library types.
 *
 * The list is content, not user data: it is written by whoever maintains the
 * course and shipped with the build. There is no editor in the app, no API
 * call and no per-account copy — every student sees the same set.
 *
 * To add a link, edit `src/content/resources.ts`.
 */

export type Resource = {
  title: string;

  /** Absolute URL. Must start with http:// or https://. */
  url: string;
};

export type ResourceGroup = {
  id: string;

  title: string;

  items: Resource[];
};
