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
 *
 * With nothing stored the product defaults to **light**, not to the OS: this is
 * a study tool used in classrooms and on projectors, where a dark page is the
 * odd one out. "system" is still available in Settings for anyone who wants it.
 */
(function () {
  try {
    var root = document.documentElement;

    var choice = localStorage.getItem("praxis-theme");
    var theme;

    if (choice === "light" || choice === "dark") {
      theme = choice;
    } else if (
      choice === "system" &&
      !window.matchMedia("(prefers-color-scheme: light)").matches
    ) {
      // Explicit "system" and the OS is dark. Keep the query in step with
      // `lib/theme.ts`; both must agree or the first paint is wrong.
      theme = "dark";
    } else {
      // Nothing stored, or an unrecognised value: the product default.
      theme = "light";
    }

    root.dataset.theme = theme;

    root.dataset.reading =
      localStorage.getItem("praxis-reading") === "large" ? "large" : "normal";

    var meta = document.querySelector('meta[name="theme-color"]');

    if (meta) meta.setAttribute("content", theme === "light" ? "#f5f4f7" : "#111114");
  } catch (error) {
    /* Private mode or blocked storage: the default light theme still applies. */
  }
})();
