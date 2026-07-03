import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Layout from "./Layout";

import Dashboard from "../views/Dashboard.tsx";
import Modules from "../views/Modules.tsx";
import Papers from "../views/Papers.tsx";
import Resources from "../views/Resources.tsx";
import Settings from "../views/Settings.tsx";
import Focus from "../views/Focus.tsx";
import PaperView from "../views/PaperView";
// import Review from "../views/Review";

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>

            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/modules" element={<Modules />} />
            <Route path="/papers" element={<Papers />} />
            <Route path="/paper/:attemptId" element={<PaperView />} />
            {/*<Route path="/review/:attemptId" element={<Review />} /> */}
            <Route path="/resources" element={<Resources />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/focus" element={<Focus />} />

        </Route>
      </Routes>
    </BrowserRouter>
  );
}