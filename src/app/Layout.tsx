import Sidebar from "../layout/Sidebar/Sidebar";
import { Outlet } from "react-router-dom";

import BetaRibbon from "../components/BetaRibbon/BetaRibbon";
import LevelUpOverlay from "../components/LevelUp/LevelUpOverlay";
import NotificationCenter from "../components/Notifications/NotificationCenter";

import "./layout.css";

/**
 * App shell.
 *
 * The focus countdown lives in the sidebar rail (`SidebarTimer`), not in a
 * floating dock and not in the tab title. One timer, one place.
 *
 * The beta ribbon is fixed to the viewport top and the shell pads itself by
 * `--ribbon-h`, so the rail and the page start below it rather than under it.
 * `LevelUpOverlay` is mounted once, here, because a rung can be crossed from
 * the paper, from /focus or from anywhere else that pays XP.
 */
export default function Layout() {
  return (
    <div className="app-shell">

      <BetaRibbon />

      <Sidebar />

      <main className="app-main">
          <Outlet />
      </main>

      <LevelUpOverlay />

      <NotificationCenter />

    </div>
  );
}
