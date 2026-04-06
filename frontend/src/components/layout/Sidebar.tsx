import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  GitFork,
  BarChart3,
  FileText,
  Settings,
  Database,
  Files,
  ChevronRight,
  LogOut,
} from "lucide-react";
import { cn, getInitials } from "../../lib/utils";
import { Button } from "../../components/ui/button";

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", to: "/" },
  { icon: FolderKanban, label: "Projects", to: "/projects" },
  { icon: GitFork, label: "Logframes", to: "/projects/logframe" },
  // { icon: Database, label: "Data Entry", to: "/projects/proj-001/data-entry" },
  { icon: FileText, label: "Forms", to: "/forms" },
  { icon: BarChart3, label: "Analytics", to: "/analytics" },
  { icon: Files, label: "Files", to: "/files" },
];

const CURRENT_USER = {
  name: "Wondwosen Gizachew",
  role: "Project Manager",
  org: "DevAssist Ethiopia",
};

export default function Sidebar() {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-full w-[240px] flex flex-col bg-sidebar z-30 select-none">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M3 15L9 3L15 15" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M5.5 10.5H12.5" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </div>
        <div>
          <div className="text-white font-semibold text-sm tracking-wide">CondAlto</div>
          <div className="text-white/50 text-[11px] font-medium">M&E Platform</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <div className="text-white/40 text-[11px] font-semibold px-3 pb-2 uppercase tracking-tight">Navigation</div>
        {NAV_ITEMS.map(({ icon: Icon, label, to }) => {
          const isActive =
            to === "/"
              ? location.pathname === "/"
              : location.pathname.startsWith(to);

          return (
            <NavLink
              key={label}
              to={to}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group",
                isActive
                  ? "bg-primary/20 text-primary border-l-2 border-primary pl-[10px]"
                  : "text-white/60 hover:text-white hover:bg-sidebar-hover border-l-2 border-transparent pl-[10px]"
              )}
            >
              <Icon size={16} className={cn("shrink-0", isActive ? "text-primary" : "text-white/50 group-hover:text-white/80")} />
              <span>{label}</span>
              {isActive && <ChevronRight size={14} className="ml-auto text-primary/60" />}
            </NavLink>
          );
        })}
      </nav>

      {/* Divider + Settings */}
      <div className="px-3 pb-2 border-t border-white/10 pt-2">
        <NavLink
          to="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/60 hover:text-white hover:bg-sidebar-hover transition-all duration-150"
        >
          <Settings size={16} className="shrink-0 text-white/50" />
          <span>Settings</span>
        </NavLink>
      </div>

      {/* User */}
      <div className="px-3 pb-4">
        <div className="flex items-center gap-3 px-3 py-3 rounded-lg bg-sidebar-hover border border-white/10">
          <div className="w-8 h-8 rounded-full bg-primary/30 flex items-center justify-center text-primary text-xs font-semibold shrink-0">
            {getInitials(CURRENT_USER.name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-xs font-semibold truncate">{CURRENT_USER.name}</div>
            <div className="text-white/40 text-[10px] truncate">{CURRENT_USER.role}</div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-white/30 hover:text-white/70 hover:bg-white/10 transition-colors p-0"
          >
            <LogOut size={14} />
          </Button>
        </div>
      </div>
    </aside>
  );
}
