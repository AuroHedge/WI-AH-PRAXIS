import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
} from "react-router-dom";

import Layout from "./Layout";
import AnalyticsGate from "./AnalyticsGate";

import { AuthProvider } from "../auth/AuthContext";
import RequireAuth from "../auth/RequireAuth";
import RequireAdmin from "../auth/RequireAdmin";
import { recordVisit } from "../lib/visits";

import Dashboard from "../views/Dashboard.tsx";
import Admin from "../views/Admin.tsx";
import Modules from "../views/Modules.tsx";
import Papers from "../views/Papers.tsx";
import Resources from "../views/Resources.tsx";
import Settings from "../views/Settings.tsx";
import Focus from "../views/Focus.tsx";
import Progress from "../views/Progress.tsx";
import Login from "../views/Login.tsx";
import PaperView from "../views/PaperView";
import PaperReview from "../views/PaperReview";
import NotFound from "../views/NotFound";

/**
 * Remount the paper whenever the route points somewhere else, so a practice
 * section starts from its own saved state instead of inheriting the previous
 * section's answers and position.
 */
function PaperRoute() {
  const { paperId, sectionId } = useParams();

  return <PaperView key={`${paperId ?? ""}/${sectionId ?? ""}`} />;
}

export default function Router() {
  /**
   * One arrival ping per page load, fired outside the auth tree so the login
   * screen — the traffic most worth counting — is included. An effect, not a
   * render-time call: StrictMode double-invokes render in development, and two
   * pings per load would be a lie the dedupe window would then hide.
   */
  useEffect(() => {
    recordVisit();
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>

              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/modules" element={<Modules />} />
              <Route path="/papers" element={<Papers />} />
              <Route path="/paper/:paperId" element={<PaperRoute />} />
              <Route
                path="/practice/:paperId/:sectionId"
                element={<PaperRoute />}
              />
              <Route path="/review/:attemptId" element={<PaperReview />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/focus" element={<Focus />} />
              <Route path="/progress" element={<Progress />} />

              {/* Admin-only. The server enforces the role on the API; this
                  nested guard only keeps a student off an empty page. */}
              <Route element={<RequireAdmin />}>
                <Route path="/admin" element={<Admin />} />
              </Route>

              <Route path="*" element={<NotFound />} />

            </Route>
          </Route>
        </Routes>

        {/* Mounted at the router root, not inside Layout, so /login is measured
            too — anonymous visitors land there first. Renders nothing off
            Vercel. */}
        <AnalyticsGate />
      </AuthProvider>
    </BrowserRouter>
  );
}
