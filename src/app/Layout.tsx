import { useState } from "react";
import Sidebar from "../layout/Sidebar/Sidebar";
import "../styles/globals.css";

export default function Layout() {
  const [active, setActive] = useState("dashboard");

  return (
    <div className="app-shell">
      <Sidebar active={active} setActive={setActive} />

      <div className="app-main">
        <header className="topbar">
          <div className="brand">Praxis</div>

          <div className="top-actions">
            <button className="btn">Search</button>
            <button className="btn">Theme</button>
          </div>
        </header>

        <main className="page">
          {active === "dashboard" && (
            <div className="page-grid">
              <div className="card hero">Continue Learning</div>
              <div className="card">Pomodoro</div>
              <div className="card">Progress</div>
              <div className="card wide">Recent Papers</div>
            </div>
          )}

          {active === "papers" && <div className="page-simple">Papers</div>}
          {active === "modules" && <div className="page-simple">Modules</div>}
          {active === "resources" && <div className="page-simple">Resources</div>}
          {active === "settings" && <div className="page-simple">Settings</div>}
        </main>
      </div>
    </div>
  );
}