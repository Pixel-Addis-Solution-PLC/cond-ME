import { useState, useEffect } from "react";
import { X, Check, Loader2, Plus, Trash2, GitFork } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { useCreateLogframeNode, useUpdateLogframeNode } from "../../hooks/useLogframe";
import { useUsers } from "../../hooks/useUsers";
import { useSystemLists } from "../../hooks/useSystemLists";
import { LogframeNodeType } from "../../types";
import { cn } from "../../lib/utils";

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
      <SheetContent className="p-0 sm:max-w-[650px] border-l border-gray-100 flex flex-col h-full bg-white">
        <SheetHeader className="h-16 px-8 border-b border-gray-100 flex-row items-center gap-4 space-y-0 sticky top-0 bg-white z-10 shrink-0">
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
            <Label className="text-[11px] font-bold text-gray-400 tracking-tight flex items-center justify-between">
               Title <span className="text-red-400">*</span>
            </Label>
            <Textarea 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-h-[100px] border-2 border-gray-100 rounded-2xl text-sm font-bold text-gray-700 focus:border-[#48c1cf]/30 focus:ring-4 focus:ring-[#48c1cf]/5 transition-all resize-none shadow-sm"
              placeholder={`Enter ${effectiveType.toLowerCase()} title...`}
              autoFocus
            />
          </section>

          {effectiveType === LogframeNodeType.ACTIVITY && (
            <>
              <section className="space-y-3">
                 <Label className="text-[11px] font-bold text-gray-400">Assignee</Label>
                 <Select value={assignee} onValueChange={(val) => setAssignee(val || "")}>
                   <SelectTrigger className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-white shadow-sm focus:border-[#48c1cf]/30 transition-all">
                     <SelectValue placeholder="Assign a user..." />
                   </SelectTrigger>
                   <SelectContent className="rounded-xl border-gray-100 shadow-2xl p-1">
                     {users?.map(u => (
                        <SelectItem key={u.id} value={u.id} className="py-3 px-3 rounded-lg font-bold text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf] transition-colors cursor-pointer">
                           {u.name}
                        </SelectItem>
                     ))}
                   </SelectContent>
                 </Select>
              </section>

              <section className="space-y-4">
                <Label className="text-[11px] font-bold text-gray-400">Planned timeline</Label>
                <div className="space-y-4">
                   {plannedTimeline.map((item) => (
                      <div key={item.id} className="flex items-end gap-6 p-4 bg-gray-50/50 rounded-2xl border border-gray-100/50 group">
                         <div className="flex-1 space-y-2">
                            <Label className="text-[10px] font-bold text-gray-500">Start date</Label>
                            <Input 
                              type="date" 
                              value={item.startDate}
                              onChange={(e) => updateTimelineEntry(item.id, "startDate", e.target.value)}
                              className="h-10 text-sm font-bold text-[#48c1cf] bg-white border-2 border-gray-100 rounded-xl focus:border-[#48c1cf]/30"
                            />
                         </div>
                         <div className="flex-1 space-y-2">
                            <Label className="text-[10px] font-bold text-gray-500">End date</Label>
                            <Input 
                              type="date" 
                              value={item.endDate}
                              onChange={(e) => updateTimelineEntry(item.id, "endDate", e.target.value)}
                              className="h-10 text-sm font-bold text-[#48c1cf] bg-white border-2 border-gray-100 rounded-xl focus:border-[#48c1cf]/30"
                            />
                         </div>
                         <Button 
                           variant="ghost"
                           size="icon"
                           onClick={() => removeTimelineEntry(item.id)}
                           className="text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg group-hover:opacity-100 transition-all mb-0.5"
                         >
                            <Trash2 size={16} />
                         </Button>
                      </div>
                   ))}
                   <Button 
                    variant="brand-outline"
                    onClick={addTimelineEntry}
                    className="w-full text-[11px] font-bold"
                   >
                     <Plus /> Add timeline range
                   </Button>
                </div>
              </section>

              <section className="space-y-3">
                 <Label className="text-[11px] font-bold text-gray-400">Implementation tracking</Label>
                 <Select value={tracking} onValueChange={(val) => setTracking(val || "")}>
                   <SelectTrigger className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-white shadow-sm focus:border-[#48c1cf]/30 transition-all">
                     <SelectValue placeholder="Select tracking mode..." />
                   </SelectTrigger>
                   <SelectContent className="rounded-xl border-gray-100 shadow-2xl p-1">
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
                    <div className="text-center py-6 border-2 border-dashed border-gray-100 rounded-2xl">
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
                 <Label className="text-[11px] font-bold text-gray-400">Coordinates</Label>
                 <div className="grid grid-cols-2 gap-8 p-6 bg-gray-50/50 rounded-2xl border border-gray-100/50">
                    <div className="space-y-2">
                       <Label className="text-[10px] font-bold text-gray-400">Latitude</Label>
                       <Input 
                         type="number" 
                         value={latitude}
                         onChange={(e) => setLatitude(e.target.value)}
                         className="h-10 text-sm font-bold text-[#48c1cf] bg-white border-2 border-gray-100 rounded-xl focus:border-[#48c1cf]/30"
                         placeholder="0.0000"
                       />
                    </div>
                    <div className="space-y-2">
                       <Label className="text-[10px] font-bold text-gray-400">Longitude</Label>
                       <Input 
                         type="number" 
                         value={longitude}
                         onChange={(e) => setLongitude(e.target.value)}
                         className="h-10 text-sm font-bold text-[#48c1cf] bg-white border-2 border-gray-100 rounded-xl focus:border-[#48c1cf]/30"
                         placeholder="0.0000"
                       />
                    </div>
                 </div>
              </section>

              <section className="space-y-6 pt-4">
                 <div className="space-y-3">
                   <Label className="text-[11px] font-bold text-gray-400">Activity type</Label>
                   <Select value={selectedActivityTypes} onValueChange={(val) => setSelectedActivityTypes(val || "")}>
                     <SelectTrigger className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-white shadow-sm focus:border-[#48c1cf]/30 transition-all">
                       <SelectValue placeholder="Select type..." />
                     </SelectTrigger>
                     <SelectContent className="rounded-xl border-gray-100 shadow-2xl p-1">
                       {systemLists?.find(l => l.name === "Activity Types")?.items?.map(it => (
                         <SelectItem key={it.id || it.name} value={it.id || it.name} className="py-3 px-3 rounded-lg font-bold text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf] cursor-pointer transition-colors">
                           {it.name}
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                 </div>
                 
                 <div className="space-y-3">
                   <Label className="text-[11px] font-bold text-gray-400">Cross-cutting issue</Label>
                   <Select value={selectedCrossCutting} onValueChange={(val) => setSelectedCrossCutting(val || "")}>
                     <SelectTrigger className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-white shadow-sm focus:border-[#48c1cf]/30 transition-all">
                       <SelectValue placeholder="Select issue..." />
                     </SelectTrigger>
                     <SelectContent className="rounded-xl border-gray-100 shadow-2xl p-1">
                       {systemLists?.find(l => l.name === "Cross-Cutting Issues")?.items?.map(it => (
                         <SelectItem key={it.id || it.name} value={it.id || it.name} className="py-3 px-3 rounded-lg font-bold text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf] cursor-pointer transition-colors">
                           {it.name}
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                 </div>

                 <div className="space-y-3">
                   <Label className="text-[11px] font-bold text-gray-400">Responsible(s)</Label>
                    <Select value={selectedResponsibles} onValueChange={(val) => setSelectedResponsibles(val || "")}>
                      <SelectTrigger className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-white shadow-sm focus:border-[#48c1cf]/30 transition-all">
                        <SelectValue placeholder="Select responsible..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-gray-100 shadow-2xl p-1">
                         {systemLists?.find(l => l.name === "Responsibles")?.items?.map(it => (
                           <SelectItem key={it.id || it.name} value={it.id || it.name} className="py-3 px-3 rounded-lg font-bold text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf] cursor-pointer transition-colors">
                             {it.name}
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
              <Label className="text-[11px] font-bold text-gray-400">Code</Label>
              <Input 
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-white"
                placeholder="e.g. 1.1"
              />
            </section>
            <section className="space-y-3">
               <Label className="text-[11px] font-bold text-gray-400">Status</Label>
               <Select value={status} onValueChange={(val) => setStatus(val || "")}>
                 <SelectTrigger className="h-12 border-2 border-gray-100 rounded-xl text-sm font-bold text-gray-700 bg-white shadow-sm focus:border-[#48c1cf]/30 transition-all">
                   <SelectValue placeholder="Select status..." />
                 </SelectTrigger>
                 <SelectContent className="rounded-xl border-gray-100 shadow-2xl p-1">
                   {["Not Started", "Active", "Completed", "Delayed"].map(opt => (
                      <SelectItem key={opt} value={opt} className="py-3 px-3 rounded-lg font-bold text-gray-600 focus:bg-[#48c1cf]/5 focus:text-[#48c1cf] transition-colors cursor-pointer">
                         {opt}
                      </SelectItem>
                   ))}
                 </SelectContent>
               </Select>
            </section>
          </div>

          <section className="space-y-3">
            <Label className="text-[11px] font-bold text-gray-400">Description</Label>
            <Textarea 
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[120px] border-2 border-gray-100 rounded-2xl text-sm font-medium text-gray-600 bg-gray-50/30 focus:border-[#48c1cf]/30 focus:ring-4 focus:ring-[#48c1cf]/5 transition-all resize-none shadow-inner"
              placeholder="Provide more context..."
            />
          </section>
        </div>

        <div className="p-8 bg-white border-t border-gray-100 flex justify-center sticky bottom-0 z-10 shrink-0">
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
