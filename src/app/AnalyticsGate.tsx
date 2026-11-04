import { Analytics } from "@vercel/analytics/react";
import { useLocation } from "react-router-dom";

/**
 * Vercel Web Analytics.
 *
 * Rendered once at the router root, outside `Layout`, so the login screen is
 * measured as well — it is the first page an anonymous visitor sees.
 *
 * `route`/`path` are passed explicitly rather than relying on auto-tracking.
 * Auto-track watches `pushState` and reports whatever `location.pathname` says,
 * which loses the route on a `replace` navigation and cannot tell `/paper/x`
 * from `/paper/y` once params are involved. Driving it from `useLocation` turns
 * every client-side navigation into exactly one page view, including the
 * redirect to `/dashboard` after login.
 *
 * Vercel injects `/_vercel/insights/script.js` into its own deployments and
 * only counts traffic that arrives through its edge. On the self-hosted build
 * that route does not exist, so `vite.config.ts` bakes `__VERCEL__` in as
 * `false` and the component is not mounted — otherwise every page view would
 * log a 404 served by the SPA fallback.
 */
export default function AnalyticsGate() {
  const location = useLocation();

  if (!__VERCEL__) return null;

  return <Analytics route={location.pathname} path={location.pathname} />;
}
