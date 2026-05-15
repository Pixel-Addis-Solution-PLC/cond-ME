import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  BarChart3,
  Loader2,
  AlertCircle,
  Trash2,
  Pencil
} from "lucide-react";
import { cn, formatCurrency, formatDate, getApiErrorMessage } from "../lib/utils";
import { useProjects, useDeleteProject } from "../hooks/useProjects";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import AddProjectDrawer from "../components/projects/AddProjectDrawer";
import PermissionGate from "../components/auth/PermissionGate";
import { useToast } from "../hooks/use-toast";
import type { Project } from "../types";

function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
    Active: "default",
    "In Design": "secondary",
    Archived: "outline",
  };

  return (
    <Badge variant={variants[status] || "outline"} className="capitalize">
      {status}
    </Badge>
  );
}

function ProgressBar({ value }: { value: number }) {
  const color =
    value >= 75 ? "bg-emerald-500" : value >= 40 ? "bg-primary" : "bg-amber-500";
  return (
    <div className="w-full bg-gray-100/80 rounded-full h-1.5 overflow-hidden">
      <div 
        className={cn(color, "h-full rounded-full transition-all duration-500")} 
        style={{ width: `${value}%` }} 
      />
    </div>
  );
}

export default function Projects() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);

  const { data: projects, isLoading, isError, error } = useProjects();
  const deleteProject = useDeleteProject();

  const filtered = (projects || []).filter((p) => {
    return p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase());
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
        <p className="text-sm font-medium">
          Failed to load projects:{" "}
          {error instanceof Error ? error.message : String(error ?? "Unknown error")}
        </p>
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
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Projects</h1>
          <p className="text-[13px] text-gray-500 mt-1 flex items-center gap-1.5 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            {projects?.length || 0} active projects in your workspace
          </p>
        </div>
        
        <div className="flex items-center gap-3 flex-1 max-w-2xl justify-end">
          <div className="relative flex-1 max-w-md group">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors z-10" />
            <Input 
              type="text" 
              placeholder="Search projects..." 
              className="w-full pl-10 h-10 border-gray-200 bg-white rounded-xl focus-visible:ring-2 focus-visible:ring-primary/20 transition-all placeholder:text-gray-400 font-medium text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <PermissionGate permission="projects.create">
            <Button 
              onClick={() => { setProjectToEdit(null); setIsDrawerOpen(true); }}
              className="flex items-center gap-2 h-10 px-5 rounded-xl shadow-md shadow-primary/10 transition-all font-bold text-sm active:scale-95 shrink-0"
            >
              <Plus size={16} strokeWidth={3} />
              New Project
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <Table className="border-collapse">
          <TableHeader>
            <TableRow className="hover:bg-transparent bg-gray-50/50">
              <TableHead className="w-[320px] px-6 py-2.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Project Info</TableHead>
              <TableHead className="px-4 py-2.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Status</TableHead>
              <TableHead className="px-4 py-2.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Duration</TableHead>
              <TableHead className="px-4 py-2.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider text-right">Budget</TableHead>
              <TableHead className="px-4 py-2.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Progress</TableHead>
              <TableHead className="px-4 py-2.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider">Stats</TableHead>
              <TableHead className="w-[80px] px-4 py-2.5 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((p) => (
              <TableRow 
                key={p.id} 
                onClick={() => navigate(`/projects/${p.id}`)}
                className="group cursor-pointer border-b border-gray-100 hover:bg-gray-50/50 transition-colors"
              >
                <TableCell className="px-6 py-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                      <span className="text-[12px] font-bold text-gray-500 uppercase">
                        {p.title.substring(0, 2)}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-tight mb-0.5">{p.code}</div>
                      <div className="text-[13px] font-bold text-gray-900 group-hover:text-primary transition-colors leading-snug break-words">{p.title}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-2">
                  <StatusBadge status={p.status} />
                </TableCell>
                <TableCell className="px-4 py-2">
                  <div className="flex flex-col gap-0.5">
                    <div className="text-[12px] font-bold text-gray-700">
                      {formatDate(p.startDate)}
                    </div>
                    <div className="text-[10px] font-medium text-gray-400">
                      to {formatDate(p.endDate)}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-2 text-right">
                  <div className="text-[13px] font-bold text-gray-900">
                    {p.budget ? formatCurrency(p.budget) : "—"}
                  </div>
                  <div className="text-[10px] font-medium text-gray-400 uppercase">USD</div>
                </TableCell>
                <TableCell className="px-4 py-2 min-w-[140px]">
                  {(() => {
                    const progress = p.progress ?? 0;
                    return (
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <ProgressBar value={progress} />
                        </div>
                        <span className="text-[12px] font-bold text-gray-600 tabular-nums">{progress}%</span>
                      </div>
                    );
                  })()}
                </TableCell>
                <TableCell className="px-4 py-2">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5" title="Indicators">
                      <BarChart3 size={13} className="text-primary" />
                      <span className="text-[12px] font-bold text-gray-600">{p.indicatorCount ?? 0}</span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-2 text-right">
                  <div className="flex items-center justify-end gap-1 transition-all">
                    <PermissionGate permission="projects.edit">
                      <Button 
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectToEdit(p);
                          setIsDrawerOpen(true);
                        }}
                        className="h-7 w-7 rounded-md text-gray-400 hover:text-primary hover:bg-primary/5"
                      >
                        <Pencil size={14} />
                      </Button>
                    </PermissionGate>
                    <PermissionGate permission="projects.delete">
                      <Button 
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm(`Delete project "${p.title}"? This cannot be undone.`)) {
                             deleteProject.mutate(p.id, {
                               onSuccess: () => {
                                 toast({
                                   title: "Project deleted",
                                   description: `"${p.title}" was removed.`,
                                 });
                               },
                               onError: (err: unknown) => {
                                 toast({
                                   title: "Failed to delete project",
                                   description: getApiErrorMessage(err),
                                   variant: "destructive",
                                 });
                               },
                             });
                          }
                        }}
                        className="h-7 w-7 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                      </Button>
                    </PermissionGate>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="px-6 py-24 text-center">
                  <div className="flex flex-col items-center gap-3 max-w-xs mx-auto">
                    <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center text-gray-300">
                      <Search size={24} />
                    </div>
                    <h3 className="text-sm font-bold text-gray-900">No projects found</h3>
                    <p className="text-xs text-gray-500 leading-relaxed">
                      Try adjusting your search or filters to find what you're looking for.
                    </p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setSearch("")}
                      className="mt-2 rounded-xl text-xs font-bold"
                    >
                      Clear search
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        
        <div className="bg-gray-50/50 px-6 py-4 border-t border-gray-50 flex items-center justify-between">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
            Showing {filtered.length} of {projects?.length || 0} projects
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 rounded-lg text-[11px] font-bold text-gray-500 disabled:opacity-30 px-4" disabled>Previous</Button>
            <Button variant="outline" size="sm" className="h-8 rounded-lg text-[11px] font-bold text-gray-500 disabled:opacity-30 px-4" disabled>Next</Button>
          </div>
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

