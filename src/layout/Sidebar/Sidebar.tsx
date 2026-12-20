import { useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLineLeft,
  ArrowLineRight,
  BookOpen,
  ChartLineUp,
  FileText,
  Folder,
  SquaresFour,
  SignOut,
  GearSix,
  Timer,
  UserCircle,
  Users,
} from "@phosphor-icons/react";

import collapseSound from "../../assets/sfx/collapse.mp3";
import selectSound from "../../assets/sfx/sidebar select.mp3";

import logoDark from "../../assets/praxis-logo-dark-theme.svg";
import logoDarkCompact from "../../assets/praxis-logo-dark-theme-compact.svg";
import logoLight from "../../assets/praxis-logo-light-theme.svg";
import logoLightCompact from "../../assets/praxis-logo-light-theme-compact.svg";

import { useAuth } from "../../auth/context";
import { OPRI_CHANNEL, OPRI_CHANNEL_LABEL } from "../../content/links";
import { levelTier, EDUXP_NAME } from "../../lib/levels";
import { useLevels } from "../../lib/levelStore";import { useTheme } from "../../lib/theme";
import { playCue } from "../../lib/uiSound";

import TelegramIcon from "../../components/TelegramIcon/TelegramIcon";

import SidebarTimer from "./SidebarTimer";

import "./Sidebar.css";

const items = [
  {
    title: "Учебное",
    links: [
      { to: "/dashboard", label: "Главная", icon: SquaresFour },
      { to: "/progress", label: "Траектория", icon: ChartLineUp },
      { to: "/modules", label: "Модули", icon: Folder },
    ],
  },
  {
    title: "Практика",
    links: [{ to: "/papers", label: "Задания", icon: FileText }],
  },
  {
    title: "Инструменты",
    links: [
      { to: "/focus", label: "Фокусировка", icon: Timer },
      { to: "/resources", label: "Ресурсы", icon: BookOpen },
    ],
  },
  {
    title: "Параметры",
    links: [{ to: "/settings", label: "Настройки", icon: GearSix }],
  },
];

/**
 * The admin group is appended at render time rather than filtered out of the
 * list above, so the common case never walks an array to find nothing. It is
 * cosmetic: the API is what actually refuses a student.
 */
const adminItems = [
  {
    title: "Администрирование",
    links: [{ to: "/admin", label: "Аналитика", icon: Users }],
  },
];

export default function Sidebar() {
  const clickRef = useRef<HTMLAudioElement | null>(null);
  const collapseRef = useRef<HTMLAudioElement | null>(null);

  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const { progress } = useLevels();

  const groups =
    user?.role === "admin" ? [...items, ...adminItems] : items;

  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);

  const dark = theme === "dark";

  async function signOut() {
    await logout();
    navigate("/login", { replace: true });
  }

  const checkActiveState = (path: string, navLinkActive: boolean) => {
    if (path === "/dashboard") {
      return location.pathname === "/" || location.pathname === "/dashboard";
    }

    if (
      path === "/papers" &&
      (location.pathname.startsWith("/paper") ||
        location.pathname.startsWith("/practice"))
    ) {
      return true;
    }

    return navLinkActive || location.pathname.startsWith(path);
  };

  return (
    <aside className={`sidebar${collapsed ? " collapsed" : ""}`}>
      <div className="sidebar-logo">
        <img
          src={dark ? logoDark : logoLight}
          className="logo-img logo-img--full"
          alt="Praxis"
        />

        <img
          src={dark ? logoDarkCompact : logoLightCompact}
          className="logo-img logo-img--compact"
          alt="Praxis"
        />
      </div>

      <button
        type="button"
        className="sidebar-collapse"
        aria-label={collapsed ? "Развернуть меню" : "Свернуть меню"}
        aria-expanded={!collapsed}
        title={collapsed ? "Развернуть меню" : "Свернуть меню"}
        onClick={() => {
          playCue(collapseRef);
          setCollapsed((value) => !value);
        }}
      >
        {collapsed ? (
          <ArrowLineRight size={16} aria-hidden="true" />
        ) : (
          <ArrowLineLeft size={16} aria-hidden="true" />
        )}
      </button>

      <nav className="sidebar-nav">
        {groups.map((group) => (
          <div className="sidebar-group" key={group.title}>
            <p className="sidebar-heading">{group.title}</p>

            {group.links.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  className={({ isActive }) =>
                    `sidebar-item ${
                      checkActiveState(item.to, isActive) ? "active" : ""
                    }`
                  }
                  onClick={() => playCue(clickRef)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <SidebarTimer />

        <a
          className="sidebar-item sidebar-channel"
          href={OPRI_CHANNEL}
          target="_blank"
          rel="noreferrer noopener"
          title={OPRI_CHANNEL_LABEL}
          aria-label={OPRI_CHANNEL_LABEL}
          onClick={() => playCue(clickRef)}
        >
          <TelegramIcon size={18} />
          <span>OPRI</span>
        </a>

        <div
          className={`sidebar-user tier-${levelTier(progress.level)}`}
          title={
            user
              ? `${user.username} · ${EDUXP_NAME} · ${progress.title} · ${progress.xp} XP`
              : undefined
          }
        >
          <span className="sidebar-user-avatar" aria-hidden="true">
            <UserCircle size={13} />
          </span>

          <span className="sidebar-user-name">{user?.username ?? "—"}</span>

          <span className="sidebar-user-level" title={progress.title}>
            {progress.level}
          </span>
        </div>

        <button
          type="button"
          className="sidebar-item logout"
          onClick={() => void signOut()}
          aria-label="Выйти из аккаунта"
        >
          <SignOut size={18} />
          <span>Выйти</span>
        </button>
      </div>

      <audio ref={clickRef} src={selectSound} preload="auto" />
      <audio ref={collapseRef} src={collapseSound} preload="auto" />
    </aside>
  );
}
