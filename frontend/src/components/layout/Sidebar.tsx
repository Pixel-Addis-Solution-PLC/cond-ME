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
  Menu,
  X,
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
          "fixed left-0 top-0 h-full w-[240px] flex flex-col bg-sidebar z-40 transition-transform duration-300 ease-in-out select-none shadow-xl lg:shadow-none",
          isMobile && !isOpen && "-translate-x-full"
        )}
      >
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
    </>
  );
}
