import { useParams, Link, useLocation } from "react-router-dom";
import {
  Star,
  Pencil,
  ChevronDown,
  Plus,
  Loader2,
  AlertCircle,
  ArrowLeft,
  Calendar,
  DollarSign,
  User,
  Users,
  Settings,
  FileText,
  Layout,
  Briefcase
} from "lucide-react";
import { useProject } from "../hooks/useProjects";
import { formatDate, formatCurrency } from "../lib/utils";
import { cn } from "../lib/utils";
import { Button, buttonVariants } from "../components/ui/button";
import { Progress } from "../components/ui/progress";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { data: project, isLoading, isError, error } = useProject(id);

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
          className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-11 px-6 rounded-xl border-gray-200")}
        >
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full -m-6 bg-[#f8f9fa] animate-fade-in">
      {/* Top Banner / Header */}
      <div className="bg-[#5bc0de] h-1.5 shrink-0" />
      <div className="bg-white border-b border-gray-200 px-8 py-3 shrink-0 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button className="text-gray-300 hover:text-yellow-400 transition-colors">
             <Star size={22} />
          </button>
          <div className="flex items-center gap-2">
             <span className="text-xs font-mono font-bold text-gray-400 bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                {project.code}
             </span>
             <h1 className="text-2xl font-normal text-[#666]">
                {project.title}
             </h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-9 px-4 rounded-xl border-gray-200 text-gray-600 font-bold">
              <Settings size={14} className="mr-2" />
              Settings
            </Button>
            <Button variant="default" size="sm" className="h-9 px-4 rounded-xl shadow-md font-bold bg-[#5bc0de] hover:bg-[#46b8da]">
              <FileText size={14} className="mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Top Tabs */}
        <nav className="flex items-center gap-6">
           {tabs.map((tab) => (
             <Link
              key={tab.name}
              to={tab.path}
              className={cn(
                "text-[13px] font-medium transition-all pb-1 border-b-2 flex items-center gap-1",
                tab.active 
                  ? "text-[#5bc0de] border-[#5bc0de]" 
                  : "text-[#888] border-transparent hover:text-[#666]"
              )}
             >
               {tab.name}
               {tab.hasSub && <ChevronDown size={14} className="opacity-50" />}
             </Link>
           ))}
        </nav>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Project info */}
        <aside className="w-80 border-r border-gray-200 bg-white overflow-y-auto scrollbar-thin">
           <div className="divide-y divide-gray-100">
             <div className="p-6">
               <Label className="text-[11px] font-bold text-[#888] mb-2 block">Description</Label>
               <p className="text-sm text-gray-600 leading-relaxed font-medium whitespace-pre-wrap">
                 {project.description || "No description provided."}
               </p>
             </div>

             <div className="grid grid-cols-2 gap-8 p-6 bg-gray-50/30">
               <div className="space-y-1.5">
                 <Label className="text-[11px] font-bold text-[#888]">Start date</Label>
                 <div className="text-sm font-bold text-gray-700 flex items-center gap-2">
                   <Calendar size={14} className="text-gray-400" />
                   {formatDate(project.startDate)}
                 </div>
               </div>
               <div className="space-y-1.5">
                 <Label className="text-[11px] font-bold text-[#888]">End date</Label>
                 <div className="text-sm font-bold text-gray-700 flex items-center gap-2">
                   <Calendar size={14} className="text-gray-400" />
                   {formatDate(project.endDate)}
                 </div>
               </div>
               <div className="space-y-1.5">
                 <Label className="text-[11px] font-bold text-[#888]">Status</Label>
                 <div className="mt-1">
                 <span className="inline-flex w-fit px-3 py-1 rounded bg-[#f0ad4e] text-white text-[10px] font-bold shadow-sm">
                   {project.status}
                 </span>
                 </div>
               </div>
               <div className="space-y-1.5">
                 <Label className="text-[11px] font-bold text-[#888]">Division unit</Label>
                 <div className="text-sm font-bold text-gray-700 flex items-center gap-2">
                   <Briefcase size={14} className="text-gray-400" />
                   {project.division || "HQ"}
                 </div>
               </div>
             </div>

             <div className="grid grid-cols-1 gap-8 p-6 bg-white border-t border-gray-50">
               <div className="space-y-1.5">
                 <Label className="text-[11px] font-bold text-[#888]">Budget</Label>
                 <div className="text-lg font-black text-primary flex items-center gap-2">
                   <DollarSign size={18} />
                   {project.budget ? formatCurrency(project.budget) : "0"}
                 </div>
               </div>
               <div className="space-y-1.5">
                 <Label className="text-[11px] font-bold text-[#888]">Main contact</Label>
                 <div className="text-sm font-bold text-gray-700 flex items-center gap-2">
                   <User size={14} className="text-gray-400" />
                   {project.mainContact || "-"}
                 </div>
               </div>
               <div className="space-y-1.5">
                 <Label className="text-[11px] font-bold text-[#888]">Implementing partners</Label>
                 <div className="text-sm font-bold text-gray-700 flex items-center gap-2">
                   <Users size={14} className="text-gray-400" />
                   {project.implementingPartners?.length ? project.implementingPartners.join(", ") : "None"}
                 </div>
               </div>
             </div>
           </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-10 space-y-12">
          {/* Favorite Activities */}
          <section className="space-y-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
            <h2 className="text-2xl font-light text-[#5bc0de]">Favorite activities</h2>
            
            <div className="bg-white border border-gray-200 rounded shadow-sm overflow-hidden">
               <div className="grid grid-cols-[1fr_120px_100px_100px] bg-gray-50/50 border-b border-gray-100">
                 <div className="px-6 py-3 text-[11px] font-bold text-[#888]">Activity</div>
                 <div className="px-6 py-3 text-[11px] font-bold text-[#888] flex items-center gap-1">
                   Dates
                   <ChevronDown size={12} />
                 </div>
                 <div className="px-6 py-3 text-[11px] font-bold text-[#888]">Rate</div>
                 <div className="px-6 py-3 text-right" />
               </div>
               
               <div className="p-8 text-center bg-white space-y-2">
                 <p className="text-[#888] text-sm">You have not marked any of the activities as favorite.</p>
                 <p className="text-[#aaa] text-xs">
                   To learn how to mark an activity as favorite, please refer to <a href="#" className="text-blue-400 hover:underline">this article</a>.<br />
                   If you have not yet created activities, please refer to <a href="#" className="text-blue-400 hover:underline">this video tutorial</a> to learn how to create your first activity.
                 </p>
               </div>
            </div>
          </section>

          {/* Dashboard */}
          <section className="space-y-6 animate-slide-up" style={{ animationDelay: '200ms' }}>
             <div className="flex items-center justify-between">
                <h2 className="text-2xl font-light text-[#5bc0de]">Dashboard</h2>
                <div className="flex items-center gap-2">
                   <div className="flex items-center justify-end gap-2 pr-6">
                     <Button variant="ghost" size="sm" className="h-8 px-3 rounded-lg text-gray-400 hover:text-primary font-bold">
                       Details
                     </Button>
                     <Button variant="ghost" size="sm" className="h-8 px-3 rounded-lg text-gray-400 hover:text-primary font-bold">
                       Results
                     </Button>
                   </div>
                </div>
             </div>

             <div className="p-8 border-t border-gray-100 bg-gray-50/20 flex items-center justify-between">
                 <div className="flex gap-4">
                   <Button variant="outline" className="h-10 px-6 rounded-xl border-2 border-gray-200 text-gray-600 font-bold">
                     <FileText size={16} className="mr-2" />
                     Workplan report
                   </Button>
                   <Button variant="outline" className="h-10 px-6 rounded-xl border-2 border-gray-200 text-gray-600 font-bold">
                     <Layout size={16} className="mr-2" />
                     Gantt chart
                   </Button>
                 </div>
                 <Button variant="default" className="h-10 px-6 rounded-xl shadow-md font-bold bg-[#5bc0de] hover:bg-[#46b8da]">
                   <Plus size={16} className="mr-2" />
                   Add activity
                 </Button>
             </div>

             <div className="space-y-6">
                <h3 className="text-3xl font-bold text-[#666]">The Project dashboard is empty</h3>
                <div className="space-y-4 max-w-2xl">
                   <p className="text-[#888] text-sm font-medium">To add reports in the project dashboard, click the "Add report" button above.</p>
                   <p className="text-[#aaa] text-xs">
                     To add items to the dashboard, you must first create them using the Analytics module. See <a href="#" className="text-blue-400 hover:underline">video tutorials</a> that will help you create your first data visualization.
                   </p>
                </div>
             </div>
          </section>
        </main>
      </div>
    </div>
  );
}
