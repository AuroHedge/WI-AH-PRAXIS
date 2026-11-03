import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "./context";

/**
 * Everything except /login requires an account. While the session is being
 * checked we render a neutral splash instead of flashing the login form.
 */
export default function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="auth-splash" role="status" aria-live="polite">
        <span className="auth-splash-dot" />
        <span>Проверяем сессию…</span>
      </div>
    );
  }

  if (status === "anonymous") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return <Outlet />;
}
