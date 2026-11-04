import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
} from "react-router-dom";

import Layout from "./Layout";

import { AuthProvider } from "../auth/AuthContext";
import RequireAuth from "../auth/RequireAuth";

import Dashboard from "../views/Dashboard.tsx";
import Modules from "../views/Modules.tsx";
import Papers from "../views/Papers.tsx";
import Resources from "../views/Resources.tsx";
import Settings from "../views/Settings.tsx";
import Focus from "../views/Focus.tsx";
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
  const { attemptId, paperId, sectionId } = useParams();

  return (
    <PaperView key={`${paperId ?? ""}/${sectionId ?? attemptId ?? ""}`} />
  );
}

export default function Router() {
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
              <Route path="/paper/:attemptId" element={<PaperRoute />} />
              <Route
                path="/practice/:paperId/:sectionId"
                element={<PaperRoute />}
              />
              <Route path="/review/:attemptId" element={<PaperReview />} />
              <Route path="/resources" element={<Resources />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/focus" element={<Focus />} />

              <Route path="*" element={<NotFound />} />

            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
