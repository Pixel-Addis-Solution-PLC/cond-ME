import { useLocation, Link } from "react-router-dom";
import { Bell, ChevronRight, Search, HelpCircle, Globe } from "lucide-react";
import { getInitials } from "../../lib/utils";
import { Input } from "../ui/input";
import { Button } from "../ui/button";

const BREADCRUMB_MAP: Record<string, string> = {
  "": "Home",
  projects: "Projects",
  logframe: "Logframe",
  "data-entry": "Data Entry",
  forms: "Forms",
  analytics: "Analytics",
  settings: "Settings",
};

const PROJECT_NAMES: Record<string, string> = {
  "proj-001": "Integrated Rural Development",
  "proj-002": "Girls' Education Initiative",
  "proj-003": "Health Systems Strengthening",
  "proj-004": "Climate Resilience Program",
};

export default function Topbar() {
  const location = useLocation();

  const segments = location.pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => ({
    label: PROJECT_NAMES[seg] ?? BREADCRUMB_MAP[seg] ?? seg,
    to: "/" + segments.slice(0, idx + 1).join("/"),
    isLast: idx === segments.length - 1,
  }));

  return (
    <header className="fixed top-0 left-[240px] right-0 h-[60px] bg-white border-b border-gray-100 z-20 flex items-center px-6 gap-4">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-sm flex-1 min-w-0">
        <Link to="/" className="text-gray-400 hover:text-primary transition-colors font-medium text-xs">
          Home
        </Link>
        {breadcrumbs.map((crumb) => (
          <span key={crumb.to} className="flex items-center gap-1.5">
            <ChevronRight size={12} className="text-gray-300 shrink-0" />
            {crumb.isLast ? (
              <span className="text-gray-700 font-semibold text-xs truncate max-w-[200px]">{crumb.label}</span>
            ) : (
              <Link to={crumb.to} className="text-gray-400 hover:text-primary transition-colors text-xs">
                {crumb.label}
              </Link>
            )}
          </span>
        ))}
      </nav>

      {/* Search */}
      <div className="relative hidden md:flex items-center">
        <Search size={14} className="absolute left-3 text-gray-400 z-10" />
        <Input
          type="text"
          placeholder="Search..."
          className="pl-9 pr-4 py-1.5 h-9 text-sm bg-gray-50 border-gray-200 rounded-lg w-48 focus:bg-white transition-all"
        />
      </div>

      {/* Right side */}
      <div className="flex items-center gap-1">
        {/* Language */}
        <Button 
          variant="ghost" 
          size="sm" 
          className="flex items-center gap-1.5 text-gray-400 hover:text-gray-600 px-2 h-9 rounded-lg hover:bg-gray-50 font-bold"
        >
          <Globe size={16} />
          <span className="text-[11px]">EN</span>
        </Button>

        {/* Help */}
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-9 w-9 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50 transition-all"
        >
          <HelpCircle size={17} />
        </Button>

        {/* Notifications */}
        <Button 
          variant="ghost" 
          size="icon" 
          className="relative h-9 w-9 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50 transition-all"
        >
          <Bell size={17} />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 border-2 border-white"></span>
        </Button>

        {/* User avatar */}
        <div className="flex items-center gap-2 pl-3 border-l border-gray-200 cursor-pointer group">
          <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-semibold">
            {getInitials("Wondwosen Gizachew")}
          </div>
          <div className="hidden lg:block">
            <div className="text-xs font-semibold text-gray-700">Wondwosen G.</div>
            <div className="text-[10px] text-gray-400">Project Manager</div>
          </div>
        </div>
      </div>
    </header>
  );
}
