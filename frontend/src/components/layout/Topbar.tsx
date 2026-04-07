import { useLocation, Link, useNavigate } from "react-router-dom";
import { Bell, ChevronRight, HelpCircle, ArrowLeft, LogOut } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { getInitials } from "../../lib/utils";
import { Button } from "../ui/button";
import { useProject } from "../../hooks/useProjects";

const BREADCRUMB_MAP: Record<string, string> = {
  "": "Home",
  projects: "Projects",
  logframe: "Logframe",
  "data-entry": "Data Entry",
  forms: "Forms",
  analytics: "Analytics",
  settings: "Settings",
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

import { useLogframeNode } from "../../hooks/useLogframe";

function ProjectCrumb({ segment }: { segment: string }) {
  const { data: project } = useProject(segment);
  return <span>{project?.title || "Project"}</span>;
}

function ActivityCrumb({ segment }: { segment: string }) {
  const { data: activity } = useLogframeNode(segment);
  return <span>{activity?.title || "Activity"}</span>;
}

export default function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const segments = location.pathname.split("/").filter(Boolean);
  const isInsideProject = segments[0] === "projects" && segments.length > 2;

  const breadcrumbs = segments.map((seg, idx) => {
    const isProjectUuid = segments[0] === "projects" && idx === 1 && UUID_REGEX.test(seg);
    const isActivityUuid = segments[0] === "projects" && segments[2] === "activities" && idx === 3 && UUID_REGEX.test(seg);

    return {
      label: isProjectUuid ? (
        <ProjectCrumb segment={seg} />
      ) : isActivityUuid ? (
        <ActivityCrumb segment={seg} />
      ) : (
        <span>{BREADCRUMB_MAP[seg] || seg}</span>
      ),
      to: "/" + segments.slice(0, idx + 1).join("/"),
      isLast: idx === segments.length - 1,
    };
  });

  return (
    <header className="fixed top-0 left-[240px] right-0 h-[60px] bg-white border-b border-gray-100 z-20 flex items-center px-8 gap-6 justify-between shrink-0">
      <div className="flex items-center gap-4 min-w-0">
        {/* Back Button - Only visible when deep inside a project view */}
        {isInsideProject && (
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => navigate(`/projects/${segments[1]}`)}
            className="h-8 w-8 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-all"
            title="Back to Project Overview"
          >
            <ArrowLeft size={16} strokeWidth={2.5} />
          </Button>
        )}

        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1 text-[11px] min-w-0">
          <Link to="/" className="text-gray-400 hover:text-primary transition-colors font-medium">
            Home
          </Link>
          {breadcrumbs.map((crumb) => (
            <span key={crumb.to} className="flex items-center gap-1">
              <ChevronRight size={10} className="text-gray-300 shrink-0" />
              {crumb.isLast ? (
                <span className="text-gray-900 font-medium truncate max-w-[200px]">{crumb.label}</span>
              ) : (
                <Link to={crumb.to} className="text-gray-400 hover:text-primary transition-colors">
                  {crumb.label}
                </Link>
              )}
            </span>
          ))}
        </nav>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        {/* Language & Help */}
        <div className="flex items-center gap-1 border-r border-gray-100 pr-3">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50 transition-all">
            <HelpCircle size={16} />
          </Button>
          <Button variant="ghost" size="icon" className="relative h-8 w-8 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50 transition-all">
            <Bell size={16} />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500 border border-white"></span>
          </Button>
        </div>

        {/* User avatar + logout */}
        {(() => {
          const user = JSON.parse(localStorage.getItem("user") || "{}");
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="flex items-center gap-3 cursor-pointer group">
                  <div className="hidden lg:text-right lg:block">
                    <div className="text-[12px] font-semibold text-gray-900 leading-none mb-0.5">{user.name || "User"}</div>
                    <div className="text-[10px] text-gray-500 font-medium leading-none">{user.role?.name || ""}</div>
                  </div>
                  <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-[11px] font-bold shadow-sm">
                    {getInitials(user.name || "U")}
                  </div>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  onClick={() => { localStorage.removeItem("user"); navigate("/login"); }}
                  className="text-red-500 focus:text-red-500 focus:bg-red-50 cursor-pointer gap-2"
                >
                  <LogOut size={14} /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })()}
      </div>
    </header>
  );
}
