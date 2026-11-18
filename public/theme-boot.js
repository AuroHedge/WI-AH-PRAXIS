/**
 * Theme and reading-size bootstrap.
 *
 * Runs as a blocking script in <head>, before the stylesheet, so a dark-mode
 * reload never flashes white (and vice versa) and large reading text does not
 * paint small first. It lives in a file rather than inline because the
 * production CSP is `script-src 'self'` — an inline script is blocked, which
 * reintroduced the flash in the built app.
 *
 * The stored value is the *choice*: "system", "light" or "dark". Only "system"
 * asks the OS, and it must be resolved here — deferring to `matchMedia` later
 * from the bundle would paint the wrong theme first and then correct it, which
 * is the exact flash this script exists to prevent.
 */
(function () {
  try {
    var root = document.documentElement;

    var choice = localStorage.getItem("praxis-theme");
    var theme =
      choice === "light" || choice === "dark"
        ? choice
        : // "system", or nothing stored yet: ask the OS. Keep the query in step
          // with `lib/theme.ts`; both must agree or the first paint is wrong.
          window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark";

    root.dataset.theme = theme;

    root.dataset.reading =
      localStorage.getItem("praxis-reading") === "large" ? "large" : "normal";

    var meta = document.querySelector('meta[name="theme-color"]');

    if (meta) meta.setAttribute("content", theme === "light" ? "#f5f4f7" : "#111114");
  } catch (error) {
    /* Private mode or blocked storage: the default dark theme still applies. */
  }
})();
