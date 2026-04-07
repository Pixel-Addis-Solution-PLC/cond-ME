import { useState, useEffect } from "react";
import { X, Check, Loader2, Plus, Trash2, GitFork, AlertCircle } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { useCreateLogframeNode, useUpdateLogframeNode } from "../../hooks/useLogframe";
import { useProject } from "../../hooks/useProjects";
import { useUsers } from "../../hooks/useUsers";
import { useSystemLists } from "../../hooks/useSystemLists";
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
  const [selectedResponsibles, setSelectedResponsibles] = useState<string>("");
  
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const createNode = useCreateLogframeNode();
  const updateNode = useUpdateLogframeNode();
  const { data: project } = useProject(projectId);
  const { data: users } = useUsers();
  const { data: systemLists } = useSystemLists();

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
      setSelectedCrossCutting(meta.crossCutting?.[0] || "");
      setSelectedResponsibles(meta.responsibles?.[0] || "");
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
      setSelectedResponsibles("");
    }
  }, [node, parent, isOpen]);

  const handleSave = () => {
    if (!title) return;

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
      crossCutting: selectedCrossCutting ? [selectedCrossCutting] : [],
      responsibles: selectedResponsibles ? [selectedResponsibles] : [],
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
        onSuccess: onClose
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
        onSuccess: onClose
      });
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
        <SheetHeader className="h-16 px-8 border-b border-gray-200 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-[#48c1cf]/10 text-[#48c1cf] flex items-center justify-center shrink-0">
             <GitFork size={20} strokeWidth={2.5} />
          </div>
          <div className="flex flex-col text-left">
            <SheetTitle className="text-xl font-bold text-gray-900 leading-none">
              {isEdit ? "Update" : "Add"} {effectiveType.toLowerCase()}
            </SheetTitle>
            {parent && (
               <SheetTitle className="text-[10px] text-gray-400 font-bold tracking-tight mt-1">
                  Under: <span className="text-gray-600 font-bold">{parent.title}</span>
               </SheetTitle>
            )}
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-10 py-8 space-y-8 scrollbar-thin">
          <section className="space-y-3">
            <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Goal / Outcome / Output</Label>
            <Select value={parentId || "none"} onValueChange={(val) => setParentId(val === "none" ? "" : val)}>
              <SelectTrigger className="h-10 border border-cyan-400/30 ring-inset focus:ring-2 focus:ring-cyan-400/20 rounded-sm text-[13px] font-medium text-gray-700 bg-white shadow-none transition-all">
                <SelectValue placeholder="Select parent...">
                   {allNodes.find(n => n.id === parentId)?.code && `${allNodes.find(n => n.id === parentId)?.code} - `}
                   {allNodes.find(n => n.id === parentId)?.title || "-- Default --"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="rounded-sm border-gray-200 shadow-2xl p-0">
                <SelectItem value="none" className="py-2.5 px-3 rounded-none font-medium text-gray-500 italic border-b border-gray-50">-- Default --</SelectItem>
                {allNodes
                  .filter(n => n.id !== node?.id && [LogframeNodeType.GOAL, LogframeNodeType.OUTCOME, LogframeNodeType.OUTPUT].includes(n.type))
                  .map(n => (
                  <SelectItem key={n.id} value={n.id} className="py-2.5 px-3 rounded-none font-medium text-gray-600 focus:bg-gray-100 border-b border-gray-50 last:border-0 transition-colors cursor-pointer">
                    {n.code ? `${n.code} - ` : ""}{n.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </section>

          <section className="space-y-3">
            <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold flex items-center justify-between">
               Title <span className="text-red-400 text-sm">*</span>
            </Label>
            <Textarea 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[64px] border border-gray-200 rounded-xl text-[13px] font-medium text-gray-800 focus:border-cyan-400/50 focus:ring-4 focus:ring-cyan-400/5 transition-all resize-none shadow-none bg-white"
              placeholder={`Enter ${effectiveType.toLowerCase()} title...`}
              autoFocus
            />
          </section>

          {effectiveType === LogframeNodeType.ACTIVITY && (
            <>
              <section className="space-y-3">
                 <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Assignee</Label>
                 <Select value={assignee} onValueChange={(val) => setAssignee(val || "")}>
                  <SelectTrigger className="h-10 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-700 bg-white shadow-none focus:border-cyan-400/50 transition-all">
                    <SelectValue placeholder="Select user...">
                       {users?.find(u => u.id === assignee)?.name}
                    </SelectValue>
                  </SelectTrigger>
                   <SelectContent className="rounded-xl border-gray-200 shadow-2xl p-1">
                     {users?.map(u => (
                        <SelectItem key={u.id} value={u.id} className="py-2.5 px-3 rounded-lg font-medium text-gray-600 focus:bg-primary/5 focus:text-primary transition-colors cursor-pointer">
                           {u.name}
                        </SelectItem>
                     ))}
                   </SelectContent>
                 </Select>
              </section>

              <section className="space-y-5">
                <div className="space-y-2">
                   <Label className="text-[11px] font-bold text-gray-700">Planned timeline</Label>
                   {project && plannedTimeline.length > 0 && (
                      (new Date(plannedTimeline[0].startDate) < new Date(project.startDate) || 
                       new Date(plannedTimeline[0].endDate) > new Date(project.endDate)) && (
                        <div className="flex items-start gap-2 bg-white text-gray-600 text-[12px] font-medium animate-in fade-in slide-in-from-left-2 transition-all">
                           <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={16} />
                           <p>Warning: this activity is outside the project date range (from <span className="font-bold">{project.startDate}</span> to <span className="font-bold">{project.endDate}</span>).</p>
                        </div>
                      )
                   )}
                </div>

                <div className="space-y-4">
                   <div className="grid grid-cols-[1fr_1fr_40px] gap-6 px-4">
                      <Label className="text-[11px] font-bold text-gray-900 flex gap-1 items-center">Start date <span className="text-red-500">*</span></Label>
                      <Label className="text-[11px] font-bold text-gray-900 flex gap-1 items-center">End date <span className="text-red-500">*</span></Label>
                      <div />
                   </div>

                   <div className="space-y-1">
                      {plannedTimeline.map((item, idx) => {
                         const isMaster = idx === 0;
                         const isOutsideMaster = !isMaster && plannedTimeline[0].startDate && plannedTimeline[0].endDate && (
                            new Date(item.startDate) < new Date(plannedTimeline[0].startDate) || 
                            new Date(item.endDate) > new Date(plannedTimeline[0].endDate)
                         );

                         return (
                            <div key={item.id} className="flex items-center gap-6 px-4 py-1.5 border-b border-gray-50 group hover:bg-gray-50/50 transition-colors">
                               <div className="flex-1">
                                  <Input 
                                    type="date" 
                                    value={item.startDate}
                                    onChange={(e) => updateTimelineEntry(item.id, "startDate", e.target.value)}
                                    className={cn(
                                       "h-10 text-[13px] font-medium text-cyan-500 bg-white border-0 border-b border-dashed border-gray-300 rounded-none focus:ring-0 focus:border-cyan-500 shadow-none px-0",
                                       isOutsideMaster && "bg-yellow-100/50"
                                    )}
                                  />
                               </div>
                               <div className="flex-1">
                                  <Input 
                                    type="date" 
                                    value={item.endDate}
                                    onChange={(e) => updateTimelineEntry(item.id, "endDate", e.target.value)}
                                    className={cn(
                                       "h-10 text-[13px] font-medium text-cyan-500 bg-white border-0 border-b border-dashed border-gray-300 rounded-none focus:ring-0 focus:border-cyan-500 shadow-none px-0",
                                       isOutsideMaster && "bg-yellow-100/50"
                                    )}
                                  />
                               </div>
                               <Button 
                                 variant="ghost"
                                 size="icon"
                                 onClick={() => removeTimelineEntry(item.id)}
                                 className="text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg shrink-0"
                               >
                                  <Trash2 size={16} />
                               </Button>
                            </div>
                         );
                      })}
                   </div>

                   <Button 
                    variant="outline"
                    onClick={addTimelineEntry}
                    className="h-10 rounded-full border-cyan-400 text-cyan-500 font-bold text-[11px] uppercase tracking-wider px-6 flex items-center gap-2 hover:bg-cyan-50 transition-all shadow-sm"
                   >
                     Add dates <div className="w-5 h-5 bg-cyan-400 text-white rounded-full flex items-center justify-center"><Plus size={12} strokeWidth={3} /></div>
                   </Button>
                </div>
              </section>

              <section className="space-y-3">
                 <Label className="text-[11px] font-bold text-gray-400">Implementation tracking</Label>
                 <Select value={tracking} onValueChange={(val) => setTracking(val || "")}>
                   <SelectTrigger className="h-12 border-2 border-gray-200 rounded-xl text-sm font-bold text-gray-700 bg-white shadow-sm focus:border-[#48c1cf]/30 transition-all">
                     <SelectValue placeholder="Select tracking mode..." />
                   </SelectTrigger>
                   <SelectContent className="rounded-xl border-gray-200 shadow-2xl p-1">
                     {["Not applicable", "Indicators", "Milestones", "Sub-activities"].map(opt => (
                        <SelectItem key={opt} value={opt} className="py-3 px-3 rounded-lg font-bold text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf] transition-colors cursor-pointer">
                           {opt}
                        </SelectItem>
                     ))}
                   </SelectContent>
                 </Select>
              </section>

              <section className="space-y-4">
                 <div className="flex items-center justify-between border-b-2 border-gray-50 pb-2">
                    <Label className="text-[11px] font-bold text-gray-400">Locations</Label>
                    <Button 
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsLocationModalOpen(true)}
                      className="w-8 h-8 rounded-lg hover:bg-gray-100"
                    >
                       <Plus size={16} className="text-gray-900" />
                    </Button>
                 </div>
                 {locations.length === 0 ? (
                    <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-2xl">
                       <span className="text-xs font-bold text-gray-300 italic">No location selected yet</span>
                    </div>
                 ) : (
                    <div className="flex flex-wrap gap-2">
                        {locations.map((loc, i) => (
                          <div key={i} className="flex items-center gap-2 px-3 py-1.5 bg-[#48c1cf]/5 text-[#48c1cf] rounded-full text-[11px] font-bold border border-[#48c1cf]/10 group animate-in zoom-in-95">
                             {loc}
                             <Button 
                               variant="ghost" 
                               size="icon" 
                               onClick={() => setLocations(locations.filter((_, idx) => idx !== i))} 
                               className="h-4 w-4 hover:bg-transparent hover:text-red-500 transition-colors p-0"
                             >
                               <X size={12} strokeWidth={3} />
                             </Button>
                          </div>
                        ))}
                    </div>
                 )}
              </section>

              <section className="space-y-4">
                 <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Coordinates</Label>
                 <div className="grid grid-cols-2 gap-8 p-6 bg-gray-50/30 rounded-2xl border border-gray-200/50">
                    <div className="space-y-2">
                       <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Latitude</Label>
                       <Input 
                         type="number" 
                         value={latitude}
                         onChange={(e) => setLatitude(e.target.value)}
                         className="h-10 text-[13px] font-medium text-primary bg-white border border-gray-200 rounded-xl focus:border-cyan-400/50 shadow-none"
                         placeholder="0.0000"
                       />
                    </div>
                    <div className="space-y-2">
                       <Label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold">Longitude</Label>
                       <Input 
                         type="number" 
                         value={longitude}
                         onChange={(e) => setLongitude(e.target.value)}
                         className="h-10 text-[13px] font-medium text-primary bg-white border border-gray-200 rounded-xl focus:border-cyan-400/50 shadow-none"
                         placeholder="0.0000"
                       />
                    </div>
                 </div>
              </section>

              <section className="space-y-6 pt-4">
                 <div className="space-y-3">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Activity type</Label>
                   <Select value={selectedActivityTypes} onValueChange={(val) => setSelectedActivityTypes(val || "")}>
                     <SelectTrigger className="h-10 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-700 bg-white shadow-none focus:border-cyan-400/50 transition-all">
                       <SelectValue placeholder="Select type...">
                          {systemLists?.find(l => l.name.toLowerCase().includes("activity type"))?.items?.find(it => it.id === selectedActivityTypes)?.name}
                       </SelectValue>
                     </SelectTrigger>
                     <SelectContent className="rounded-xl border-gray-200 shadow-2xl p-1">
                       {systemLists?.find(l => l.name.toLowerCase().includes("activity type"))?.items?.map(it => (
                         <SelectItem key={it.id || it.name} value={it.id || it.name} className="py-2.5 px-3 rounded-lg font-medium text-gray-600 focus:bg-primary/5 focus:text-primary cursor-pointer transition-colors">
                           {it.name}
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                 </div>
                 
                 <div className="space-y-3">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Cross-cutting issue</Label>
                   <Select value={selectedCrossCutting} onValueChange={(val) => setSelectedCrossCutting(val || "")}>
                     <SelectTrigger className="h-10 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-700 bg-white shadow-none focus:border-cyan-400/50 transition-all">
                       <SelectValue placeholder="Select issue...">
                          {systemLists?.find(l => l.name.toLowerCase().includes("cross-cutting"))?.items?.find(it => it.id === selectedCrossCutting)?.name}
                       </SelectValue>
                     </SelectTrigger>
                     <SelectContent className="rounded-xl border-gray-200 shadow-2xl p-1">
                       {systemLists?.find(l => l.name.toLowerCase().includes("cross-cutting"))?.items?.map(it => (
                         <SelectItem key={it.id || it.name} value={it.id || it.name} className="py-2.5 px-3 rounded-lg font-medium text-gray-600 focus:bg-primary/5 focus:text-primary cursor-pointer transition-colors">
                           {it.name}
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                 </div>

                 <div className="space-y-3">
                   <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Responsible(s)</Label>
                    <Select value={selectedResponsibles} onValueChange={(val) => setSelectedResponsibles(val || "")}>
                      <SelectTrigger className="h-10 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-700 bg-white shadow-none focus:border-cyan-400/50 transition-all">
                        <SelectValue placeholder="Select responsible...">
                           {users?.find(u => u.id === selectedResponsibles)?.name}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-gray-200 shadow-2xl p-1">
                         {users?.map(u => (
                           <SelectItem key={u.id} value={u.id} className="py-2.5 px-3 rounded-lg font-medium text-gray-600 focus:bg-primary/5 focus:text-primary cursor-pointer transition-colors">
                             {u.name}
                           </SelectItem>
                         ))}
                      </SelectContent>
                    </Select>
                 </div>
              </section>
            </>
          )}

          <div className="grid grid-cols-2 gap-8 pt-4 border-t-2 border-gray-50">
            <section className="space-y-3">
              <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Code</Label>
              <Input 
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="h-10 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-700 bg-white shadow-none focus:border-cyan-400/50"
                placeholder="e.g. 1.1"
              />
            </section>
            <section className="space-y-3">
               <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Status</Label>
               <Select value={status} onValueChange={(val) => setStatus(val || "")}>
                 <SelectTrigger className="h-10 border border-gray-200 rounded-xl text-[13px] font-medium text-gray-700 bg-white shadow-none focus:border-cyan-400/50 transition-all">
                   <SelectValue placeholder="Select status..." />
                 </SelectTrigger>
                 <SelectContent className="rounded-xl border-gray-200 shadow-2xl p-1">
                   {["Not Started", "Active", "Completed", "Delayed"].map(opt => (
                      <SelectItem key={opt} value={opt} className="py-2.5 px-3 rounded-lg font-medium text-gray-600 focus:bg-primary/5 focus:text-primary transition-colors cursor-pointer">
                         {opt}
                      </SelectItem>
                   ))}
                 </SelectContent>
               </Select>
            </section>
          </div>

          <section className="space-y-3">
            <Label className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">Description</Label>
            <Textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[80px] border border-gray-200 rounded-xl text-[13px] font-medium text-gray-700 bg-white focus:border-cyan-400/50 focus:ring-4 focus:ring-cyan-400/5 transition-all resize-none shadow-none p-4"
              placeholder="Provide more context..."
            />
          </section>
        </div>

        <div className="p-8 bg-white border-t border-gray-200 flex justify-center sticky bottom-0 z-10 shrink-0">
          <Button 
            variant="brand"
            size="xl"
            onClick={handleSave}
            disabled={createNode.isPending || updateNode.isPending || !title}
            className="w-full font-bold"
          >
            {(createNode.isPending || updateNode.isPending) ? (
              <Loader2 className="animate-spin" /> 
            ) : (
              <Check strokeWidth={3} />
            )}
            <span>{isEdit ? "Update" : "Save"} {effectiveType.toLowerCase()} information</span>
          </Button>
        </div>
      </SheetContent>

      {isLocationModalOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsLocationModalOpen(false)} />
           <div className="relative w-[600px] h-[550px] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in duration-200">
              <div className="flex items-center justify-between px-8 py-6 border-b border-gray-100">
                 <h3 className="text-xl font-black text-gray-800 tracking-tight">Select Project Location</h3>
                 <Button variant="ghost" size="icon" onClick={() => setIsLocationModalOpen(false)} className="w-10 h-10 bg-gray-100 text-gray-500 rounded-lg hover:bg-[#48c1cf] hover:text-white"><X size={20} /></Button>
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
                         className="w-full h-14 justify-start px-4 text-sm font-bold text-gray-600 hover:bg-[#48c1cf]/5 hover:text-[#48c1cf] rounded-xl transition-all group"
                       >
                          {l}
                          <span className="ml-auto text-[9px] bg-gray-900 text-white px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity tracking-widest font-bold">Select</span>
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
