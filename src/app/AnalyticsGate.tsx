import { Analytics } from "@vercel/analytics/react";

/**
 * Vercel Web Analytics.
 *
 * Rendered once at the router root, outside `Layout`, so the login screen is
 * measured as well — it is the first page an anonymous visitor sees.
 *
 * Vercel injects `/_vercel/insights/script.js` into its own deployments and
 * only counts traffic that arrives through its edge. On the self-hosted build
 * that route does not exist, so `vite.config.ts` bakes `__VERCEL__` in as
 * `false` and the component is not mounted — otherwise every page view would
 * log a 404 served by the SPA fallback.
 */
export default function AnalyticsGate() {
  if (!__VERCEL__) return null;

  return <Analytics />;
}
