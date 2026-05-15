import { useParams, Link, useNavigate } from "react-router-dom";
import { GitFork, Database, ArrowLeft, Loader2, AlertCircle, Plus, Pencil, Trash2, ChevronDown, Check, Search, ArrowUp } from "lucide-react";
import LogframeTree from "../components/logframe/LogframeTree";
import { useProject, useProjects, useDeleteProject } from "../hooks/useProjects";
import { useLogframeTree } from "../hooks/useLogframe";
import ProjectLayout from "../components/layout/ProjectLayout";
import { cn, formatDate, getApiErrorMessage } from "../lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "../hooks/useAuth";
import PermissionGate from "../components/auth/PermissionGate";
import { useState, useRef, useEffect } from "react";
import AddLogframeDialog from "../components/logframe/AddLogframeDialog";
import { useToast } from "../hooks/use-toast";
import { useSystemLists } from "../hooks/useSystemLists";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

// ── Dropdown component matching app style ─────────────────────────────────────
function DarkDropdown({
  label, value, onChange, options, searchable = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = options.filter(o => o.label.toLowerCase().includes(search.toLowerCase()));
  const current = options.find(o => o.value === value);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
      >
        {current?.label || label}
        <ChevronDown size={14} className="text-gray-400" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
          {searchable && (
            <div className="p-2 border-b border-gray-100">
              <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                <Search size={13} className="text-gray-400 shrink-0" />
                <input
                  autoFocus
                  className="bg-transparent text-gray-800 text-sm outline-none flex-1 placeholder:text-gray-400"
                  placeholder="Search..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>
          )}
          <div className="py-1 max-h-64 overflow-y-auto">
            {filtered.map(o => (
              <button
                key={o.value}
                onClick={() => { onChange(o.value); setOpen(false); setSearch(""); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-primary/5 transition-colors text-left"
              >
                <span className="w-4 shrink-0">
                  {o.value === value && <Check size={14} className="text-primary" />}
                </span>
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Logframe() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: projects, isLoading: projectsLoading } = useProjects();
  const { data: project, isLoading: projectLoading, isError: projectError } = useProject(id);
  const { data: tree, isLoading: treeLoading, isError: treeError } = useLogframeTree(id);
  const { toast } = useToast();
  const deleteProject = useDeleteProject();
  const { data: systemLists } = useSystemLists();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("Project");
  const [sortAsc, setSortAsc] = useState(true);

  const divisionOptions = [
    { value: "all", label: "All Divisions-org. units" },
    ...(systemLists?.find(l => l.name === "Division Units")?.items?.map((i: any) => ({ value: i.name, label: i.name })) || []),
  ];

  if (projectsLoading || (id && (projectLoading || treeLoading))) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-3 text-gray-400">
        <Loader2 className="animate-spin" size={32} />
        <p className="text-sm font-medium">Loading logframe design...</p>
      </div>
    );
  }

  // ── List view ──────────────────────────────────────────────────────────────
  if (!id) {
    const allProjects = projects || [];

    const projectOptions = [
      { value: "all", label: "All projects" },
      ...allProjects.map(p => ({ value: p.id, label: `${p.code} - ${p.title}` })),
    ];

    const typeOptions = [
      { value: "Project", label: "Project" },
      { value: "Global", label: "Global" },
    ];

    const filtered = allProjects
      .filter(p => {
        const matchDiv = divisionFilter === "all" || (p.divisions || []).includes(divisionFilter);
        const matchProject = projectFilter === "all" || p.id === projectFilter;
        const matchType = typeFilter === "Global"
          ? p.metadata?.isGlobal === true
          : !p.metadata?.isGlobal;
        return matchDiv && matchProject && matchType;
      })
      .sort((a, b) => {
        const cmp = a.title.localeCompare(b.title);
        return sortAsc ? cmp : -cmp;
      });

    return (
      <div className="animate-slide-up -m-6 flex flex-col min-h-screen bg-white">
        {/* Topbar */}
        <div className="flex items-center justify-between px-6 py-3 bg-gray-100 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-semibold text-gray-700">Logframes</h1>
            <button
              onClick={() => setDialogOpen(true)}
              className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-white hover:bg-primary/90 transition-colors"
            >
              <Plus size={13} strokeWidth={3} />
            </button>
          </div>
          <div className="flex items-center gap-6">
            <DarkDropdown
              label="All Divisions-org. units"
              value={divisionFilter}
              onChange={setDivisionFilter}
              options={divisionOptions}
              searchable
            />
            <DarkDropdown
              label="All projects"
              value={projectFilter}
              onChange={setProjectFilter}
              options={projectOptions}
              searchable
            />
            <DarkDropdown
              label="Project"
              value={typeFilter}
              onChange={setTypeFilter}
              options={typeOptions}
            />
          </div>
        </div>

        {/* Table */}
        <div className="flex-1">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-b border-gray-200 bg-gray-50/50">
                <TableHead className="px-6 py-3">
                  <button
                    className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider hover:text-gray-700 transition-colors"
                    onClick={() => setSortAsc(v => !v)}
                  >
                    Project
                    <ArrowUp size={11} className={cn("transition-transform", !sortAsc && "rotate-180")} />
                  </button>
                </TableHead>
                <TableHead className="px-4 py-3 w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(p => (
                <TableRow
                  key={p.id}
                  className="cursor-pointer hover:bg-gray-50 transition-colors group border-b border-gray-100"
                  onClick={() => navigate(`/projects/${p.id}/logframe`)}
                >
                  <TableCell className="px-6 py-3 text-sm text-gray-700">
                    <span className="text-gray-400 font-mono">{p.code}</span>
                    {"  "}{p.title}
                    {p.metadata?.isGlobal && (
                      <span className="ml-2 text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">Global</span>
                    )}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        className="p-1.5 text-gray-500 hover:text-gray-900 transition-colors"
                        onClick={() => navigate(`/projects/${p.id}/logframe`)}
                        title="Edit logframe"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        className="p-1.5 text-gray-500 hover:text-red-500 transition-colors"
                        title="Delete"
                        onClick={() => {
                          if (confirm(`Delete "${p.title}"? This cannot be undone.`)) {
                            deleteProject.mutate(p.id, {
                              onSuccess: () =>
                                toast({
                                  title: "Project deleted",
                                  description: `"${p.title}" was removed.`,
                                }),
                              onError: (err: unknown) =>
                                toast({
                                  title: "Failed to delete project",
                                  description: getApiErrorMessage(err),
                                  variant: "destructive",
                                }),
                            });
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={2} className="py-16 text-center text-gray-400 text-sm">
                    No logframes found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <AddLogframeDialog
          isOpen={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onCreated={(pid) => navigate(`/projects/${pid}/logframe`)}
        />
      </div>
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (projectError || treeError || !project) {
    return (
      <ProjectLayout projectId={id!}>
        <div className="flex flex-col items-center gap-4 text-red-500 py-32">
          <AlertCircle size={48} />
          <p className="text-sm font-bold">Failed to load logframe</p>
          <Link to="/projects/logframe" className="mt-4 text-xs font-bold bg-white px-6 py-2.5 rounded-full border border-red-100 hover:bg-white/80 transition-all">
            Back to Explorer
          </Link>
        </div>
      </ProjectLayout>
    );
  }

  // ── Logframe design view ───────────────────────────────────────────────────
  return (
    <ProjectLayout projectId={id!}>
      <div className="space-y-4 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
            <Link
              to={`/projects/${project.id}/logframe`}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[9px] font-bold tracking-tight bg-white text-primary shadow-sm transition-all"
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

        {id && (
          <LogframeTree
            elements={tree || []}
            projectId={id}
            projectTitle={project.title}
            customLevels={project.metadata?.logframeLevels}
          />
        )}
      </div>
    </ProjectLayout>
  );
}
