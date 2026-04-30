import { useState, useEffect, useRef } from "react";
import { Save, Loader2, Folder, Plus, Trash2, X } from "lucide-react";
import { cn } from "../../lib/utils";
import { useCreateProject, useUpdateProject } from "../../hooks/useProjects";
import { useSystemLists } from "../../hooks/useSystemLists";
import { useToast } from "../../hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface AddProjectDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  project?: any;
}

// Simple multi-select tag input from a list of options
function MultiSelect({
  label, options, selected, onChange, loading,
}: { label: string; options: string[]; selected: string[]; onChange: (v: string[]) => void; loading?: boolean }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const filtered = options.filter(o => o.toLowerCase().includes(search.toLowerCase()) && !selected.includes(o));

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="space-y-2" ref={containerRef}>
      <Label className="text-[11px] font-bold text-gray-400">{label}</Label>
      <div
        className="min-h-[44px] border-2 border-gray-100 rounded-xl px-3 py-2 flex flex-wrap gap-1.5 cursor-text focus-within:border-primary/30 transition-all bg-white"
        onClick={() => setOpen(true)}
      >
        {selected.map(s => (
          <span key={s} className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-semibold px-2 py-0.5 rounded-md">
            {s}
            <button type="button" onClick={(e) => { e.stopPropagation(); onChange(selected.filter(x => x !== s)); }}>
              <X size={11} />
            </button>
          </span>
        ))}
        <input
          className="flex-1 min-w-[80px] text-sm outline-none bg-transparent placeholder:text-gray-400 font-medium"
          placeholder={loading ? "Loading..." : selected.length === 0 ? "Search..." : ""}
          value={search}
          onChange={e => { setSearch(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          disabled={loading}
        />
      </div>
      {open && !loading && (
        filtered.length > 0 ? (
          <div className="border border-gray-100 rounded-xl shadow-lg bg-white max-h-48 overflow-y-auto z-50 relative">
            {filtered.map(o => (
              <div key={o}
                className="px-4 py-2.5 text-sm text-gray-700 hover:bg-primary/5 cursor-pointer font-medium"
                onMouseDown={e => { e.preventDefault(); onChange([...selected, o]); setSearch(""); }}
              >
                {o}
              </div>
            ))}
          </div>
        ) : options.length === 0 ? (
          <div className="border border-gray-100 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-700 font-medium">
            No options found. Run the seeder to populate this list.
          </div>
        ) : null
      )}
    </div>
  );
}

export default function AddProjectDrawer({ isOpen, onClose, onSuccess, project }: AddProjectDrawerProps) {
  const { toast } = useToast();
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject();
  const isPending = createMutation.isPending || updateMutation.isPending;
  const { data: systemLists, isLoading: listsLoading } = useSystemLists();

  // Extract options from system lists — case-insensitive name match
  const getListItems = (name: string) => {
    const list = systemLists?.find(l => l.name.toLowerCase() === name.toLowerCase());
    return list?.items?.map((i: any) => i.name) ?? [];
  };

  const donorOptions = getListItems("Donors");
  const sectorOptions = getListItems("Sectors");
  const partnerOptions = getListItems("Implementing Partners");
  const divisionOptions = getListItems("Division Units");

  const [formData, setFormData] = useState({
    code: "", title: "", description: "",
    startDate: "", endDate: "", status: "In Design",
    divisions: [] as string[], budget: "", mainContact: "",
    latitude: "", longitude: "",
    donors: [] as string[],
    sectors: [] as string[],
    implementingPartners: [] as string[],
    locations: [] as Array<{ region: string; city: string; woreda: string; kebele: string }>,
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (project) {
        setFormData({
          code: project.code || "",
          title: project.title || "",
          description: project.description || "",
          startDate: project.startDate ? new Date(project.startDate).toISOString().split("T")[0] : "",
          endDate: project.endDate ? new Date(project.endDate).toISOString().split("T")[0] : "",
          status: project.status || "In Design",
          divisions: project.divisions || [],
          budget: project.budget != null ? project.budget.toString() : "",
          mainContact: project.mainContact || "",
          latitude: project.latitude != null ? project.latitude.toString() : "",
          longitude: project.longitude != null ? project.longitude.toString() : "",
          donors: project.donors || [],
          sectors: project.sectors || [],
          implementingPartners: project.implementingPartners || [],
          locations: project.locations || [],
        });
        setPhotoPreview(project.photo || null);
        setPhotoFile(null);
      } else {
        setFormData({
          code: "", title: "", description: "",
          startDate: "", endDate: "", status: "In Design",
          divisions: [], budget: "", mainContact: "",
          latitude: "", longitude: "",
          donors: [], sectors: [], implementingPartners: [], locations: [],
        });
        setPhotoFile(null);
        setPhotoPreview(null);
      }
      setErrors({});
    }
  }, [isOpen, project]);

  const set = (k: string, v: any) => setFormData(f => ({ ...f, [k]: v }));

  const addLocation = () => set("locations", [...formData.locations, { region: "", city: "", woreda: "", kebele: "" }]);
  const removeLocation = (i: number) => set("locations", formData.locations.filter((_, idx) => idx !== i));
  const updateLocation = (i: number, field: string, value: string) => {
    const locs = [...formData.locations];
    locs[i] = { ...locs[i], [field]: value };
    set("locations", locs);
  };

  const handleSubmit = async () => {
    const newErrors: Record<string, string> = {};
    if (!formData.code) newErrors.code = "Required";
    if (!formData.title) newErrors.title = "Required";
    if (!formData.startDate) newErrors.startDate = "Required";
    if (!formData.endDate) newErrors.endDate = "Required";
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    const payload = {
      ...formData,
      budget: formData.budget ? parseFloat(formData.budget) : undefined,
      latitude: formData.latitude ? parseFloat(formData.latitude) : undefined,
      longitude: formData.longitude ? parseFloat(formData.longitude) : undefined,
    };

    const handlers = {
      onSuccess: async (saved: any) => {
        // Upload photo if selected
        if (photoFile) {
          const fd = new FormData();
          fd.append("file", photoFile);
          fd.append("projectId", saved.id);
          try {
            const { data: att } = await import("../../lib/api").then(m => m.default.post("/attachments/upload", fd, { headers: { "Content-Type": "multipart/form-data" } }));
            // Save photo URL back to project
            await import("../../lib/api").then(m => m.default.put(`/projects/${saved.id}`, { photo: att.url }));
          } catch { /* non-blocking */ }
        }
        onSuccess?.(); onClose();
      },
      onError: (err: any) => toast({ title: err.response?.data?.message || "Failed to save project", variant: "destructive" }),
    };

    if (project) {
      updateMutation.mutate({ id: project.id, ...payload }, handlers);
    } else {
      createMutation.mutate(payload as any, handlers);
    }
  };

  const inputCls = "h-11 border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 focus:border-primary/30 transition-all";

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[800px] border-l border-gray-100 flex flex-col h-full bg-white">
        <SheetHeader className="px-8 pt-8 pb-4 bg-white border-b border-gray-50 flex-row items-center gap-4 space-y-0">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <Folder size={24} />
          </div>
          <div className="flex-1">
            <SheetTitle className="text-[10px] text-gray-400 font-bold mt-1">Workspace project details</SheetTitle>
            <h2 className="text-xl font-bold text-primary tracking-tight">{project ? "Edit project" : "Create new project"}</h2>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-5 scrollbar-thin">

          {/* Code */}
          <div className="space-y-2">
            <Label className="text-[11px] font-bold text-gray-400">Code or acronym *</Label>
            <Input placeholder="e.g. PROJ-001" value={formData.code}
              onChange={e => set("code", e.target.value)}
              className={cn(inputCls, errors.code && "border-red-200")} />
            {errors.code && <p className="text-[10px] text-red-500 font-bold">⚠️ {errors.code}</p>}
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label className="text-[11px] font-bold text-gray-400">Title *</Label>
            <Textarea placeholder="Integrated rural development program..." value={formData.title}
              onChange={e => set("title", e.target.value)}
              className={cn("min-h-[80px] border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 focus:border-primary/30 resize-none", errors.title && "border-red-200")} />
            {errors.title && <p className="text-[10px] text-red-500 font-bold">⚠️ {errors.title}</p>}
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-gray-400">Start date *</Label>
              <Input type="date" value={formData.startDate} onChange={e => set("startDate", e.target.value)}
                className={cn(inputCls, errors.startDate && "border-red-200")} />
            </div>
            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-gray-400">End date *</Label>
              <Input type="date" value={formData.endDate} onChange={e => set("endDate", e.target.value)}
                className={cn(inputCls, errors.endDate && "border-red-200")} />
            </div>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <Label className="text-[11px] font-bold text-gray-400">Status</Label>
            <Select value={formData.status} onValueChange={v => set("status", v)}>
              <SelectTrigger className={inputCls}><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="In Design">In Design</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Division-org. unit */}
          <MultiSelect label="Division-org. unit" options={divisionOptions} selected={formData.divisions}
            onChange={v => set("divisions", v)} loading={listsLoading} />

          {/* Photo */}
          <div className="space-y-2">
            <Label className="text-[11px] font-bold text-gray-400">Photo</Label>
            <p className="text-[10px] text-gray-400">Maximum file size is 32 MB</p>
            {photoPreview && (
              <div className="relative w-full h-32 rounded-xl overflow-hidden border-2 border-gray-100">
                <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                <button type="button"
                  onClick={() => { setPhotoFile(null); setPhotoPreview(null); }}
                  className="absolute top-2 right-2 bg-white/80 rounded-full p-1 text-gray-500 hover:text-red-500 transition-colors">
                  <X size={14} />
                </button>
              </div>
            )}
            <label className="cursor-pointer">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border-2 border-primary text-primary text-xs font-bold hover:bg-primary/5 transition-colors">
                SELECT FILE
              </div>
              <input type="file" accept="image/*" className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setPhotoFile(f);
                  setPhotoPreview(URL.createObjectURL(f));
                }} />
            </label>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label className="text-[11px] font-bold text-gray-400">Description</Label>
            <Textarea placeholder="Brief description..." value={formData.description}
              onChange={e => set("description", e.target.value)}
              className="min-h-[80px] border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 focus:border-primary/30 resize-none" />
          </div>

          {/* Locations */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Locations</Label>
              <Button type="button" variant="outline" size="sm" onClick={addLocation}
                className="h-8 text-[10px] font-bold border-primary/20 text-primary hover:bg-primary/5 rounded-lg">
                <Plus size={13} className="mr-1" /> Add
              </Button>
            </div>
            {formData.locations.length === 0 ? (
              <div className="py-6 border-2 border-dashed border-gray-100 rounded-xl text-center text-gray-400 text-xs font-medium">
                No location selected
              </div>
            ) : (
              formData.locations.map((loc, i) => (
                <div key={i} className="p-4 border-2 border-gray-100 rounded-xl bg-gray-50/30 space-y-3 relative">
                  <button type="button" onClick={() => removeLocation(i)}
                    className="absolute top-3 right-3 text-gray-300 hover:text-red-400 transition-colors">
                    <Trash2 size={14} />
                  </button>
                  <div className="grid grid-cols-4 gap-2">
                    {(["region", "city", "woreda", "kebele"] as const).map(field => (
                      <div key={field} className="space-y-1">
                        <Label className="text-[10px] font-bold text-gray-400 capitalize">{field}</Label>
                        <Input value={loc[field]} onChange={e => updateLocation(i, field, e.target.value)}
                          placeholder={field === "region" ? "Amhara" : field === "city" ? "Bahir Dar" : field === "woreda" ? "Woreda" : "Kebele"}
                          className="h-9 border-2 border-gray-100 rounded-lg text-xs font-medium focus:border-primary/30" />
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Donors */}
          <MultiSelect label="Donors" options={donorOptions} selected={formData.donors}
            onChange={v => set("donors", v)} loading={listsLoading} />

          {/* Sectors */}
          <MultiSelect label="Sectors" options={sectorOptions} selected={formData.sectors}
            onChange={v => set("sectors", v)} loading={listsLoading} />

          {/* Coordinates */}
          <div className="space-y-2">
            <Label className="text-[11px] font-bold text-gray-400">Coordinates</Label>
            <div className="grid grid-cols-2 gap-4">
              <Input placeholder="Latitude" type="number" value={formData.latitude}
                onChange={e => set("latitude", e.target.value)} className={inputCls} />
              <Input placeholder="Longitude" type="number" value={formData.longitude}
                onChange={e => set("longitude", e.target.value)} className={inputCls} />
            </div>
          </div>

          {/* Budget */}
          <div className="space-y-2">
            <Label className="text-[11px] font-bold text-gray-400">Budget</Label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">$</span>
              <Input type="number" placeholder="0.00" value={formData.budget}
                onChange={e => set("budget", e.target.value)}
                className={cn(inputCls, "pl-8")} />
            </div>
          </div>

          {/* Main contact */}
          <div className="space-y-2">
            <Label className="text-[11px] font-bold text-gray-400">Main contact</Label>
            <Input placeholder="Full name..." value={formData.mainContact}
              onChange={e => set("mainContact", e.target.value)} className={inputCls} />
          </div>

          {/* Implementing partners */}
          <MultiSelect label="Implementing partners" options={partnerOptions} selected={formData.implementingPartners}
            onChange={v => set("implementingPartners", v)} loading={listsLoading} />

        </div>

        {/* Footer */}
        <div className="p-6 bg-gray-50/50 border-t border-gray-100 shrink-0">
          <Button onClick={handleSubmit} disabled={isPending}
            className="w-full h-11 rounded-xl font-bold gap-2">
            {isPending ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
            {isPending ? (project ? "Saving..." : "Creating...") : (project ? "Save changes" : "Create project")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
