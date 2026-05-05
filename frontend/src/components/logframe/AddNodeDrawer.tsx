import { useState, useEffect } from "react";
import { X, Loader2, Plus, AlertCircle, ChevronDown, ChevronUp, File as FileIcon, Upload } from "lucide-react";
import { useCreateLogframeNode, useUpdateLogframeNode } from "../../hooks/useLogframe";
import { useProject } from "../../hooks/useProjects";
import { useUsers } from "../../hooks/useUsers";
import { useSystemLists } from "../../hooks/useSystemLists";
import { useAttachments, useUploadFile } from "../../hooks/useAttachments";
import { LogframeNodeType } from "../../types";
import { cn } from "../../lib/utils";

import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

// ── Ethiopian regions ─────────────────────────────────────────────────────────
const ET_REGIONS = [
  "Addis Ababa",
  "Afar",
  "Amhara",
  "Benishangul-Gumuz",
  "Dire Dawa",
  "Gambela",
  "Harari",
  "Oromia",
  "Sidama",
  "Somali",
  "South Ethiopia",
  "South West Ethiopia",
  "Tigray",
];

interface LocationEntry {
  region: string;
  city?: string;
  woreda?: string;
  kebele?: string;
}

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
  isOpen, onClose, projectId, type, node, parent, allNodes = [],
}: AddNodeDrawerProps) {
  const [parentId, setParentId] = useState("");
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("Not Started");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Structured locations
  const [locationEntries, setLocationEntries] = useState<LocationEntry[]>([]);
  const [expandedRegions, setExpandedRegions] = useState<Set<string>>(new Set());

  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [selectedActivityTypes, setSelectedActivityTypes] = useState("");
  const [selectedResponsibles, setSelectedResponsibles] = useState("");
  const [unitOfMeasurement, setUnitOfMeasurement] = useState<"NUMBER" | "PERCENTAGE" | "EVENT" | undefined>(undefined);
  const [targetValue, setTargetValue] = useState("");
  const [actualPerformance, setActualPerformance] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const createNode = useCreateLogframeNode();
  const updateNode = useUpdateLogframeNode();
  const uploadFile = useUploadFile();
  const { data: project } = useProject(projectId);
  const { data: users } = useUsers();
  const { data: systemLists } = useSystemLists();
  const { data: attachments } = useAttachments(node?.id ? { nodeId: node.id } : undefined);

  const isEdit = !!node;
  const effectiveType = node?.type || type || LogframeNodeType.GOAL;

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const toggleRegion = (region: string) => {
    const already = locationEntries.find(e => e.region === region);
    if (already) {
      // deselect — remove entry
      setLocationEntries(prev => prev.filter(e => e.region !== region));
      setExpandedRegions(prev => { const s = new Set(prev); s.delete(region); return s; });
    } else {
      // select — add entry and expand
      setLocationEntries(prev => [...prev, { region }]);
      setExpandedRegions(prev => new Set(prev).add(region));
    }
  };

  const toggleExpand = (region: string) => {
    setExpandedRegions(prev => {
      const s = new Set(prev);
      s.has(region) ? s.delete(region) : s.add(region);
      return s;
    });
  };

  const updateEntry = (region: string, field: keyof LocationEntry, value: string) => {
    setLocationEntries(prev =>
      prev.map(e => e.region === region ? { ...e, [field]: value } : e)
    );
  };

  // ── Load state ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (node) {
      setParentId(node.parentId || "");
      setCode(node.code || "");
      setTitle(node.title || "");
      const meta = node.metadata || {};
      setStatus(meta.status || "Not Started");
      setStartDate(meta.startDate || meta.plannedTimeline?.[0]?.startDate || "");
      setEndDate(meta.endDate || meta.plannedTimeline?.[0]?.endDate || "");

      // Support both old string[] and new LocationEntry[]
      const raw = meta.locations || [];
      if (raw.length > 0 && typeof raw[0] === "string") {
        setLocationEntries(raw.map((r: string) => ({ region: r })));
      } else {
        setLocationEntries(raw);
      }
      setExpandedRegions(new Set());

      setLatitude(meta.latitude || "");
      setLongitude(meta.longitude || "");
      setSelectedActivityTypes(meta.activityTypes?.[0] || "");
      setSelectedResponsibles(meta.responsibles?.[0] || "");
      setUnitOfMeasurement((node.unit as any) || undefined);
      setTargetValue(node.targetValue?.toString() || "");
      setActualPerformance(node.actualValue?.toString() || "");
      setSelectedFiles([]);
    } else {
      setParentId(parent?.id || "");
      setCode(""); setTitle(""); setStatus("Not Started");
      setStartDate(""); setEndDate("");
      setLocationEntries([]); setExpandedRegions(new Set());
      setLatitude(""); setLongitude("");
      setSelectedActivityTypes(""); setSelectedResponsibles("");
      setUnitOfMeasurement(undefined); setTargetValue(""); setActualPerformance("");
      setSelectedFiles([]);
    }
  }, [node, parent, isOpen]);

  // ── Save ─────────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!title) return;
    if (effectiveType === LogframeNodeType.ACTIVITY) {
      if (!code || !unitOfMeasurement || !targetValue) {
        alert("Activity code, Unit of measurement, and Target are mandatory.");
        return;
      }
    }

    const metadata = {
      status, startDate, endDate,
      plannedTimeline: startDate ? [{ startDate, endDate }] : [],
      locations: locationEntries,
      latitude, longitude,
      activityTypes: selectedActivityTypes ? [selectedActivityTypes] : [],
      responsibles: selectedResponsibles ? [selectedResponsibles] : [],
      unitOfMeasurement, targetValue, actualPerformance,
    };

    if (isEdit) {
      updateNode.mutate({
        id: node.id, projectId, parentId: parentId || null, code, title,
        unit: unitOfMeasurement,
        targetValue: targetValue ? Number(targetValue) : undefined,
        actualValue: actualPerformance ? Number(actualPerformance) : undefined,
        metadata: { ...node.metadata, ...metadata }
      }, {
        onSuccess: async () => {
          for (const file of selectedFiles) await uploadFile.mutateAsync({ file, projectId, nodeId: node.id });
          onClose();
        }
      });
    } else {
      createNode.mutate({
        projectId, parentId: parentId || null, type: effectiveType, code, title,
        unit: unitOfMeasurement,
        targetValue: targetValue ? Number(targetValue) : undefined,
        actualValue: actualPerformance ? Number(actualPerformance) : undefined,
        metadata
      }, {
        onSuccess: async (newNode) => {
          for (const file of selectedFiles) await uploadFile.mutateAsync({ file, projectId, nodeId: newNode.id });
          onClose();
        }
      });
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="p-0 sm:max-w-[650px] border-l border-gray-200 flex flex-col h-full bg-white">
        <SheetHeader className="flex-row items-stretch border-b border-gray-100 space-y-0 shrink-0 p-0">
          <button onClick={onClose} className="w-14 bg-primary flex items-center justify-center text-white hover:bg-primary/90 transition-colors shrink-0">
            <X size={18} strokeWidth={2.5} />
          </button>
          <div className="flex flex-col justify-center px-6 py-4">
            <SheetTitle className="text-lg font-bold text-primary tracking-tight">
              {isEdit ? "Edit" : "Add"} {effectiveType.charAt(0) + effectiveType.slice(1).toLowerCase()}
            </SheetTitle>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-8 py-8 space-y-6 scrollbar-thin">
          {parent && (
            <div className="space-y-1">
              <span className="text-sm font-bold text-gray-800">{parent.type.charAt(0) + parent.type.slice(1).toLowerCase()}</span>
              <p className="text-sm text-gray-600">{parent.code ? `${parent.code} - ` : ""}{parent.title}</p>
            </div>
          )}

          {/* Goal / Outcome / Output */}
          {(effectiveType === LogframeNodeType.GOAL || effectiveType === LogframeNodeType.OUTCOME || effectiveType === LogframeNodeType.OUTPUT) && (
            <section className="space-y-2">
              <Label className="text-sm font-bold text-gray-800">Description <span className="text-red-500">*</span></Label>
              <div className="relative">
                <Textarea value={title} onChange={e => setTitle(e.target.value)} maxLength={10000}
                  className="min-h-[120px] border border-primary/40 focus:border-primary rounded-sm text-sm text-gray-800 bg-white resize-none focus-visible:ring-0" />
                <span className="absolute bottom-2 right-3 text-[11px] text-gray-400">{title.length} / 10000</span>
              </div>
            </section>
          )}

          {/* Activity fields */}
          {effectiveType === LogframeNodeType.ACTIVITY && (
            <>
              {/* Code */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Code <span className="text-red-500">*</span></Label>
                <Input value={code} onChange={e => setCode(e.target.value)} placeholder="e.g. 1.1.1"
                  className="h-10 border border-gray-300 rounded text-sm focus:border-primary focus-visible:ring-0" />
              </section>

              {/* Description */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Description <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <Textarea value={title} onChange={e => setTitle(e.target.value)} maxLength={1000}
                    className="min-h-[80px] border border-gray-300 rounded text-sm resize-none focus:border-primary focus-visible:ring-0" />
                  <span className="absolute bottom-2 right-3 text-[11px] text-gray-400">{title.length} / 1000</span>
                </div>
              </section>

              {/* Status */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="h-10 border border-gray-300 rounded text-sm bg-white focus:border-primary focus-visible:ring-0">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Not Started">Not Started</SelectItem>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                    <SelectItem value="Delayed">Delayed</SelectItem>
                  </SelectContent>
                </Select>
              </section>


              {/* Dates */}
              <section className="space-y-3">
                <Label className="text-sm font-medium text-gray-700">Planned timeline</Label>
                {project && startDate && endDate &&
                  (new Date(startDate) < new Date(project.startDate) || new Date(endDate) > new Date(project.endDate)) && (
                  <div className="flex items-start gap-2 text-xs text-red-500">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>Warning: outside project date range ({project.startDate} – {project.endDate})</span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-600">Start date <span className="text-red-500">*</span></Label>
                    <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
                      className="h-10 border border-gray-300 rounded text-sm text-primary focus:border-primary focus-visible:ring-0" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-gray-600">End date <span className="text-red-500">*</span></Label>
                    <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                      className="h-10 border border-gray-300 rounded text-sm text-primary focus:border-primary focus-visible:ring-0" />
                  </div>
                </div>
              </section>

              {/* ── Locations ── */}
              <section className="space-y-3">
                <Label className="text-sm font-medium text-gray-700">Locations</Label>

                {/* Region chips */}
                <div className="flex flex-wrap gap-2">
                  {ET_REGIONS.map(region => {
                    const selected = locationEntries.some(e => e.region === region);
                    return (
                      <button
                        key={region}
                        type="button"
                        onClick={() => toggleRegion(region)}
                        className={cn(
                          "px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-all",
                          selected
                            ? "bg-primary text-white border-primary shadow-sm"
                            : "bg-white text-gray-600 border-gray-200 hover:border-primary/40 hover:text-primary"
                        )}
                      >
                        {region}
                      </button>
                    );
                  })}
                </div>

                {/* Expanded detail fields per selected region */}
                {locationEntries.length > 0 && (
                  <div className="space-y-2 mt-1">
                    {locationEntries.map(entry => {
                      const expanded = expandedRegions.has(entry.region);
                      return (
                        <div key={entry.region} className="border border-gray-200 rounded-xl overflow-hidden">
                          {/* Region header row */}
                          <div className="flex items-center justify-between px-4 py-2.5 bg-primary/5">
                            <span className="text-[13px] font-bold text-primary">{entry.region}</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleExpand(entry.region)}
                                className="text-gray-400 hover:text-primary transition-colors"
                              >
                                {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleRegion(entry.region)}
                                className="text-gray-300 hover:text-red-500 transition-colors"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </div>

                          {/* Detail fields */}
                          {expanded && (
                            <div className="px-4 py-3 grid grid-cols-3 gap-3 bg-white">
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">City / Town</Label>
                                <Input
                                  value={entry.city || ""}
                                  onChange={e => updateEntry(entry.region, "city", e.target.value)}
                                  placeholder="e.g. Bahir Dar"
                                  className="h-8 text-[12px] border-gray-200 focus:border-primary focus-visible:ring-0"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Woreda</Label>
                                <Input
                                  value={entry.woreda || ""}
                                  onChange={e => updateEntry(entry.region, "woreda", e.target.value)}
                                  placeholder="e.g. Woreda 3"
                                  className="h-8 text-[12px] border-gray-200 focus:border-primary focus-visible:ring-0"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Kebele</Label>
                                <Input
                                  value={entry.kebele || ""}
                                  onChange={e => updateEntry(entry.region, "kebele", e.target.value)}
                                  placeholder="e.g. Kebele 05"
                                  className="h-8 text-[12px] border-gray-200 focus:border-primary focus-visible:ring-0"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {locationEntries.length === 0 && (
                  <p className="text-[12px] text-gray-400 italic">Select one or more regions above</p>
                )}
              </section>

              {/* Coordinates */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Coordinates</Label>
                <div className="grid grid-cols-2 gap-4">
                  <Input type="number" value={latitude} onChange={e => setLatitude(e.target.value)} placeholder="Latitude"
                    className="h-9 border-0 border-b border-dashed border-primary/40 rounded-none text-sm text-primary focus-visible:ring-0 px-0 shadow-none placeholder:text-gray-400" />
                  <Input type="number" value={longitude} onChange={e => setLongitude(e.target.value)} placeholder="Longitude"
                    className="h-9 border-0 border-b border-dashed border-primary/40 rounded-none text-sm text-primary focus-visible:ring-0 px-0 shadow-none placeholder:text-gray-400" />
                </div>
              </section>

              {/* Activity Types */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Activity Types</Label>
                <Select value={selectedActivityTypes} onValueChange={v => setSelectedActivityTypes(v || "")}>
                  <SelectTrigger className="h-10 border border-gray-300 rounded text-sm bg-white focus:border-primary focus-visible:ring-0">
                    <SelectValue placeholder="Search..." />
                  </SelectTrigger>
                  <SelectContent>
                    {systemLists?.find(l => l.name.toLowerCase().includes("activity type"))?.items?.map(it => (
                      <SelectItem key={it.id || it.name} value={it.id || it.name}>{it.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </section>


              {/* Measuring Unit & Target */}
              <div className="grid grid-cols-2 gap-4">
                <section className="space-y-1.5">
                  <Label className="text-sm font-medium text-gray-700">Measuring Unit <span className="text-red-500">*</span></Label>
                  <Select value={unitOfMeasurement || ""} onValueChange={v => setUnitOfMeasurement(v as any)}>
                    <SelectTrigger className="h-10 border border-gray-300 rounded text-sm bg-white focus:border-primary focus-visible:ring-0">
                      <SelectValue placeholder="Select unit..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NUMBER">Number</SelectItem>
                      <SelectItem value="PERCENTAGE">Percentage</SelectItem>
                      <SelectItem value="EVENT">Event</SelectItem>
                    </SelectContent>
                  </Select>
                </section>
                <section className="space-y-1.5">
                  <Label className="text-sm font-medium text-gray-700">Target Value <span className="text-red-500">*</span></Label>
                  <Input type="number" value={targetValue} onChange={e => setTargetValue(e.target.value)} placeholder="0"
                    className="h-10 border border-gray-300 rounded text-sm focus:border-primary focus-visible:ring-0" />
                </section>
              </div>

              {/* Responsible(s) */}
              <section className="space-y-1.5">
                <Label className="text-sm font-medium text-gray-700">Responsible(s)</Label>
                <Select value={selectedResponsibles} onValueChange={v => setSelectedResponsibles(v || "")}>
                  <SelectTrigger className="h-10 border border-gray-300 rounded text-sm bg-white focus:border-primary focus-visible:ring-0">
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

              {/* File Uploads */}
              <section className="space-y-4 pt-4 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    <Upload size={16} className="text-primary" />
                    Activity Resources
                  </Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 border-primary text-primary hover:bg-primary/5 rounded-full text-[11px] font-bold uppercase tracking-wider"
                    onClick={() => {
                      const input = document.createElement("input");
                      input.type = "file";
                      input.multiple = true;
                      input.onchange = (e: any) => {
                        const files = Array.from(e.target.files as FileList);
                        setSelectedFiles(prev => [...prev, ...files]);
                      };
                      input.click();
                    }}
                  >
                    <Plus size={14} className="mr-1" /> Add Files
                  </Button>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="space-y-3">
                    {selectedFiles.map((file, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100 group animate-in fade-in slide-in-from-top-1">
                        <div className="w-10 h-10 rounded-lg bg-white shadow-sm flex items-center justify-center shrink-0">
                          <FileIcon size={20} className="text-primary/60" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="text-[12px] font-bold text-gray-700 truncate">{file.name}</p>
                          <p className="text-[10px] text-gray-400 font-mono">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedFiles(prev => prev.filter((_, i) => i !== idx))}
                          className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-gray-300 hover:text-red-500 transition-colors"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                {selectedFiles.length === 0 && (
                  <div className="py-8 border-2 border-dashed border-gray-100 rounded-2xl text-center flex flex-col items-center gap-2">
                     <p className="text-[12px] text-gray-400 italic">No new files selected for upload</p>
                  </div>
                )}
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
    </Sheet>
  );
}
