import { useParams, Link, useNavigate } from "react-router-dom";
import { GitFork, Database, ArrowLeft, Loader2, AlertCircle, Search, ChevronRight, FolderKanban } from "lucide-react";
import LogframeTree from "../components/logframe/LogframeTree";
import { useProject, useProjects } from "../hooks/useProjects";
import { useLogframeTree } from "../hooks/useLogframe";
import { cn } from "../lib/utils";

// Shadcn UI
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Logframe() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: projects, isLoading: projectsLoading } = useProjects();
  const { data: project, isLoading: projectLoading } = useProject(id);
  const { data: tree, isLoading: treeLoading, isError, error } = useLogframeTree(id);

  if (projectsLoading || (id && (projectLoading || treeLoading))) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-gray-400">
        <Loader2 className="animate-spin" size={32} />
        <p className="text-sm font-medium">Loading logframe design...</p>
      </div>
    );
  }

  // If no ID is provided, show the redesign high-density project list
  if (!id) {
    return (
      <div className="max-w-6xl mx-auto py-10 space-y-8 animate-slide-up">
        <div className="flex items-center justify-between px-2">
          <div className="flex flex-col gap-1">
             <div className="text-[10px] font-bold text-gray-400 tracking-tight">Logical Frameworks</div>
             <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Projects Explorer</h1>
          </div>
          <div className="flex items-center gap-3">
             <div className="relative group">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#48c1cf] transition-colors" />
                <Input 
                   placeholder="Search projects..." 
                   className="pl-9 h-10 w-64 bg-white border-gray-100 rounded-xl focus:ring-[#48c1cf]/10 focus:border-[#48c1cf]/30 transition-all text-xs font-bold"
                />
             </div>
             <Button variant="outline" className="h-10 rounded-xl border-gray-100 text-[10px] font-bold gap-2 px-6">
                <FolderKanban size={14} /> All Projects
             </Button>
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden flex flex-col shadow-none">
          {/* List Header */}
          <div className="grid grid-cols-[120px_1fr_120px_100px] gap-0 px-0 h-11 items-center bg-gray-50/50 border-b border-gray-100 sticky top-0 z-10 select-none">
            <div className="px-6 text-[9.5px] font-bold text-gray-400 tracking-tight border-r border-gray-100/50 h-full flex items-center">Project code</div>
            <div className="px-6 text-[9.5px] font-bold text-gray-400 tracking-tight border-r border-gray-100/50 h-full flex items-center">Project title</div>
            <div className="px-6 text-center text-[9.5px] font-bold text-gray-400 tracking-tight border-r border-gray-100/50 h-full flex items-center justify-center">Status</div>
            <div className="px-6 text-right text-[9.5px] font-bold text-gray-400 tracking-tight h-full flex items-center justify-end">Actions</div>
          </div>

          <div className="divide-y divide-gray-50">
            {projects?.map((p) => (
              <div 
                key={p.id}
                onClick={() => navigate(`/projects/${p.id}/logframe`)}
                className="group grid grid-cols-[120px_1fr_120px_100px] gap-0 h-12 items-center hover:bg-[#48c1cf]/[0.03] transition-all cursor-pointer relative"
              >
                 <div className="px-6 h-full flex items-center border-r border-gray-50 group-hover:border-transparent">
                    <span className="text-[10px] font-mono font-bold text-[#48c1cf] bg-[#48c1cf]/5 px-2 py-0.5 rounded border border-[#48c1cf]/10">
                      {p.code}
                    </span>
                 </div>
                 <div className="px-6 h-full flex items-center border-r border-gray-50 group-hover:border-transparent">
                    <span className="text-xs font-black text-gray-700 tracking-tight group-hover:text-[#48c1cf] transition-colors">{p.title}</span>
                 </div>
                 <div className="px-6 h-full flex items-center justify-center border-r border-gray-50 group-hover:border-transparent">
                    <span className="text-[8px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded tracking-tight border border-emerald-100/50">
                      Active
                    </span>
                 </div>
                 <div className="px-6 h-full flex items-center justify-end">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 text-gray-400 flex items-center justify-center group-hover:bg-[#48c1cf] group-hover:text-white transition-all shadow-none">
                       <ChevronRight size={16} />
                    </div>
                 </div>
              </div>
            ))}
            {(!projects || projects.length === 0) && (
              <div className="py-20 text-center space-y-4">
                 <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto border border-gray-100">
                    <AlertCircle size={32} className="text-gray-200" />
                 </div>
                 <p className="text-sm font-black text-gray-400 tracking-tight">No projects found</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-center gap-6">
           <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-[9px] font-bold text-gray-400 tracking-tight leading-none">Healthy Flow</span>
           </div>
           <div className="flex items-center gap-2 opacity-40">
              <span className="w-2 h-2 rounded-full bg-orange-500" />
              <span className="text-[9px] font-bold text-gray-400 tracking-tight leading-none">Missing Indicators</span>
           </div>
           <div className="flex items-center gap-2 opacity-40">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-[9px] font-bold text-gray-400 tracking-tight leading-none">Past Deadline</span>
           </div>
        </div>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="flex flex-col items-center gap-4 text-red-500 py-32">
        <AlertCircle size={48} />
        <p className="text-sm font-bold">Failed to load logframe</p>
        <Link to="/projects/logframe" className="mt-4 text-xs font-bold bg-white px-6 py-2.5 rounded-full border border-red-100 hover:bg-white/80 transition-all">
          Back to Explorer
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to={`/projects/${project.id}`}
          className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-[#48c1cf] font-bold tracking-tight transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={3} />
          Project info
        </Link>
        <span className="text-gray-200">|</span>
        <div className="flex items-center gap-2 flex-1">
          <h1 className="text-base font-bold text-gray-800 truncate leading-none">{project.title}</h1>
          <span className="text-[10px] font-mono font-bold text-[#48c1cf] bg-[#48c1cf]/5 px-2 py-0.5 rounded border border-[#48c1cf]/10 tracking-tight">
            {project.code}
          </span>
        </div>
        {/* View toggle */}
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
          <Link
            to={`/projects/${project.id}/logframe`}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[9px] font-bold tracking-tight bg-white text-[#48c1cf] transition-all"
          >
            <GitFork size={12} strokeWidth={3} />
            Design
          </Link>
          <Link
            to={`/projects/${project.id}/data-entry`}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[9px] font-bold tracking-tight text-gray-400 hover:text-gray-700 transition-colors"
          >
            <Database size={12} strokeWidth={3} />
            Data entry
          </Link>
        </div>
      </div>

      {/* Logframe Tree */}
      {id && (
        <LogframeTree
          elements={tree || []}
          projectId={id}
          projectTitle={project.title}
        />
      )}
    </div>
  );
}
