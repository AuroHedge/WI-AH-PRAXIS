import Sidebar from "../layout/Sidebar/Sidebar";
import { Outlet } from "react-router-dom";

import NotificationCenter from "../components/Notifications/NotificationCenter";

import "./layout.css";

export default function Layout() {
  return (
    <div className="app-shell">

      <Sidebar />

      <main className="app-main">
          <Outlet />
      </main>

      <NotificationCenter />

    </div>
  );
}

