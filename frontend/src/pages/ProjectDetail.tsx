import { useParams, Link, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  Star,
  Pencil,
  ChevronDown,
  Plus,
  Loader2,
  AlertCircle,
  Calendar,
  DollarSign,
  User,
  Users,
  Settings,
  FileText,
  Layout,
  Briefcase
} from "lucide-react";
import { useProject, useToggleProjectFavorite } from "../hooks/useProjects";
import { useLogframeTree, useToggleActivityFavorite } from "../hooks/useLogframe";
import { formatDate, formatCurrency } from "../lib/utils";
import { cn } from "../lib/utils";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import AddProjectDrawer from "../components/projects/AddProjectDrawer";

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { data: project, isLoading, isError } = useProject(id);
  const { data: nodes } = useLogframeTree(id);
  const toggleFavorite = useToggleProjectFavorite();
  const toggleActivityFavorite = useToggleActivityFavorite();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Extract all activities and filter favorites
  const favoriteActivities = nodes?.flatMap(n => {
    const list = [n];
    if (n.children) {
      const getChildren = (children: any[]): any[] => {
        return children.flatMap(c => [c, ...getChildren(c.children || [])]);
      };
      list.push(...getChildren(n.children));
    }
    return list;
  }).filter(n => n.type === "ACTIVITY" && n.metadata?.isFavorite) || [];

  const tabs = [
    { name: "Overview", path: `/projects/${id}`, active: location.pathname === `/projects/${id}` },
    { name: "Activities", path: `/projects/${id}/activities` },
    { name: "Logframe", path: `/projects/${id}/logframe` },
    { name: "Responsible", path: `/projects/${id}/responsible` },
    { name: "More", path: "#", hasSub: true },
  ];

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

  return (
    <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] animate-fade-in">
      {/* Top Thin Strap */}
      <div className="bg-primary h-1.5 shrink-0" />
      
      {/* Sub Header / Action Bar */}
      <div className="bg-white border-b border-gray-100 px-8 py-2.5 shrink-0 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => project && toggleFavorite.mutate(project)}
            className={cn(
              "transition-all duration-200 hover:scale-110 active:scale-95",
              project?.metadata?.isFavorite ? "text-yellow-400" : "text-gray-300 hover:text-yellow-400/60"
            )}
          >
             <Star size={20} fill={project?.metadata?.isFavorite ? "currentColor" : "none"} strokeWidth={project?.metadata?.isFavorite ? 2 : 1.5} />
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

        {/* Sub Header Tabs (Sentence Case) */}
        <nav className="flex items-center gap-8 self-end -mb-2.5">
           {tabs.map((tab) => (
             <Link
              key={tab.name}
              to={tab.path}
              className={cn(
                "text-[12px] font-medium transition-all pb-3 border-b-2 flex items-center gap-1.5",
                tab.active 
                  ? "text-primary border-primary" 
                  : "text-gray-400 border-transparent hover:text-gray-600"
              )}
             >
               {tab.name}
               {tab.hasSub && <ChevronDown size={14} className="opacity-40" />}
             </Link>
           ))}
        </nav>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - High Density Project info */}
        <aside className="w-72 border-r border-gray-200 bg-white overflow-y-auto scrollbar-thin flex flex-col">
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
                   <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#f0ad4e] text-white text-[9px] font-bold uppercase tracking-wider shadow-sm">
                     {project.status}
                   </span>
                 </div>
               </div>
               <div className="space-y-1.5">
                 <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Division unit</Label>
                 <div className="text-[13px] font-bold text-gray-800 flex items-center gap-2">
                   <Briefcase size={13} className="text-gray-300" />
                   {project.division || "HQ"}
                 </div>
               </div>
             </div>

             <div className="space-y-8 pt-2">
               <div className="space-y-1.5">
                 <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Budget</Label>
                 <div className="text-xl font-black text-primary flex items-center gap-1.5">
                   <span className="text-sm font-bold opacity-70">$</span>
                   {project.budget ? formatCurrency(project.budget).replace('$', '') : "0.00"}
                 </div>
               </div>
               <div className="space-y-1.5">
                 <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Main contact</Label>
                 <div className="text-[13px] font-semibold text-gray-700 flex items-center gap-2">
                   <User size={13} className="text-gray-300" />
                   {project.mainContact || "-"}
                 </div>
               </div>
               <div className="space-y-2">
                 <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Implementing partners</Label>
                 <div className="text-[13px] font-semibold text-gray-700 flex items-center gap-2">
                   <Users size={13} className="text-gray-300" />
                   {project.implementingPartners?.length ? project.implementingPartners.join(", ") : "None"}
                 </div>
               </div>
             </div>
           </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-12 space-y-16">
          {/* Favorite Activities */}
          <section className="space-y-6">
            <h2 className="text-[26px] font-light text-primary/80 tracking-tight">Favorite activities</h2>
            
            <div className="bg-white border border-gray-100 rounded-sm shadow-sm overflow-hidden min-h-[160px] flex flex-col">
               <div className="grid grid-cols-[1fr_160px_100px_100px] bg-gray-50/30 border-b border-gray-100">
                 <div className="px-8 py-3.5 text-[10px] uppercase tracking-widest font-bold text-gray-400">Activity</div>
                 <div className="px-8 py-3.5 text-[10px] uppercase tracking-widest font-bold text-gray-400 flex items-center gap-1.5">
                   Dates
                   <ChevronDown size={11} className="opacity-60" />
                 </div>
                 <div className="px-8 py-3.5 text-[10px] uppercase tracking-widest font-bold text-gray-400 text-right">Rate</div>
                 <div className="px-8 py-3.5" />
               </div>
               
               {favoriteActivities.length > 0 ? (
                 <div className="divide-y divide-gray-50">
                    {favoriteActivities.map(activity => (
                      <div key={activity.id} className="grid grid-cols-[1fr_160px_100px_100px] items-center hover:bg-gray-50/50 transition-colors group">
                        <div className="px-8 py-4 flex flex-col gap-1 min-w-0">
                           <span className="text-[13px] font-bold text-gray-800 truncate">{activity.title}</span>
                           <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{activity.code || "No Code"}</span>
                        </div>
                        <div className="px-8 py-4 text-[11px] font-bold text-gray-500 whitespace-nowrap">
                           {activity.metadata?.startDate || "No date set"}
                        </div>
                        <div className="px-8 py-4 text-right">
                           <span className="text-[11px] font-black text-primary">0%</span>
                        </div>
                        <div className="px-8 py-4 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                           <button 
                             onClick={() => toggleActivityFavorite.mutate(activity)}
                             className="text-yellow-400"
                           >
                             <Star size={14} fill="currentColor" />
                           </button>
                        </div>
                      </div>
                    ))}
                 </div>
               ) : (
                 <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-3">
                   <p className="text-gray-500 text-[13px] font-medium">You have not marked any of the activities as favorite.</p>
                 </div>
               )}
            </div>
          </section>

    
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
