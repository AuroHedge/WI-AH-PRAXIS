import { useState } from "react"; 
import { useLocation, NavLink } from "react-router-dom"; 
import "./Sidebar.css";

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
    title: "Learning",
    links: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/modules", label: "Modules", icon: Folder },
    ],
  },
  {
    title: "Practice",
    links: [
      { to: "/papers", label: "Papers", icon: FileText },
    ],
  },
  {
    title: "Tools",
    links: [
      { to: "/focus", label: "Focus", icon: Timer },
      { to: "/resources", label: "Resources", icon: BookOpen },
    ],
  },
  {
    title: "Settings",
    links: [
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  // Clean, unified active check blending NavLink with deep sub-route support
  const checkActiveState = (path: string, navLinkActive: boolean) => {
    if (path === "/dashboard") {
      return location.pathname === "/" || location.pathname === "/dashboard";
    }
    if (path === "/papers" && location.pathname.startsWith("/paper")) {
      return true;
    }
    return navLinkActive || location.pathname.startsWith(path);
  };

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      
      {/* Refined logo wrapper layout block */}
      <div className="sidebar-logo logo-wrap">
        <img 
          src={collapsed ? logocompact : logofull} 
          className="logo-img" 
          alt="Praxis" 
        />
      </div>

      {/* Styled collapse button block */}
      <button
        className="sidebar-collapse"
        onClick={() => setCollapsed((v) => !v)}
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
        <button className="sidebar-item logout">
          <LogOut size={18} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}
