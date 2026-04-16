import { useState, useEffect } from "react";
import { Save, Loader2, AlertCircle, Folder, FolderKanban } from "lucide-react";
import { cn } from "../../lib/utils";
import { useCreateProject, useUpdateProject } from "../../hooks/useProjects";

// Shadcn UI Imports
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface AddProjectDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  project?: any;
}

export default function AddProjectDrawer({ isOpen, onClose, onSuccess, project }: AddProjectDrawerProps) {
  const [formData, setFormData] = useState({
    code: "",
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    status: "In Design",
    budget: "",
    mainContact: "",
    latitude: "",
    longitude: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      if (project) {
        setFormData({
          code: project.code || "",
          title: project.title || "",
          description: project.description || "",
          startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : "",
          endDate: project.endDate ? new Date(project.endDate).toISOString().split('T')[0] : "",
          status: project.status || "In Design",
          budget: project.budget !== undefined && project.budget !== null ? project.budget.toString() : "",
          mainContact: project.mainContact || "",
          latitude: project.latitude !== undefined && project.latitude !== null ? project.latitude.toString() : "",
          longitude: project.longitude !== undefined && project.longitude !== null  ? project.longitude.toString() : "",
        });
      } else {
        setFormData({
          code: "",
          title: "",
          description: "",
          startDate: "",
          endDate: "",
          status: "In Design",
          budget: "",
          mainContact: "",
          latitude: "",
          longitude: "",
        });
      }
      setErrors({});
    }
  }, [isOpen, project]);

  const handleSubmit = async () => {
    // Validation
    const newErrors: Record<string, string> = {};
    if (!formData.code) newErrors.code = "This field is required";
    if (!formData.title) newErrors.title = "This field is required";
    if (!formData.startDate) newErrors.startDate = "Required";
    if (!formData.endDate) newErrors.endDate = "Required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload = {
      ...formData,
      budget: formData.budget ? parseFloat(formData.budget) : undefined,
      latitude: formData.latitude ? parseFloat(formData.latitude) : undefined,
      longitude: formData.longitude ? parseFloat(formData.longitude) : undefined,
    };

    if (project) {
      updateMutation.mutate({ id: project.id, ...payload }, {
        onSuccess: () => {
          onSuccess?.();
          onClose();
        },
        onError: (err: any) => {
          setErrors({ submit: err.response?.data?.message || "Failed to update project" });
        }
      });
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => {
          onSuccess?.();
          onClose();
        },
        onError: (err: any) => {
          setErrors({ submit: err.response?.data?.message || "Failed to create project" });
        }
      });
    }
  };

  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject();
  const isPending = createMutation.isPending || updateMutation.isPending;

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

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6 scrollbar-thin">
          {errors.submit && (
            <div className="flex items-center gap-2 text-red-500 text-xs font-bold bg-red-50 px-4 py-3 rounded-xl border border-red-100">
              <AlertCircle size={16} />
              {errors.submit}
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-gray-400">
                Code or acronym *
              </Label>
              <Input
                placeholder="e.g. PROJ-001"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                className={cn("h-11 border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 focus:border-primary/30 transition-all", errors.code && "border-red-200 bg-red-50/10")}
              />
              {errors.code && <p className="text-[10px] text-red-500 font-bold mt-1 inline-flex items-center gap-1">⚠️ {errors.code}</p>}
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-gray-400">
                Title *
              </Label>
              <Textarea
                placeholder="Integrated rural development program..."
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className={cn("min-h-[80px] border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 focus:border-primary/30 transition-all resize-none shadow-sm", errors.title && "border-red-200 bg-red-50/10")}
              />
              {errors.title && <p className="text-[10px] text-red-500 font-bold mt-1 inline-flex items-center gap-1">⚠️ {errors.title}</p>}
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-400">
                  Start date *
                </Label>
                <Input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="h-11 border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 focus:border-primary/30 transition-all"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-400">
                  End date *
                </Label>
                <Input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="h-11 border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 focus:border-primary/30 transition-all"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-[11px] font-bold text-gray-400">Status</Label>
                <Select value={formData.status} onValueChange={(val) => setFormData({ ...formData, status: val || "" })}>
                  <SelectTrigger className="h-11 border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 bg-white shadow-sm focus:border-primary/30">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-gray-100 shadow-2xl p-1">
                    <SelectItem value="In design" className="py-2.5 text-gray-600 focus:bg-primary/5 cursor-pointer">In design</SelectItem>
                    <SelectItem value="Active" className="py-2.5 text-gray-600 focus:bg-primary/5 cursor-pointer">Active</SelectItem>
                    <SelectItem value="Archived" className="py-2.5 text-gray-600 focus:bg-primary/5 cursor-pointer">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-gray-400">Budget</Label>
              <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={formData.budget}
                  onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  className="h-11 pl-8 border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-900 focus:border-primary/30 transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-[11px] font-bold text-gray-400">Description</Label>
              <Textarea
                placeholder="Project overview and objectives..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="min-h-[100px] border-2 border-gray-100 rounded-xl text-sm font-medium text-gray-600 focus:border-primary/30 transition-all resize-none"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-8 bg-gray-50/50 border-t border-gray-100 sticky bottom-0 z-10 shrink-0">
          <Button
            variant="brand"
            size="lg"
            onClick={handleSubmit}
            disabled={isPending}
            className="w-full h-11 rounded-xl shadow-md font-bold transition-all"
          >
            {isPending ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Save size={18} />
            )}
            <span>{isPending ? (project ? "Saving..." : "Creating project...") : (project ? "Save changes" : "Create project")}</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
