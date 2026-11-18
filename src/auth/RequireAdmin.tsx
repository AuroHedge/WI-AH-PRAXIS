import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "./context";

/**
 * Admin-only routes.
 *
 * This is a *redirect*, not a security boundary. The server checks the role on
 * `/api/admin/*` and is the only thing that actually protects the data; this
 * component just keeps a student from landing on a page that would render an
 * error. Sending them to the dashboard is friendlier than 404 — and still tells
 * them nothing about what lives behind the gate.
 */
export default function RequireAdmin() {
  const { user } = useAuth();

  if (user?.role !== "admin") return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}
