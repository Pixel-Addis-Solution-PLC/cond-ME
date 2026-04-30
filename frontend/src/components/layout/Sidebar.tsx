import { NavLink, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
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
  ChevronLeft,
  Menu,
  X,
  ClipboardList,
} from "lucide-react";
import { cn, getInitials } from "../../lib/utils";
import { Button } from "../../components/ui/button";

import { useAuth } from "../../hooks/useAuth";

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", to: "/", permission: "dashboard.view" },
  { icon: FolderKanban, label: "Projects", to: "/projects", permission: "projects.view" },
  { icon: GitFork, label: "Logframes", to: "/projects/logframe", permission: "logframe.view" },
  { icon: FileText, label: "Forms", to: "/forms", permission: "forms.view" },
  { icon: BarChart3, label: "Analytics", to: "/analytics", permission: "analytics.view" },
  { icon: Files, label: "Files", to: "/files", permission: "files.view" },
  { icon: ClipboardList, label: "Attendance", to: "/attendance", permission: "attendance.view" },
];

interface SidebarProps {
  isCollapsed?: boolean;
  toggleCollapse?: () => void;
}

export default function Sidebar({ isCollapsed = false, toggleCollapse }: SidebarProps) {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
      if (window.innerWidth >= 1024) {
        setIsOpen(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (isOpen && isMobile) {
      setIsOpen(false);
    }
  }, [location.pathname]);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-3 left-3 z-50 w-10 h-10 rounded-xl bg-white border border-gray-200 shadow-sm flex items-center justify-center text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all"
        aria-label="Toggle menu"
      >
        {isOpen ? <X size={20} strokeWidth={2.5} /> : <Menu size={20} strokeWidth={2.5} />}
      </button>

      {/* Overlay for mobile */}
      {isOpen && isMobile && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 h-full flex flex-col bg-sidebar z-40 transition-all duration-300 ease-in-out select-none shadow-xl lg:shadow-none",
          isCollapsed ? "w-[80px]" : "w-[240px]",
          isMobile && !isOpen && "-translate-x-full"
        )}
      >
        {/* Desktop Collapse Toggle */}
        {!isMobile && toggleCollapse && (
          <button
            onClick={toggleCollapse}
            className="absolute -right-3 top-6 z-50 flex h-6 w-6 items-center justify-center rounded-full bg-sidebar border border-white/10 text-white/70 hover:text-white hover:bg-sidebar-hover transition-colors shadow-md"
          >
            {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        )}

        {/* Logo */}
        <div className={cn("flex items-center gap-3 px-5 py-4 border-b border-white/10", isCollapsed && "justify-center px-0")}>
          <img src="/cond-logo.png" alt="COND" className="h-8 w-auto object-contain shrink-0" />
          {!isCollapsed && (
            <div className="min-w-0">
              <div className="text-white font-semibold text-sm tracking-wide truncate">Cond</div>
              <div className="text-white/50 text-[11px] font-medium truncate">M&E Platform</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {!isCollapsed && <div className="text-white/40 text-[11px] font-semibold px-3 pb-2 uppercase tracking-tight truncate">Navigation</div>}
          {NAV_ITEMS.filter(item => hasPermission(item.permission)).map(({ icon: Icon, label, to }) => {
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
                <Icon size={16} className={cn("shrink-0", isActive ? "text-primary" : "text-white/50 group-hover:text-white/80", isCollapsed && "mx-auto")} />
                {!isCollapsed && <span>{label}</span>}
                {isActive && !isCollapsed && <ChevronRight size={14} className="ml-auto text-primary/60 shrink-0" />}
              </NavLink>
            );
          })}
        </nav>

        {/* Divider + Settings */}
        {hasPermission("settings.view") && (
          <div className="px-3 pb-2 border-t border-white/10 pt-2">
            <NavLink
              to="/settings"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-white/60 hover:text-white hover:bg-sidebar-hover transition-all duration-150"
            >
              <Settings size={16} className={cn("shrink-0 text-white/50", isCollapsed && "mx-auto")} />
              {!isCollapsed && <span>Settings</span>}
            </NavLink>
          </div>
        )}

        {/* User */}
        <div className="px-3 pb-4">
          <div className={cn("flex items-center gap-3 rounded-lg bg-sidebar-hover border border-white/10", isCollapsed ? "p-2 justify-center flex-col" : "px-3 py-3")}>
            <div className="w-8 h-8 rounded-full bg-primary/30 flex items-center justify-center text-primary text-xs font-semibold shrink-0">
              {getInitials(user?.name || "User")}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <div className="text-white text-xs font-semibold truncate">{user?.name}</div>
                <div className="text-white/40 text-[10px] truncate">{user?.role?.name}</div>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => { localStorage.removeItem("user"); window.location.href = "/login"; }}
              className="h-8 w-8 text-white/30 hover:text-white/70 hover:bg-white/10 transition-colors p-0 shrink-0"
              title="Logout"
            >
              <LogOut size={14} />
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}
