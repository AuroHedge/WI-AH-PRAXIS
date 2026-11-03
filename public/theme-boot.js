/**
 * Theme bootstrap.
 *
 * Runs as a blocking script in <head>, before the stylesheet, so a dark-mode
 * reload never flashes white (and vice versa). It lives in a file rather than
 * inline because the production CSP is `script-src 'self'` — an inline script
 * is blocked, which reintroduced the flash in the built app.
 */
(function () {
  try {
    var saved = localStorage.getItem("praxis-theme");
    var theme = saved === "light" ? "light" : "dark";

    document.documentElement.dataset.theme = theme;

    var meta = document.querySelector('meta[name="theme-color"]');

    if (meta) meta.setAttribute("content", theme === "light" ? "#f5f4f7" : "#111114");
  } catch (error) {
    /* Private mode or blocked storage: the default dark theme still applies. */
  }
})();
