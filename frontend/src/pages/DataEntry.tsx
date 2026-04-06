import { useParams, Link } from "react-router-dom";
import { GitFork, Loader2, AlertCircle, ChevronDown, Plus } from "lucide-react";
import DataEntryMatrix from "../components/data-entry/DataEntryMatrix";
import { useProject } from "../hooks/useProjects";
import { useIndicators } from "../hooks/useIndicators";
import { Button, buttonVariants } from "../components/ui/button";
import { cn } from "../lib/utils";

export default function DataEntry() {
  const { id } = useParams<{ id: string }>();
  const { data: project, isLoading: projectLoading } = useProject(id);
  const { data: indicators, isLoading: indicatorsLoading, isError, error } = useIndicators(id);

  if (projectLoading || indicatorsLoading) {
    return (
      <div className="flex flex-col items-center gap-4 text-gray-400 py-32">
        <Loader2 className="animate-spin" size={48} />
        <p className="text-sm font-bold">Loading indicators...</p>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="flex flex-col items-center gap-4 text-red-500 max-w-md text-center py-32 mx-auto">
        <AlertCircle size={48} />
        <p className="text-sm font-bold">Failed to load data entry</p>
        <p className="text-xs text-red-400">{(error as any)?.message || "Project not found"}</p>
        <Link 
          to="/projects" 
          className={cn(buttonVariants({ variant: "outline" }), "mt-4 h-11 px-8 rounded-xl border-2 border-gray-100 shadow-sm font-bold")}
        >
          Return to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Top Navigation */}
      <div className="flex items-center justify-between border-b border-gray-100 -mx-6 px-6 pb-2">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-light text-gray-500">Logframe</h1>
          <button className="w-8 h-8 rounded-full bg-[#5bc0de] text-white flex items-center justify-center hover:bg-[#46b8da] transition-all">
            <GitFork size={16} />
          </button>
        </div>

        <div className="flex items-center gap-8">
          <div className="flex items-center gap-1 text-sm font-medium text-gray-500 cursor-pointer hover:text-gray-700">
            All activities <ChevronDown size={14} />
          </div>
          <div className="flex items-center gap-6">
            <Link 
              to={`/projects/${project.id}/logframe`}
              className="text-sm font-semibold text-gray-500 hover:text-gray-700"
            >
              Logframe design
            </Link>
            <Link 
              to={`/projects/${project.id}/data-entry`}
              className="text-sm font-semibold text-[#5bc0de] border-b-2 border-[#5bc0de] pb-1"
            >
              Data entry
            </Link>
          </div>
        </div>
      </div>

      {/* Project Info & Import */}
      <div className="flex items-center justify-between">
        <div>
           <div className="text-[11px] font-bold text-gray-400">Project</div>
           <div className="text-sm font-bold text-gray-600">{project.code} - {project.title}</div>
        </div>
        <Button variant="outline" className="h-9 px-4 rounded-xl border-2 border-[#5bc0de] text-[#5bc0de] font-bold transition-all shadow-sm">
           <Plus size={16} strokeWidth={2.5} />
           New record
        </Button>
      </div>

      {/* Toolbar Controls */}
      <div className="flex items-center justify-end gap-6 text-[11px]">
        <Button variant="outline" className="h-9 px-4 rounded-xl border border-[#5bc0de] text-[#5bc0de] font-bold bg-white shadow-sm">
          <div className="w-4 h-4 rounded-full border-2 border-[#5bc0de] flex items-center justify-center">
             <div className="w-1.5 h-1.5 rounded-full bg-[#5bc0de]" />
          </div>
          Customize columns
          <ChevronDown size={12} />
        </Button>
        <label className="flex items-center gap-2 text-gray-600 font-medium cursor-pointer">
          <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-[#5bc0de] focus:ring-[#5bc0de]" />
          Group by Goal, Outcome, Output, Activity
        </label>
      </div>

      {/* Matrix */}
      <DataEntryMatrix indicators={indicators || []} projectId={id!} />
    </div>
  );
}
