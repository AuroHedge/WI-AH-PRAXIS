/**
 * Single-level `/api/*` entry point.
 *
 * Kept only for the paths Vercel resolves through the filesystem before it
 * consults `rewrites` — `/api/health`, `/api/stats`, `/api/progress`. Nested
 * paths (`/api/auth/login`, `/api/progress/<id>`) are not matched by a
 * catch-all segment at all; those are sent to `api/index.js` by the `/api/(.*)`
 * rewrite in `vercel.json`.
 *
 * This is a re-export, not a copy. Two full copies of the dispatcher is how the
 * `blobConfigured` import drifted from `kv.js` and took the whole Function down;
 * one implementation cannot drift from itself.
 */
export { default } from "./index.js";
