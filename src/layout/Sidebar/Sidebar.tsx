import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLineLeft,
  ArrowLineRight,
  BookOpen,
  ChartLineUp,
  FileText,
  Folder,
  List,
  SquaresFour,
  SignOut,
  GearSix,
  Timer,
  UserCircle,
  Users,
  X,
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

  /**
   * Phone navigation. Below 720px the rail is an off-canvas drawer opened from
   * the top bar instead of a 76px icon strip eating a third of the screen.
   */
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  function closeMenu() {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }

  useEffect(() => {
    if (!menuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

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
    <>
      <header className="mobile-bar">
        {/* The wordmark doubles as a shortcut home on a phone, where there is
            no rail to click. It closes the drawer too, in case it is open. */}
        <Link
          to="/dashboard"
          className="mobile-bar-logo-link"
          aria-label="Praxis — на главную"
          onClick={() => {
            playCue(clickRef);
            setMenuOpen(false);
          }}
        >
          <img
            src={dark ? logoDark : logoLight}
            className="mobile-bar-logo"
            alt=""
          />
        </Link>

        <button
          ref={menuButtonRef}
          type="button"
          className="mobile-menu-btn"
          aria-label="Открыть меню"
          aria-expanded={menuOpen}
          aria-controls="app-sidebar"
          onClick={() => setMenuOpen(true)}
        >
          <List size={20} aria-hidden="true" />
        </button>
      </header>

      {menuOpen ? (
        <div
          className="sidebar-scrim"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

    <aside
      id="app-sidebar"
      className={`sidebar${collapsed ? " collapsed" : ""}${
        menuOpen ? " is-mobile-open" : ""
      }`}
    >
      <button
        ref={closeButtonRef}
        type="button"
        className="sidebar-close"
        aria-label="Закрыть меню"
        onClick={closeMenu}
      >
        <X size={18} aria-hidden="true" />
      </button>

      <Link
        to="/dashboard"
        className="sidebar-logo"
        aria-label="Praxis — на главную"
        onClick={() => {
          playCue(clickRef);
          setMenuOpen(false);
        }}
      >
        <img
          src={dark ? logoDark : logoLight}
          className="logo-img logo-img--full"
          alt=""
        />

        <img
          src={dark ? logoDarkCompact : logoLightCompact}
          className="logo-img logo-img--compact"
          alt=""
        />
      </Link>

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
                  onClick={() => {
                    playCue(clickRef);
                    setMenuOpen(false);
                  }}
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
          onClick={() => {
            playCue(clickRef);
            setMenuOpen(false);
          }}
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
    </>
  );
}
