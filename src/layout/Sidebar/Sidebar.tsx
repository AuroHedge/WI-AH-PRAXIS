import { useRef } from "react";

import collapseSound from "../../assets/sfx/collapse.ogg";
import select2Sound from "../../assets/sfx/sidebar select.ogg";


/*
export default function PaperView() {
  const clickRef = useRef<HTMLAudioElement | null>(null);
  const nextRef = useRef<HTMLAudioElement | null>(null);
  const bookmarkRef = useRef<HTMLAudioElement | null>(null);

  const playSound = (ref: React.RefObject<HTMLAudioElement | null>) => {
    const audio = ref.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play();
  };

  const setAnswer = (value: any) => {
    playSound(clickRef);
    setPaperState((prev) => {
      const updated = structuredClone(prev);
      updated.sections[sectionIndex].questions[questionIndex].userAnswer = value;
      return updated;
    });
  };

  function goNext() {
    playSound(nextRef);
    // your existing goNext logic...
  }

  const toggleBookmark = () => {
    playSound(bookmarkRef);
    setBookmarks((prev) => {
      if (prev.includes(questionKey)) {
        return prev.filter((k) => k !== questionKey);
      }
      return [...prev, questionKey];
    });
  };

  return (
    <>
      <audio ref={clickRef} src={clickSound} preload="auto" />
      <audio ref={nextRef} src={nextSound} preload="auto" />
      <audio ref={bookmarkRef} src={bookmarkSound} preload="auto" />
    </>
  );
}
*/


import { useState } from "react"; 
import { useLocation, NavLink, useNavigate } from "react-router-dom"; 
import "./Sidebar.css";

import { useAuth } from "../../auth/context";

import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Folder,
  Settings,
  Timer,
  LogOut,
} from "lucide-react";

import logofull from "../../assets/praxis light site.svg";
import logocompact from "../../assets/praxis light small site.svg"

const items = [
  {
    title: "Учебное",
    links: [
      { to: "/dashboard", label: "Дэшборд", icon: LayoutDashboard },
      { to: "/modules", label: "Модули", icon: Folder },
    ],
  },
  {
    title: "Практика",
    links: [
      { to: "/papers", label: "Задания", icon: FileText },
    ],
  },
  {
    title: "Инструменты",
    links: [
      { to: "/focus", label: "Фокусировка", icon: Timer },
      { to: "/resources", label: "Ресурсы", icon: BookOpen },
    ],
  },
  {
    title: "Параметра",
    links: [
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
];

export default function Sidebar() {

  const clickRef = useRef<HTMLAudioElement | null>(null);

  const collapseRef = useRef<HTMLAudioElement | null>(null);

  const { user, logout } = useAuth();

  const navigate = useNavigate();

  async function signOut() {
    await logout();
    navigate("/login", { replace: true });
  }

  const playSound = (ref: React.RefObject<HTMLAudioElement | null>) => {
    const audio = ref.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play();
  };

  const [collapsed, setCollapsed] = useState(false);

  const location = useLocation();

  // Clean, unified active check blending NavLink with deep sub-route support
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

    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      
      {/* Refined logo wrapper layout block */}
      <div className="sidebar-logo logo-wrap">

        <img 
          src={logofull}
          className="logo-img logo-img--full" 
          alt="Praxis" 
        />

        <img 
          src={logocompact}
          className="logo-img logo-img--compact" 
          alt="Praxis" 
        />

      </div>

      {/* Styled collapse button block */}
      <button
        className="sidebar-collapse"

        onClick={() => {
          playSound(collapseRef);
          setCollapsed((v) => !v);
        }}
      >
        ☰
      </button>

      <nav className="sidebar-nav">
        {items.map((group) => (

          <div className="sidebar-group" key={group.title}>

            <p className="sidebar-heading">{group.title}</p>


            {group.links.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `sidebar-item ${checkActiveState(item.to, isActive) ? "active" : ""}`
                  }  
                  
                  onClick={() => playSound(clickRef)}
                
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
        <div className="sidebar-user" title={user?.username}>
          <span className="sidebar-user-avatar" aria-hidden="true">
            {user?.username.slice(0, 1).toUpperCase() ?? "?"}
          </span>

          <span className="sidebar-user-name">{user?.username ?? "—"}</span>
        </div>

        <button
          className="sidebar-item logout"
          onClick={() => void signOut()}
          aria-label="Выйти из аккаунта"
        >
          <LogOut size={18} />
          <span>Выйти</span>
        </button>
      </div>
      <audio ref={clickRef} src={select2Sound} preload="auto" />
      <audio ref={collapseRef} src={collapseSound} preload="auto" />
    </aside>
  );
}
