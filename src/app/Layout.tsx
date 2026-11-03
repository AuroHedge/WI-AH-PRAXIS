import Sidebar from "../layout/Sidebar/Sidebar";
import { Outlet } from "react-router-dom";

import NotificationCenter from "../components/Notifications/NotificationCenter";
import { useFocusTitle } from "../lib/useFocusTitle";

import "./layout.css";

/**
 * App shell.
 *
 * There is deliberately no floating timer here: the countdown lives in the
 * browser tab title (`useFocusTitle`), which is what the OS taskbar shows. That
 * leaves the bottom-right corner to the toast stack alone, and the full focus
 * panel is one click away in the sidebar.
 */
export default function Layout() {
  useFocusTitle();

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
