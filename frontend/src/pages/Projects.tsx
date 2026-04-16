import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Plus,
  Search,
  Filter,
  ArrowUpRight,
  BarChart3,
  Activity,
  Calendar,
  DollarSign,
  GitFork,
  Loader2,
  AlertCircle,
  Truck,
  Eye,
  Trash2,
  Layout,
  Pencil
} from "lucide-react";
import { formatCurrency, formatDate } from "../lib/utils";
import { useProjects, useDeleteProject } from "../hooks/useProjects";
import { cn } from "../lib/utils";
import { Button, buttonVariants } from "../components/ui/button";
import { Input } from "../components/ui/input";
import AddProjectDrawer from "../components/projects/AddProjectDrawer";

const STATUS_OPTIONS = ["Active", "In Design", "Archived"];

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Active: "bg-green-100 text-green-700 border-green-200",
    "In Design": "bg-blue-100 text-blue-700 border-blue-200",
    Archived: "bg-gray-100 text-gray-500 border-gray-200",
  };

  return (
    <span className={cn(
      "px-2.5 py-1 rounded-full text-[11px] font-semibold border",
      styles[status] || "bg-gray-100 text-gray-500"
    )}>
      {status}
    </span>
  );
}

function ProgressBar({ value }: { value: number }) {
  const color =
    value >= 75 ? "bg-success" : value >= 40 ? "bg-primary" : "bg-warning";
  return (
    <div className="w-full bg-gray-100 rounded-full h-1.5">
      <div className={`${color} h-1.5 rounded-full`} style={{ width: `${value}%` }} />
    </div>
  );
}

export default function Projects() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string | "All">("All");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState<any>(null);

  const { data: projects, isLoading, isError, error } = useProjects();
  const deleteProject = useDeleteProject();

  const filtered = (projects || []).filter((p) => {
    const matchSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "All" || p.status === filterStatus;
    return matchSearch && matchStatus;
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 className="text-primary animate-spin" size={32} />
        <p className="text-sm text-gray-500 font-medium">Loading projects...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-red-500">
        <AlertCircle size={32} />
        <p className="text-sm font-medium">Failed to load projects: {(error as any)?.message}</p>
        <button 
          onClick={() => window.location.reload()}
          className="mt-2 text-xs font-semibold bg-red-50 px-4 py-2 rounded-lg hover:bg-red-100"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Projects</h1>
          <p className="text-sm text-gray-500 mt-0.5">{projects?.length || 0} projects in your workspace</p>
        </div>
        <Button 
          onClick={() => { setProjectToEdit(null); setIsDrawerOpen(true); }}
          className="flex items-center gap-2 h-10 px-5 rounded-xl shadow-md transition-all font-semibold text-sm"
        >
          <Plus size={16} />
          Create project
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 max-w-md group">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" />
          <Input 
            type="text" 
            placeholder="Search projects..." 
            className="w-full pl-10 h-11 border-2 border-gray-100 rounded-xl focus:border-primary/30 transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 text-[11px] font-bold text-gray-400">
          <Layout size={14} />
          {projects?.length || 0} Total Projects
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="text-left text-[11px] font-semibold text-gray-400 px-5 py-3">Project</th>
                <th className="text-left text-[11px] font-semibold text-gray-400 px-4 py-3">Status</th>
                <th className="text-left text-[11px] font-semibold text-gray-400 px-4 py-3">Period</th>
                <th className="text-left text-[11px] font-semibold text-gray-400 px-4 py-3">Budget</th>
                <th className="text-left text-[11px] font-semibold text-gray-400 px-4 py-3">Progress</th>
                <th className="text-left text-[11px] font-semibold text-gray-400 px-4 py-3">Indicators</th>
                <th className="px-5 py-3 text-right"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((p) => (
                <tr 
                  key={p.id} 
                  onClick={() => navigate(`/projects/${p.id}`)}
                  className="group hover:bg-gray-50/50 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3.5">
                    <div>
                      <div className="text-[10px] font-mono text-gray-400 mb-0.5">{p.code}</div>
                      <div className="text-sm font-semibold text-gray-800 leading-snug">{p.title}</div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <Calendar size={11} />
                      <span>{formatDate(p.startDate)}</span>
                      <span className="text-gray-300">—</span>
                      <span>{formatDate(p.endDate)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1 text-xs font-medium text-gray-700">
                      <DollarSign size={11} className="text-gray-400" />
                      {p.budget ? formatCurrency(p.budget) : "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 min-w-[120px]">
                    <div className="flex items-center gap-2">
                      <ProgressBar value={0} />
                      <span className="text-xs font-semibold text-gray-600 whitespace-nowrap">0%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <BarChart3 size={11} className="text-primary" /> 0
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity size={11} className="text-outcome" /> 0
                      </span>
                    </div>
                  </td>
                   <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link 
                        to={`/projects/${p.id}`}
                        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-9 w-9 rounded-lg text-gray-400 hover:text-primary hover:bg-white transition-all shadow-sm p-0")}
                        title="View Details"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Eye size={16} />
                      </Link>
                      <Button 
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectToEdit(p);
                          setIsDrawerOpen(true);
                        }}
                        className="h-9 w-9 rounded-lg text-gray-400 hover:text-primary hover:bg-white transition-all shadow-sm p-0"
                        title="Edit Project"
                      >
                        <Pencil size={16} />
                      </Button>
                      <Button 
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Are you sure you want to delete "${p.title}"?`)) {
                             deleteProject.mutate(p.id);
                          }
                        }}
                        className="h-9 w-9 rounded-lg text-gray-400 hover:text-red-500 hover:bg-white transition-all shadow-sm p-0"
                        title="Delete Project"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-20 text-center text-gray-400 italic text-sm">
                    No projects found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddProjectDrawer 
        isOpen={isDrawerOpen} 
        onClose={() => { setIsDrawerOpen(false); setProjectToEdit(null); }} 
        project={projectToEdit}
      />
    </div>
  );
}

