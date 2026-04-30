import { useState } from "react";
import { X, Plus, Trash2, Loader2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProjects, useCreateProject, useUpdateProject } from "../../hooks/useProjects";
import { useSystemLists } from "../../hooks/useSystemLists";
import { useToast } from "../../hooks/use-toast";
import { cn } from "../../lib/utils";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (projectId: string) => void;
}

const DEFAULT_LEVELS = ["Goal", "Outcome", "Output"];

export default function AddLogframeDialog({ isOpen, onClose, onCreated }: Props) {
  const { toast } = useToast();
  const { data: projects } = useProjects();
  const { data: systemLists } = useSystemLists();
  const divisionOptions = systemLists?.find(l => l.name === "Division Units")?.items?.map((i: any) => i.name) || [];
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();

  const [type, setType] = useState<"Project" | "Global">("Project");
  const [projectId, setProjectId] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [showProjectList, setShowProjectList] = useState(false);
  const [customizeLevels, setCustomizeLevels] = useState(false);
  const [levels, setLevels] = useState([...DEFAULT_LEVELS]);
  const [customizeIndicators, setCustomizeIndicators] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalTitle, setGlobalTitle] = useState("");
  const [globalDivision, setGlobalDivision] = useState("");

  if (!isOpen) return null;

  const filteredProjects = (projects || []).filter(p =>
    `${p.code} ${p.title}`.toLowerCase().includes(projectSearch.toLowerCase())
  );
  const selectedProject = projects?.find(p => p.id === projectId);

  function validate() {
    const e: Record<string, string> = {};
    if (type === "Project" && !projectId) e.project = "This field is required";
    if (type === "Global" && !globalTitle.trim()) e.globalTitle = "Title is required";
    if (type === "Global" && !globalDivision.trim()) e.globalDivision = "This field is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;

    const logframeLevels = customizeLevels ? levels.filter(l => l.trim()) : DEFAULT_LEVELS;

    if (type === "Project") {
      // Save custom levels to the existing project's metadata
      if (customizeLevels) {
        await updateProject.mutateAsync({
          id: projectId,
          metadata: {
            ...(selectedProject?.metadata || {}),
            logframeLevels,
            customizeIndicatorLabels: customizeIndicators,
          },
        });
      }
      onCreated?.(projectId);
      onClose();
      return;
    }

    // Global — create a new project
    try {
      const code = `GLOBAL-${globalDivision.toUpperCase().replace(/\s+/g, "-")}`;
      const result = await createProject.mutateAsync({
        code,
        title: globalTitle,
        startDate: new Date().toISOString().slice(0, 10) as any,
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10) as any,
        status: "Active",
        divisions: [globalDivision],
        metadata: {
          isGlobal: true,
          logframeLevels,
          customizeIndicatorLabels: customizeIndicators,
        },
      } as any);
      toast({ title: "Global logframe created" });
      onCreated?.(result.id);
      onClose();
    } catch (err: any) {
      toast({ title: err.response?.data?.message || "Failed to create", variant: "destructive" });
    }
  }

  const busy = createProject.isPending || updateProject.isPending;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      {/* Right-side sheet */}
      <div className="fixed right-0 top-0 bottom-0 w-[480px] max-w-full bg-white z-50 shadow-2xl flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="flex items-stretch border-b border-gray-100 shrink-0">
          <button
            onClick={onClose}
            className="w-14 bg-primary flex items-center justify-center text-white hover:bg-primary/90 transition-colors shrink-0"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
          <div className="flex flex-col justify-center px-6 py-4">
            <h2 className="text-lg font-bold text-primary tracking-tight">Add a new logframe</h2>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Type */}
          <div className="space-y-1.5">
            <Label className="text-sm font-semibold text-gray-700">
              Type <span className="text-red-500">*</span>
            </Label>
            <Select value={type} onValueChange={(v) => { setType(v as any); setProjectId(""); setErrors({}); }}>
              <SelectTrigger className="h-11 border border-gray-200 rounded-lg bg-gray-50/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Project">Project</SelectItem>
                <SelectItem value="Global">Global</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Project selector */}
          {type === "Project" && (
            <div className="space-y-1.5 relative">
              <Label className="text-sm font-semibold text-gray-700">
                Project <span className="text-red-500">*</span>
              </Label>
              <div
                className={cn(
                  "min-h-[44px] border rounded-lg flex items-center px-3 cursor-text bg-gray-50/50",
                  errors.project ? "border-red-400" : "border-gray-200 focus-within:border-primary"
                )}
                onClick={() => { setShowProjectList(true); }}
              >
                {selectedProject ? (
                  <span className="text-sm text-gray-800 flex-1">
                    {selectedProject.code} - {selectedProject.title}
                  </span>
                ) : (
                  <input
                    className="flex-1 outline-none text-sm bg-transparent placeholder:text-gray-400"
                    value={projectSearch}
                    onChange={e => { setProjectSearch(e.target.value); setShowProjectList(true); }}
                    onFocus={() => setShowProjectList(true)}
                    placeholder="Search project..."
                  />
                )}
                {selectedProject && (
                  <button onClick={(e) => { e.stopPropagation(); setProjectId(""); setProjectSearch(""); }} className="text-gray-400 hover:text-gray-600 ml-2">
                    <X size={14} />
                  </button>
                )}
                <svg className="ml-2 text-gray-400 shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
              </div>
              {errors.project && <p className="text-xs text-red-500">⚠ {errors.project}</p>}
              {showProjectList && !selectedProject && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-10 max-h-52 overflow-y-auto">
                  {filteredProjects.map(p => (
                    <div
                      key={p.id}
                      className="px-4 py-2.5 text-sm cursor-pointer hover:bg-primary/5 transition-colors text-gray-700"
                      onMouseDown={() => { setProjectId(p.id); setProjectSearch(""); setShowProjectList(false); }}
                    >
                      {p.code} - {p.title}
                    </div>
                  ))}
                  {filteredProjects.length === 0 && (
                    <div className="px-4 py-3 text-sm text-gray-400">No projects found</div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Global fields */}
          {type === "Global" && (
            <>
              <div className="space-y-1.5">
                <Label className="text-sm font-semibold text-gray-700">
                  Division-org. unit <span className="text-red-500">*</span>
                </Label>
                <Select value={globalDivision} onValueChange={setGlobalDivision}>
                  <SelectTrigger className={cn("h-11 border rounded-lg bg-gray-50/50", errors.globalDivision ? "border-red-400" : "border-gray-200")}>
                    <SelectValue placeholder="Select division..." />
                  </SelectTrigger>
                  <SelectContent>
                    {divisionOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.globalDivision && <p className="text-xs text-red-500">⚠ {errors.globalDivision}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-semibold text-gray-700">Title <span className="text-red-500">*</span></Label>
                <Input value={globalTitle} onChange={e => setGlobalTitle(e.target.value)}
                  placeholder="Global logframe title"
                  className={cn("h-11 border rounded-lg bg-gray-50/50", errors.globalTitle ? "border-red-400" : "border-gray-200")} />
                {errors.globalTitle && <p className="text-xs text-red-500">⚠ {errors.globalTitle}</p>}
              </div>
            </>
          )}

          {/* Customize logframe levels */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setCustomizeLevels(v => !v)}>
              <div className={cn(
                "w-4 h-4 rounded border-2 flex items-center justify-center transition-all shrink-0",
                customizeLevels ? "bg-primary border-primary" : "border-gray-300"
              )}>
                {customizeLevels && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
              </div>
              <span className={cn("text-sm font-semibold", customizeLevels ? "text-primary" : "text-gray-700")}>
                Customize logframe levels
              </span>
            </div>

            {customizeLevels && (
              <div className="space-y-2 pl-6">
                {levels.map((level, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      className="flex-1 border-b border-primary/40 focus:border-primary outline-none text-sm text-primary py-1 bg-transparent"
                      value={level}
                      onChange={e => {
                        const next = [...levels];
                        next[i] = e.target.value;
                        setLevels(next);
                      }}
                    />
                    <button onClick={() => setLevels(levels.filter((_, idx) => idx !== i))}
                      className="text-gray-300 hover:text-red-400 transition-colors p-1">
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => setLevels([...levels, ""])}
                  className="flex items-center gap-1 text-xs font-bold text-primary/70 hover:text-primary transition-colors mt-2"
                >
                  <Plus size={12} /> ADD
                </button>
                <p className="text-[11px] text-gray-400 leading-relaxed mt-2">
                  Enable this option to adapt the logframe level labels to your context. This allows you to use custom terminology while keeping the logical framework structure.
                </p>
              </div>
            )}
          </div>

          {/* Customize indicator labels */}
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setCustomizeIndicators(v => !v)}>
              <div className={cn(
                "w-4 h-4 rounded border-2 flex items-center justify-center transition-all shrink-0",
                customizeIndicators ? "bg-primary border-primary" : "border-gray-300"
              )}>
                {customizeIndicators && <svg width="8" height="6" viewBox="0 0 8 6" fill="none"><path d="M1 3L3 5L7 1" stroke="white" strokeWidth="1.5" strokeLinecap="round"/></svg>}
              </div>
              <span className={cn("text-sm font-semibold", customizeIndicators ? "text-primary" : "text-gray-700")}>
                Customize indicator labels individually
              </span>
            </div>
            {customizeIndicators && (
              <p className="text-[11px] text-gray-400 leading-relaxed pl-6">
                Enable this option to customize the label used for each indicator individually. This allows you to apply different terminology per indicator without affecting the logframe level structure.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 flex justify-center shrink-0">
          <button
            onClick={handleSave}
            disabled={busy}
            className="px-12 py-2.5 rounded-full border-2 border-primary text-primary text-sm font-bold hover:bg-primary hover:text-white transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            SAVE
          </button>
        </div>
      </div>
    </>
  );
}
