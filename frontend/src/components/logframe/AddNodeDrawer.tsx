import { useState, useEffect } from "react";
import { X, Check, Loader2, Plus, Trash2, GitFork, AlertCircle, Eye, Download } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { useCreateLogframeNode, useUpdateLogframeNode } from "../../hooks/useLogframe";
import { useProject } from "../../hooks/useProjects";
import { useUsers } from "../../hooks/useUsers";
import { useSystemLists } from "../../hooks/useSystemLists";
import { useAttachments, useUploadFile, useDeleteAttachment } from "../../hooks/useAttachments";
import { getAttachmentUrl } from "../../lib/api";
import { LogframeNodeType } from "../../types";
import { cn, formatDate } from "../../lib/utils";

// Shadcn UI Imports
import { Button } from "@/components/ui/button";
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

interface AddNodeDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  type?: LogframeNodeType;
  node?: any;
  parent?: any;
  allNodes?: any[];
}

export default function AddNodeDrawer({
  isOpen,
  onClose,
  projectId,
  type,
  node,
  parent,
  allNodes = [],
}: AddNodeDrawerProps) {
  const [parentId, setParentId] = useState("");
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("Not Started");
  const [assignee, setAssignee] = useState("");
  
  const [plannedTimeline, setPlannedTimeline] = useState<Array<{ id: string; startDate: string; endDate: string }>>([]);
  const [tracking, setTracking] = useState("Not applicable");
  const [locations, setLocations] = useState<string[]>([]);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [selectedActivityTypes, setSelectedActivityTypes] = useState<string>("");
  const [selectedCrossCutting, setSelectedCrossCutting] = useState<string>("");
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string>("");
  const [selectedDisability, setSelectedDisability] = useState<string>("");
  const [selectedResponsibles, setSelectedResponsibles] = useState<string>("");
  
  // Activity specific fields
  const [unitOfMeasurement, setUnitOfMeasurement] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [actualPerformance, setActualPerformance] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const createNode = useCreateLogframeNode();
  const updateNode = useUpdateLogframeNode();
  const uploadFile = useUploadFile();
  const { data: project } = useProject(projectId);
  const { data: users } = useUsers();
  const { data: systemLists } = useSystemLists();
  const { data: attachments } = useAttachments(node?.id ? { nodeId: node.id } : undefined);
  const deleteAttachment = useDeleteAttachment();

  const isEdit = !!node;
  const effectiveType = node?.type || type || LogframeNodeType.GOAL;

  useEffect(() => {
    if (node) {
      setParentId(node.parentId || "");
      setCode(node.code || "");
      setTitle(node.title || "");
      const meta = node.metadata || {};
      setDescription(meta.description || "");
      setStatus(meta.status || "Not Started");
      setAssignee(meta.assignee || "");
      
      setPlannedTimeline(meta.plannedTimeline || []);
      setTracking(meta.tracking || "Not applicable");
      setLocations(meta.locations || []);
      setLatitude(meta.latitude || "");
      setLongitude(meta.longitude || "");
      setSelectedActivityTypes(meta.activityTypes?.[0] || "");
      setSelectedCrossCutting(meta.crossCuttingIssues?.[0] || meta.crossCuttingIssues || "");
      setSelectedAgeGroup(meta.ageGroup || "");
      setSelectedDisability(meta.disabilityStatus || "");
      setSelectedResponsibles(meta.responsibles?.[0] || "");
      
      setUnitOfMeasurement(meta.unitOfMeasurement || "");
      setTargetValue(meta.targetValue || "");
      setActualPerformance(meta.actualPerformance || "");
      setSelectedFiles([]);
    } else {
      setParentId(parent?.id || "");
      setCode("");
      setTitle("");
      setDescription("");
      setStatus("Not Started");
      setAssignee("");
      setPlannedTimeline([]);
      setTracking("Not applicable");
      setLocations([]);
      setLatitude("");
      setLongitude("");
      setSelectedActivityTypes("");
      setSelectedCrossCutting("");
      setSelectedAgeGroup("");
      setSelectedDisability("");
      setSelectedResponsibles("");
      
      setUnitOfMeasurement("");
      setTargetValue("");
      setActualPerformance("");
      setSelectedFiles([]);
    }
  }, [node, parent, isOpen]);

  const handleSave = async () => {
    if (!title) return;
    
    // Validation for Activity
    if (effectiveType === LogframeNodeType.ACTIVITY) {
      if (!code || !title || !unitOfMeasurement || !targetValue) {
        alert("Activity code, Title, Unit of measurement, and Target are mandatory.");
        return;
      }
      if (!isEdit && selectedFiles.length === 0) {
        alert("At least one file (Event report, attendance, etc.) is mandatory.");
        return;
      }
    }

    const metadata = {
      description,
      status,
      assignee,
      plannedTimeline,
      tracking,
      locations,
      latitude,
      longitude,
      activityTypes: selectedActivityTypes ? [selectedActivityTypes] : [],
      crossCuttingIssues: selectedCrossCutting ? [selectedCrossCutting] : [],
      ageGroup: selectedAgeGroup,
      disabilityStatus: selectedDisability,
      responsibles: selectedResponsibles ? [selectedResponsibles] : [],
      unitOfMeasurement,
      targetValue,
      actualPerformance,
    };

    if (isEdit) {
      updateNode.mutate({
        id: node.id,
        projectId,
        parentId: parentId || null,
        code,
        title,
        metadata: {
          ...node.metadata,
          ...metadata
        }
      }, {
        onSuccess: async () => {
          // Upload files if any
          for (const file of selectedFiles) {
            await uploadFile.mutateAsync({ file, projectId, nodeId: node.id });
          }
          onClose();
        }
      });
    } else {
      createNode.mutate({
        projectId,
        parentId: parentId || null,
        type: effectiveType,
        code,
        title,
        metadata
      }, {
        onSuccess: async (newNode) => {
          // Upload files if any
          for (const file of selectedFiles) {
            await uploadFile.mutateAsync({ file, projectId, nodeId: newNode.id });
          }
          onClose();
        }
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  const addTimelineEntry = () => {
    setPlannedTimeline([...plannedTimeline, { id: uuidv4(), startDate: "", endDate: "" }]);
  };

  const removeTimelineEntry = (id: string) => {
    setPlannedTimeline(plannedTimeline.filter(t => t.id !== id));
  };

  const updateTimelineEntry = (id: string, field: "startDate" | "endDate", value: string) => {
    setPlannedTimeline(plannedTimeline.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[650px] border-l border-gray-200 flex flex-col h-full bg-white">
        <SheetHeader className="flex-row items-stretch border-b border-gray-100 space-y-0 shrink-0 p-0">
          <button
            onClick={onClose}
            className="w-14 bg-primary flex items-center justify-center text-white hover:bg-primary/90 transition-colors shrink-0"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
          <div className="flex flex-col justify-center px-6 py-4">
            <SheetTitle className="text-lg font-bold text-primary tracking-tight">
              {isEdit ? "Edit" : "Add"} {effectiveType.charAt(0) + effectiveType.slice(1).toLowerCase()}
            </SheetTitle>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-8 py-8 space-y-6 scrollbar-thin">

          {/* Parent context (for non-Goal types) */}
          {parent && (
            <div className="space-y-1">
              <span className="text-sm font-bold text-gray-800">
                {parent.type.charAt(0) + parent.type.slice(1).toLowerCase()}
              </span>
              <p className="text-sm text-gray-600">
                {parent.code ? `${parent.code} - ` : ""}{parent.title}
              </p>
            </div>
          )}

          {/* For Goal / Outcome / Output: only Description */}
          {(effectiveType === LogframeNodeType.GOAL ||
            effectiveType === LogframeNodeType.OUTCOME ||
            effectiveType === LogframeNodeType.OUTPUT) && (
            <section className="space-y-2">
              <Label className="text-sm font-bold text-gray-800">
                Description <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Textarea
                  placeholder=""
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  maxLength={10000}
                  className="min-h-[120px] border border-primary/40 focus:border-primary rounded-sm text-sm text-gray-800 bg-white resize-none focus-visible:ring-0"
                />
                <span className="absolute bottom-2 right-3 text-[11px] text-gray-400">
                  {title.length} / 10000 characters
                </span>
              </div>
            </section>
          )}

          {effectiveType === LogframeNodeType.ACTIVITY && (
            <>
              {/* 1. Code */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Code <span className="text-red-500">*</span></Label>
                <Input value={code} onChange={e => setCode(e.target.value)}
                  placeholder="e.g. 1.1.1"
                  className="h-10 border border-gray-300 rounded text-sm text-gray-800 focus:border-primary focus-visible:ring-0" />
              </section>

              {/* 2. Description */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Description <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <Textarea value={title} onChange={e => setTitle(e.target.value)}
                    maxLength={1000}
                    className="min-h-[80px] border border-gray-300 rounded text-sm text-gray-800 resize-none focus:border-primary focus-visible:ring-0" />
                  <span className="absolute bottom-2 right-3 text-[11px] text-gray-400">{title.length} / 1000 characters</span>
                </div>
              </section>

              {/* 3. Assignee */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Assignee</Label>
                <Select value={assignee} onValueChange={v => setAssignee(v || "")}>
                  <SelectTrigger className="h-10 border border-gray-300 rounded text-sm text-gray-700 bg-white focus:border-primary focus-visible:ring-0">
                    <SelectValue placeholder="Make a selection" />
                  </SelectTrigger>
                  <SelectContent>
                    {users?.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </section>

              {/* 4. Planned timeline */}
              <section className="space-y-3">
                <Label className="text-sm font-medium text-gray-700">Planned timeline</Label>
                {project && plannedTimeline.length > 0 &&
                  (new Date(plannedTimeline[0].startDate) < new Date(project.startDate) ||
                   new Date(plannedTimeline[0].endDate) > new Date(project.endDate)) && (
                  <div className="flex items-start gap-2 text-xs text-red-500">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>Warning: outside project date range ({project.startDate} – {project.endDate})</span>
                  </div>
                )}
                <div className="space-y-0">
                  <div className="grid grid-cols-[1fr_1fr_36px] gap-4 mb-1">
                    <span className="text-xs font-medium text-gray-600">Start date <span className="text-red-500">*</span></span>
                    <span className="text-xs font-medium text-gray-600">End date <span className="text-red-500">*</span></span>
                    <div />
                  </div>
                  {plannedTimeline.map((item) => (
                    <div key={item.id} className="grid grid-cols-[1fr_1fr_36px] gap-4 py-1.5 border-b border-gray-100">
                      <Input type="date" value={item.startDate}
                        onChange={e => updateTimelineEntry(item.id, "startDate", e.target.value)}
                        className="h-9 border-0 border-b border-dashed border-primary/40 rounded-none text-sm text-primary focus-visible:ring-0 px-0 shadow-none" />
                      <Input type="date" value={item.endDate}
                        onChange={e => updateTimelineEntry(item.id, "endDate", e.target.value)}
                        className="h-9 border-0 border-b border-dashed border-primary/40 rounded-none text-sm text-primary focus-visible:ring-0 px-0 shadow-none" />
                      <button onClick={() => removeTimelineEntry(item.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button onClick={addTimelineEntry}
                  className="flex items-center gap-1.5 text-xs font-bold text-primary border border-primary rounded-full px-4 py-1.5 hover:bg-primary/5 transition-colors mt-1">
                  ADD DATES <div className="w-4 h-4 bg-primary text-white rounded-full flex items-center justify-center"><Plus size={10} strokeWidth={3} /></div>
                </button>
              </section>

              {/* 5. Implementation tracking */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Implementation tracking <span className="text-red-500">*</span></Label>
                <Select value={tracking} onValueChange={v => setTracking(v || "")}>
                  <SelectTrigger className="h-10 border border-gray-300 rounded text-sm text-gray-700 bg-white focus:border-primary focus-visible:ring-0">
                    <SelectValue placeholder="Select tracking mode..." />
                  </SelectTrigger>
                  <SelectContent>
                    {["Not applicable", "Indicators", "Milestones", "Sub-activities"].map(opt => (
                      <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </section>

              {/* 6. Locations */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-gray-700">Locations</Label>
                  <button onClick={() => setIsLocationModalOpen(true)} className="text-gray-500 hover:text-primary transition-colors">
                    <Plus size={16} />
                  </button>
                </div>
                {locations.length === 0 ? (
                  <p className="text-sm text-gray-400 italic">No location selected</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {locations.map((loc, i) => (
                      <span key={i} className="flex items-center gap-1 px-2.5 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                        {loc}
                        <button onClick={() => setLocations(locations.filter((_, idx) => idx !== i))}><X size={11} /></button>
                      </span>
                    ))}
                  </div>
                )}
              </section>

              {/* 7. Coordinates */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Coordinates</Label>
                <div className="grid grid-cols-2 gap-4">
                  <Input type="number" value={latitude} onChange={e => setLatitude(e.target.value)}
                    placeholder="Latitude"
                    className="h-9 border-0 border-b border-dashed border-primary/40 rounded-none text-sm text-primary focus-visible:ring-0 px-0 shadow-none placeholder:text-right placeholder:text-gray-400" />
                  <Input type="number" value={longitude} onChange={e => setLongitude(e.target.value)}
                    placeholder="Longitude"
                    className="h-9 border-0 border-b border-dashed border-primary/40 rounded-none text-sm text-primary focus-visible:ring-0 px-0 shadow-none placeholder:text-right placeholder:text-gray-400" />
                </div>
              </section>

              {/* 8. Activity Types */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Activity Types</Label>
                <Select value={selectedActivityTypes} onValueChange={v => setSelectedActivityTypes(v || "")}>
                  <SelectTrigger className="h-10 border border-gray-300 rounded text-sm text-gray-700 bg-white focus:border-primary focus-visible:ring-0">
                    <SelectValue placeholder="Search..." />
                  </SelectTrigger>
                  <SelectContent>
                    {systemLists?.find(l => l.name.toLowerCase().includes("activity type"))?.items?.map(it => (
                      <SelectItem key={it.id || it.name} value={it.id || it.name}>{it.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </section>

              {/* 9. Cross-cutting Issues */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Cross-Cutting Issues</Label>
                <Select value={selectedCrossCutting} onValueChange={setSelectedCrossCutting}>
                  <SelectTrigger className="h-10 border border-gray-300 rounded text-sm text-gray-700 bg-white focus:border-primary focus-visible:ring-0">
                    <SelectValue placeholder="Search..." />
                  </SelectTrigger>
                  <SelectContent>
                    {systemLists?.find(l => l.name.toLowerCase().includes("cross-cutting"))?.items.map(item => (
                      <SelectItem key={item.id || item.name} value={item.name}>{item.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </section>

              {/* 10. Responsible(s) */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Responsible(s)</Label>
                <Select value={selectedResponsibles} onValueChange={v => setSelectedResponsibles(v || "")}>
                  <SelectTrigger className="h-10 border border-gray-300 rounded text-sm text-gray-700 bg-white focus:border-primary focus-visible:ring-0">
                    <SelectValue placeholder="Search..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(project?.metadata?.responsibles || []).length > 0
                      ? (project!.metadata!.responsibles as string[]).map((r: string) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))
                      : users?.map(u => <SelectItem key={u.id} value={u.name}>{u.name}</SelectItem>)
                    }
                  </SelectContent>
                </Select>
              </section>
            </>
          )}

        </div>

        <div className="p-6 bg-white border-t border-gray-100 flex justify-center sticky bottom-0 z-10 shrink-0">
          <button
            onClick={handleSave}
            disabled={createNode.isPending || updateNode.isPending || !title}
            className="px-12 py-2.5 rounded-full border-2 border-primary text-primary text-sm font-bold hover:bg-primary hover:text-white transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {(createNode.isPending || updateNode.isPending) && <Loader2 size={14} className="animate-spin" />}
            SAVE
          </button>
        </div>
      </SheetContent>

      {isLocationModalOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsLocationModalOpen(false)} />
           <div className="relative w-[600px] h-[550px] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-200">
              <div className="flex items-center justify-between px-8 py-6 border-b border-gray-100">
                 <h3 className="text-xl font-black text-gray-800 tracking-tight">Select Project Location</h3>
                 <Button variant="ghost" size="icon" onClick={() => setIsLocationModalOpen(false)} className="w-10 h-10 bg-gray-100 text-gray-500 rounded-lg hover:bg-primary hover:text-white"><X size={20} /></Button>
              </div>
              <div className="p-8 space-y-6 flex-1 overflow-y-auto scrollbar-thin">
                 <Input placeholder="Search locations..." className="h-12 pl-4 pr-4 py-3 border-2 border-gray-100 rounded-xl text-sm font-bold" />
                 <div className="space-y-1 border-t border-gray-50 pt-4">
                    {["Addis Ababa", "Afar", "Amhara", "Benishangul Gumz", "Dire Dawa", "Gambela", "Harari"].map(l => (
                       <Button 
                         key={l}
                         variant="ghost"
                         onClick={() => {
                           if (!locations.includes(l)) setLocations([...locations, l]);
                         }}
                         className="w-full h-14 justify-start px-4 text-sm font-bold text-gray-600 hover:bg-primary/5 hover:text-primary rounded-xl transition-all group"
                       >
                          {l}
                          <span className="ml-auto text-[9px] bg-gray-900 text-white px-2 py-1 rounded-md tracking-widest font-bold">Select</span>
                       </Button>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      )}
    </Sheet>
  );
}
