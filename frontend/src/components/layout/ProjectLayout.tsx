import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useRef, useEffect } from "react";
import {
  Star, Pencil, ChevronDown, Loader2, AlertCircle,
  Calendar, User, Users, Briefcase, Users2, ListChecks,
  Files, CalendarDays, Copy, Trash2
} from "lucide-react";
import { useProject, useToggleProjectFavorite, useDeleteProject } from "../../hooks/useProjects";
import { formatDate, formatCurrency } from "../../lib/utils";
import { cn } from "../../lib/utils";
import { Label } from "../ui/label";
import AddProjectDrawer from "../projects/AddProjectDrawer";
import { useToast } from "../../hooks/use-toast";

interface ProjectLayoutProps {
  projectId: string;
  children: React.ReactNode;
}

export default function ProjectLayout({ projectId, children }: ProjectLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const { data: project, isLoading, isError } = useProject(projectId);
  const toggleFavorite = useToggleProjectFavorite();
  const deleteProject = useDeleteProject();
  
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3">
        <Loader2 className="text-primary animate-spin" size={32} />
        <p className="text-sm text-gray-500 font-medium">Loading project details...</p>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-red-500">
        <AlertCircle size={32} />
        <h2 className="text-2xl font-bold text-gray-800">Project not found</h2>
        <Link 
          to="/projects" 
          className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-colors"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  const tabs = [
    { name: "Overview", path: `/projects/${projectId}`, active: location.pathname === `/projects/${projectId}` },
    { name: "Activities", path: `/projects/${projectId}/activities`, active: location.pathname.includes(`/projects/${projectId}/activities`) },
    { name: "Logframe", path: `/projects/${projectId}/logframe`, active: location.pathname.includes(`/projects/${projectId}/logframe`) },
  ];

  const moreItems = [
    { label: "Responsible", icon: Users2, action: () => navigate(`/projects/${projectId}/responsible`) },
    { label: "Manage project lists", icon: ListChecks, action: () => navigate(`/projects/${projectId}/lists`) },
    { label: "Files", icon: Files, action: () => navigate(`/files?projectId=${projectId}`) },
    { label: "Document Calendar", icon: CalendarDays, action: () => navigate(`/projects/${projectId}/calendar`) },
    { label: "Duplicate", icon: Copy, action: async () => {
      toast({ title: "Duplicate not yet implemented" });
    }},
    { label: "Delete", icon: Trash2, danger: true, action: () => {
      if (confirm(`Delete project "${project.title}"? This cannot be undone.`)) {
        deleteProject.mutate(projectId, {
          onSuccess: () => { toast({ title: "Project deleted" }); navigate("/projects"); },
          onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
        });
      }
    }},
  ];

  return (
    <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] animate-fade-in">
      {/* Top Thin Strap */}
      <div className="bg-primary h-1.5 shrink-0" />
      
      {/* Sub Header / Action Bar */}
      <div className="bg-white border-b border-gray-100 px-8 py-2.5 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => toggleFavorite.mutate(project)}
            className={cn(
              "transition-all duration-200 hover:scale-110 active:scale-95",
              project.metadata?.isFavorite ? "text-yellow-400" : "text-gray-300 hover:text-yellow-400/60"
            )}
          >
             <Star size={20} fill={project.metadata?.isFavorite ? "currentColor" : "none"} strokeWidth={project.metadata?.isFavorite ? 2 : 1.5} />
          </button>
          <button 
            onClick={() => setIsDrawerOpen(true)}
            className="text-gray-300 hover:text-primary transition-all duration-200 hover:scale-110 active:scale-95"
            title="Edit Project"
          >
             <Pencil size={18} strokeWidth={2} />
          </button>
          <div className="flex items-center gap-2.5">
             <span className="text-[10px] font-bold text-gray-500 bg-gray-50 px-2 py-0.5 rounded-sm border border-gray-200">
                {project.code}
             </span>
             <h1 className="text-[22px] font-medium text-gray-700 tracking-tight">
                {project.title}
             </h1>
          </div>
        </div>

        {/* Sub Header Tabs */}
        <nav className="flex items-center gap-6 self-end -mb-2.5">
           {tabs.map((tab) => (
             <Link
              key={tab.name}
              to={tab.path}
              className={cn(
                "text-[12px] font-medium transition-all pb-3 border-b-2",
                tab.active
                  ? "text-primary border-primary"
                  : "text-gray-400 border-transparent hover:text-gray-600"
              )}
             >
               {tab.name}
             </Link>
           ))}

           {/* More dropdown */}
           <div className="relative pb-3" ref={moreRef}>
             <button
               onClick={() => setMoreOpen(v => !v)}
               className={cn(
                 "text-[12px] font-medium flex items-center gap-1 transition-all",
                 moreOpen ? "text-primary" : "text-gray-400 hover:text-gray-600"
               )}
             >
               More <ChevronDown size={13} className={cn("transition-transform", moreOpen && "rotate-180")} />
             </button>
             {moreOpen && (
               <div className="absolute right-0 top-full mt-1 w-52 bg-[#2d2d2d] rounded-lg shadow-2xl z-50 py-1 overflow-hidden">
                 {moreItems.map((item) => (
                   <button
                     key={item.label}
                     onClick={() => { item.action(); setMoreOpen(false); }}
                     className={cn(
                       "w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left",
                       item.danger ? "text-red-400 hover:bg-red-500/20" : "text-gray-200 hover:bg-white/10"
                     )}
                   >
                     <item.icon size={14} className="shrink-0 opacity-70" />
                     {item.label}
                   </button>
                 ))}
               </div>
             )}
           </div>
        </nav>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - High Density Project info (Only on Overview) */}
        {location.pathname === `/projects/${projectId}` && (
          <aside className="w-72 border-r border-gray-200 bg-white overflow-y-auto scrollbar-thin flex flex-col shrink-0">
             <div className="p-8 space-y-8">
               <div className="space-y-2">
                 <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Description</Label>
                 <p className="text-[13px] text-gray-600 leading-relaxed font-medium">
                   {project.description || "No description provided."}
                 </p>
               </div>

               <div className="grid grid-cols-2 gap-x-6 gap-y-8 border-b border-gray-50 pb-8">
                 <div className="space-y-1.5">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Start date</Label>
                   <div className="text-[13px] font-bold text-gray-800 flex items-center gap-2">
                     <Calendar size={13} className="text-gray-300" />
                     {formatDate(project.startDate)}
                   </div>
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">End date</Label>
                   <div className="text-[13px] font-bold text-gray-800 flex items-center gap-2">
                     <Calendar size={13} className="text-gray-300" />
                     {formatDate(project.endDate)}
                   </div>
                 </div>
                 <div className="space-y-1.5">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Status</Label>
                   <div className="pt-0.5">
                     <span className={cn(
                       "inline-flex px-2.5 py-0.5 rounded-full text-white text-[9px] font-bold uppercase tracking-wider shadow-sm",
                       project.status === "Active" ? "bg-emerald-500" :
                       project.status === "Archived" ? "bg-gray-400" : "bg-amber-400"
                     )}>
                       {project.status}
                     </span>
                   </div>
                 </div>
                 {project.division && (
                 <div className="space-y-1.5">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Division unit</Label>
                   <div className="text-[13px] font-bold text-gray-800 flex items-center gap-2">
                     <Briefcase size={13} className="text-gray-300" />
                     {project.division}
                   </div>
                 </div>
                 )}
               </div>

               <div className="space-y-8 pt-2">
                 <div className="space-y-1.5">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Budget</Label>
                   <div className="text-xl font-black text-primary flex items-center gap-1.5">
                     <span className="text-sm font-bold opacity-70">$</span>
                     {project.budget ? formatCurrency(project.budget).replace('$', '') : "0.00"}
                   </div>
                 </div>
                 {project.mainContact && (
                 <div className="space-y-1.5">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Main contact</Label>
                   <div className="text-[13px] font-semibold text-gray-700 flex items-center gap-2">
                     <User size={13} className="text-gray-300" />
                     {project.mainContact}
                   </div>
                 </div>
                 )}
                 {project.implementingPartners?.length > 0 && (
                 <div className="space-y-2">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Implementing partners</Label>
                   <div className="text-[13px] font-semibold text-gray-700 flex items-center gap-2">
                     <Users size={13} className="text-gray-300" />
                     {project.implementingPartners.join(", ")}
                   </div>
                 </div>
                 )}
               </div>
             </div>
          </aside>
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-8 relative">
          {children}
        </main>
      </div>

      <AddProjectDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => setIsDrawerOpen(false)} 
        project={project}
      />
    </div>
  );
}
