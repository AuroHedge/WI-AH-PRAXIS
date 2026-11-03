import Sidebar from "../layout/Sidebar/Sidebar";
import { Outlet } from "react-router-dom";

import NotificationCenter from "../components/Notifications/NotificationCenter";

import "./layout.css";

/**
 * App shell.
 *
 * The focus countdown lives in the sidebar rail (`SidebarTimer`), not in a
 * floating dock and not in the tab title. One timer, one place.
 */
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
