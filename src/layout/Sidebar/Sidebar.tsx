import "./Sidebar.css";

import {
  LayoutDashboard,
  BookOpen,
  FileText,
  Folder,
  Settings,
  LogOut,
} from "lucide-react";

type Props = {
  active: string;
  setActive: (v: string) => void;
};

export default function Sidebar({ active, setActive }: Props) {
  const items = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "modules", label: "Modules", icon: Folder },
    { id: "papers", label: "Papers", icon: FileText },
    { id: "resources", label: "Resources", icon: BookOpen },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside className="sidebar">
      {/* LOGO */}
      <div className="sidebar-logo">
        <img src="/logo.svg" className="logo-img" />
      </div>

      {/* NAV */}
      <nav className="sidebar-nav">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => setActive(item.id)}
              className={`sidebar-item ${
                active === item.id ? "active" : ""
              }`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* BOTTOM ACTIONS */}
      <div className="sidebar-bottom">
        <button className="sidebar-item logout">
          <LogOut size={18} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}